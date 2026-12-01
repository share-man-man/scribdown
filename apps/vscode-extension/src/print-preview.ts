import { randomUUID } from "node:crypto";
import { realpath } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { extname, isAbsolute, relative, sep } from "node:path";
import * as vscode from "vscode";
import {
  renderMarkdown,
  type resolveMarkdownPreviewThemeClass
} from "@scribdown/markdown-renderer";
import {
  DEFAULT_CONTENT_DENSITY,
  SCRIBDOWN_APP_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_PAGE_CLASS_NAME,
  getActiveLocale,
  type MarkdownUrlAttribute
} from "@scribdown/shared";
import {
  WEBVIEW_UI_RUNTIME_FILE_NAME,
  WEBVIEW_UI_STYLE_FILE_NAME,
  escapeHtmlText,
  resolveDocumentDisplayName,
  resolvePreviewDirectory,
  resolvePreviewLink,
  resolvePreviewUiDirectoryUri
} from "./preview-assets";

/** 打印页接受预览自身支持的两种显式主题。 */
export type MarkdownPrintThemeClassName = ReturnType<typeof resolveMarkdownPreviewThemeClass>;

/** 宿主下发给预览的不可变 Markdown 原文及其资源位置。 */
export interface MarkdownPrintSnapshot {
  readonly uri: vscode.Uri;
  readonly source: string;
}

/** 临时打印页仅监听回环地址，VS Code 会为远程扩展宿主转发该地址。 */
const PRINT_HOST = "127.0.0.1";
/** 在最后一次资源请求后为浏览器留出加载及重试时间。 */
const PRINT_IDLE_TIMEOUT_MS = 10 * 60_000;
/** 扩展停用时立即释放所有打印页及其文档快照。 */
const activePrintServers = new Set<Server>();
/** 打包资源和文档媒体在浏览器中的 MIME 类型。 */
const CONTENT_TYPES: Record<string, string> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogv": "video/ogg",
  ".mov": "video/quicktime"
};

/** 停止本轮打开的临时 HTTP 服务。 */
export function disposeMarkdownPrintPreviews(): void {
  for (const server of activePrintServers) {
    server.close();
    server.closeAllConnections();
  }
}

/**
 * 检查路径相对某根目录是否仍位于其下。
 * @param path 从允许的资源根目录到目标的相对路径。
 */
function insideRoot(path: string): boolean {
  return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

/**
 * 解析打印页链接，为预览可读取的本地媒体分配临时地址。
 * @param source Markdown 中的地址。
 * @param attribute 已清洗的链接或媒体属性。
 * @param documentUri 打印内容的源文档 URI。
 * @param directory 文档的资源基准目录。
 * @param media 当前打印页的路由与资源映射。
 */
function resolvePrintUrl(
  source: string,
  attribute: MarkdownUrlAttribute,
  documentUri: vscode.Uri,
  directory: vscode.Uri | undefined,
  media: Map<string, vscode.Uri>
): string {
  if (source.startsWith("//")) return `https:${source}`;
  if (/^[a-z][\w+.-]*:/i.test(source) || source.startsWith("#")) return source;
  /** 不支持的资源使用缺省端点，使共享渲染器显示原有的加载失败提示。 */
  const missing = "media/unavailable";
  if (attribute === "href") {
    /** PDF 中保留预览所指向的文档地址及原有的查询串和锚点。 */
    const target = resolvePreviewLink(documentUri, source);
    return target ? target.uri.toString() + target.suffix : missing;
  }
  if (!directory) return missing;
  try {
    /** 查询参数不属于文件名，SVG 的片段仍须随媒体地址保留。 */
    const [path] = source.split(/[?#]/, 1);
    /** 浏览器解析 URL 转义后对应的文档资源路径。 */
    const decoded = decodeURIComponent(path);
    /** 文件只允许位于文档目录或工作区，资源 URI 不由 HTTP 请求指定。 */
    const uri = decoded.startsWith("/")
      ? directory.with({ path: decoded })
      : vscode.Uri.joinPath(directory, decoded);
    /** 仅注册能嵌入正文的图片或视频。 */
    const mime = CONTENT_TYPES[extname(uri.path).toLowerCase()];
    if (!mime?.match(/^(image|video)\//)) return missing;
    if (
      !vscode.workspace.getWorkspaceFolder(uri) &&
      !insideRoot(relative(directory.fsPath, uri.fsPath))
    )
      return missing;
    /** 用不含本地路径的编号给浏览器定位已经登记的文件。 */
    const key = `media/${media.size}`;
    media.set(key, uri);
    return key + (source.match(/#.*$/)?.[0] ?? "");
  } catch {
    return missing;
  }
}

/**
 * 读取正文引用的资源。对磁盘文件检查符号链接的实际落点。
 * @param uri 已登记的资源 URI。
 * @param directory 文档所在目录。
 */
async function readMedia(uri: vscode.Uri, directory: vscode.Uri): Promise<Uint8Array> {
  if (uri.scheme === "file" || (uri.scheme === "vscode-remote" && vscode.env.remoteName)) {
    /** 复用当前文档的可读根；允许跨同一工作区文件夹引用图片。 */
    const root = vscode.workspace.getWorkspaceFolder(uri)?.uri ?? directory;
    /** 磁盘提供程序上先解析实际位置，避免通过目录中的链接越出根目录。 */
    const [actualRoot, actualFile] = await Promise.all([
      realpath(root.fsPath),
      realpath(uri.fsPath)
    ]);
    if (!insideRoot(relative(actualRoot, actualFile)))
      throw new Error("Media is outside the preview root");
  }
  return vscode.workspace.fs.readFile(uri);
}

/**
 * 从当前文档快照创建独立打印页。浏览器加载扩展自带的样式、字体及渲染脚本。
 * @param snapshot 发起导出的面板正在显示的原文与文档 URI。
 * @param extensionUri 扩展安装目录。
 * @param density 发起打印的预览当前使用的正文间距百分比。
 * @param themeClassName 发起打印时预览实际使用的主题类名。
 */
export async function openMarkdownPrintPreview(
  snapshot: MarkdownPrintSnapshot,
  extensionUri: vscode.Uri,
  density = DEFAULT_CONTENT_DENSITY,
  themeClassName?: MarkdownPrintThemeClassName
): Promise<void> {
  /** 无路径的新文档参照工作区根目录解析图片。 */
  const directory = resolvePreviewDirectory(snapshot.uri);
  /** 正文资源只按已登记的编号提供，不开放浏览目录或任意文件读取。 */
  const media = new Map<string, vscode.Uri>();
  /** 本次页面的界面语言及建议打印标题。 */
  const locale = getActiveLocale();
  /** 浏览器另存为 PDF 时使用源文件名。 */
  const title = escapeHtmlText(resolveDocumentDisplayName(snapshot.uri));
  /** 复用预览的正式清洗和语法高亮管线。 */
  const article = await renderMarkdown(snapshot.source, (url, attribute) =>
    resolvePrintUrl(url, attribute, snapshot.uri, directory, media)
  );
  /** 扩展内打包的脚本、样式、字体和纹理。 */
  const ui = resolvePreviewUiDirectoryUri(extensionUri);
  /** 每次导出分配独立地址，其他页面无法枚举文档。 */
  const route = `/${randomUUID()}/`;
  /** 仅信任扩展提供的打印脚本。 */
  const nonce = randomUUID();
  /** 浏览器顶层页面的样式、脚本及媒体来源。 */
  const policy = `default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' https: data:; media-src 'self' https: data: blob:`;
  /** 打印页沿用当前预览的阅读设置。 */
  const page = `<!doctype html><html lang="${locale}" class="${themeClassName ?? ""}" data-scribdown-density="${Number(density)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<link rel="stylesheet" href="${WEBVIEW_UI_STYLE_FILE_NAME}"><script defer nonce="${nonce}" src="${WEBVIEW_UI_RUNTIME_FILE_NAME}" data-scribdown-print></script></head>
<body class="${SCRIBDOWN_PAGE_CLASS_NAME}"><main class="${SCRIBDOWN_APP_CLASS_NAME}"><article class="${SCRIBDOWN_MARKDOWN_CLASS_NAME}">${article}</article></main></body></html>`;

  /** 浏览器请求只可命中本页、已打包的静态资源和本篇文档引用的媒体。 */
  const server = createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    /** 媒体即使单独打开也只能作为静态内容显示。 */
    response.setHeader("Content-Security-Policy", "sandbox; default-src 'none'");
    /** 以原始路径匹配；查询串不会参与查找，文件路径不做二次解码。 */
    const path = (request.url ?? "").split("?", 1)[0];
    if ((request.method !== "GET" && request.method !== "HEAD") || !path.startsWith(route)) {
      response.writeHead(404).end();
      return;
    }
    /** 随机前缀后的相对资源键。 */
    const key = path.slice(route.length);
    if (!key) {
      timer.refresh();
      response.setHeader("Content-Security-Policy", policy);
      response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page);
      return;
    }
    /** CSS 只引用同目录 assets 下打包的字体或 SVG 纹理。 */
    const bundled =
      key === WEBVIEW_UI_STYLE_FILE_NAME ||
      key === WEBVIEW_UI_RUNTIME_FILE_NAME ||
      /^assets\/[\w.-]+\.(?:svg|woff2?|ttf)$/.test(key);
    /** 只根据实际注册的媒体或打包产物生成 VS Code 资源 URI。 */
    const resource = bundled ? vscode.Uri.joinPath(ui, key) : media.get(key);
    if (!resource) {
      response.writeHead(404).end();
      return;
    }
    timer.refresh();
    try {
      /** 按需读取资源，关闭服务后不保留临时文件。 */
      const bytes = bundled
        ? await vscode.workspace.fs.readFile(resource)
        : await readMedia(resource, directory!);
      response
        .writeHead(200, { "Content-Type": CONTENT_TYPES[extname(resource.path).toLowerCase()] })
        .end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  /** 浏览器放弃打开、打印完毕或长时间空闲后释放快照。 */
  const timer = setTimeout(() => {
    server.close();
    server.closeAllConnections();
  }, PRINT_IDLE_TIMEOUT_MS);
  timer.unref();
  server.once("close", () => {
    clearTimeout(timer);
    activePrintServers.delete(server);
  });
  activePrintServers.add(server);
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, PRINT_HOST, resolve);
    });
    server.unref();
    /** 系统分配的回环端口，交给 VS Code 在本地或远程工作区中正确打开。 */
    const address = server.address();
    if (
      !address ||
      typeof address === "string" ||
      !(await vscode.env.openExternal(
        vscode.Uri.parse(`http://${PRINT_HOST}:${address.port}${route}`)
      ))
    ) {
      throw new Error("Browser unavailable");
    }
  } catch (error) {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    activePrintServers.delete(server);
    throw error;
  }
}
