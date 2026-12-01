import * as vscode from "vscode";

/**
 * Webview UI 资源目录名。
 */
const WEBVIEW_UI_DIRECTORY_NAME = "webview-ui";

/**
 * Webview UI 样式文件名。
 */
export const WEBVIEW_UI_STYLE_FILE_NAME = "styles.css";

/**
 * Webview UI 运行时脚本文件名。
 */
export const WEBVIEW_UI_RUNTIME_FILE_NAME = "preview-runtime.global.js";

/**
 * 解析 Webview UI 目录 URI。
 * @param extensionUri 当前扩展目录 URI。
 * @returns Webview UI 目录 URI。
 */
export function resolvePreviewUiDirectoryUri(extensionUri: vscode.Uri): vscode.Uri {
  return vscode.Uri.joinPath(extensionUri, "dist", WEBVIEW_UI_DIRECTORY_NAME);
}

/**
 * 转义 HTML 文本。
 * @param unsafeText 原始文本。
 * @returns 安全文本。
 */
export function escapeHtmlText(unsafeText: string): string {
  return unsafeText.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * 解析文档展示名。
 * @param documentUri 当前文档或已显示快照的 URI。
 * @returns 展示文件名。
 */
export function resolveDocumentDisplayName(documentUri: vscode.Uri): string {
  // 文档路径分段。
  const pathSegments = documentUri.path.split("/");
  // 尾段文件名。
  const tailSegment = pathSegments[pathSegments.length - 1];

  return tailSegment || "Untitled";
}

/**
 * 取得预览文件引用的基准目录。无文件路径的新文档沿用第一个工作区。
 * @param documentUri 当前预览文档的 URI。
 * @param workspaceRoot 链接是否从文档所属工作区的根目录开始。
 */
export function resolvePreviewDirectory(
  documentUri: vscode.Uri,
  workspaceRoot = false
): vscode.Uri | undefined {
  if (documentUri.scheme === "untitled") return vscode.workspace.workspaceFolders?.[0]?.uri;
  if (workspaceRoot) return vscode.workspace.getWorkspaceFolder(documentUri)?.uri;
  return vscode.Uri.joinPath(documentUri, "..").with({ query: "", fragment: "" });
}

/**
 * 解码链接中的路径或锚点。保留使用字面百分号命名的文件或标题。
 * @param value 尚未解码的 URL 组成部分。
 */
function decodeLinkPart(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * 将本地 href 定位到编辑器和打印页共同使用的文档。文件定位不包含查询串或片段。
 * @param documentUri 当前预览文档的 URI。
 * @param href 已清洗的本地链接。
 */
export function resolvePreviewLink(documentUri: vscode.Uri, href: string) {
  /** 先截取路径，避免把文件名中转义的问号或井号当成分隔符。 */
  const [rawPath] = href.split(/[?#]/, 1);
  /** 已解码的相对路径或工作区根路径，也用于提示打不开的文件。 */
  const path = decodeLinkPart(rawPath);
  /** 保留 URL 原始编码，打印出的 PDF 链接可以原样带回查询和锚点。 */
  const suffix = href.slice(rawPath.length);
  /** 点击编辑器链接时，标题定位需要真实的 DOM id。 */
  const hashIndex = suffix.indexOf("#");
  /** 交给 VS Code 打开的文件 URI；只有查询参数时仍指向本文档。 */
  let uri = documentUri;
  if (rawPath) {
    /** 以斜杠开头的文档链接基于所在工作区，其余基于 Markdown 所在目录。 */
    const base = resolvePreviewDirectory(documentUri, path.startsWith("/"));
    if (!base) return undefined;
    uri = vscode.Uri.joinPath(base, path);
  } else {
    // 仅有查询时替换原查询；仅有片段时沿用原查询。新片段由原始后缀提供。
    uri = documentUri.with({
      query: suffix.startsWith("?") ? "" : documentUri.query,
      fragment: ""
    });
  }
  return {
    uri,
    path,
    suffix,
    anchorId: hashIndex < 0 ? "" : decodeLinkPart(suffix.slice(hashIndex + 1))
  };
}
