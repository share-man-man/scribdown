import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { Server } from "node:http";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import {
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME
} from "@scribdown/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import * as vscode from "vscode";
import { activate } from "./extension";
import { disposeMarkdownPrintPreviews, openMarkdownPrintPreview } from "./print-preview";
import { WEBVIEW_UI_STYLE_FILE_NAME, resolvePreviewLink } from "./preview-assets";

/**
 * 提供文件 URI 与后缀，URL 的发布仍由真实导出函数负责。
 * @param path 本地文件路径。
 * @param query 源 URI 中已有的查询串。
 * @param fragment 源 URI 中已有的片段。
 */
function fileUri(path: string, query = "", fragment = ""): vscode.Uri {
  return {
    scheme: "file",
    authority: "",
    query,
    fragment,
    fsPath: path,
    path,
    with: (change) =>
      fileUri(change.path ?? path, change.query ?? query, change.fragment ?? fragment),
    toString: () =>
      pathToFileURL(path).href + (query && "?" + query) + (fragment && "#" + fragment),
    toJSON: () => ({ scheme: "file", path })
  };
}

vi.mock("vscode", () => ({
  Uri: {
    parse: (url: string) => new URL(url),
    joinPath: (base: vscode.Uri, ...paths: string[]) => fileUri(join(base.fsPath, ...paths))
  },
  env: { openExternal: vi.fn(), language: "en" },
  ViewColumn: { Beside: -2 },
  commands: { registerCommand: vi.fn() },
  window: {
    get activeTextEditor() {
      return undefined;
    },
    visibleTextEditors: [],
    createWebviewPanel: vi.fn(),
    onDidChangeTextEditorVisibleRanges: vi.fn(),
    onDidChangeTextEditorSelection: vi.fn(),
    onDidChangeActiveTextEditor: vi.fn(),
    showErrorMessage: vi.fn()
  },
  workspace: {
    getConfiguration: () => ({ get: () => undefined }),
    onDidChangeConfiguration: vi.fn(),
    onDidChangeTextDocument: vi.fn(),
    getWorkspaceFolder: vi.fn(),
    get workspaceFolders() {
      return [];
    },
    fs: { readFile: (uri: vscode.Uri) => readFile(uri.fsPath) }
  }
}));

/** 使用真实 Node HTTP 请求处理器，只有 listen 不占用机器端口。 */
const servers: Server[] = [];
/** 每个用例拥有自己的扩展目录和工作区。 */
let temp: string;

beforeEach(async () => {
  temp = await mkdtemp(join(tmpdir(), "scribdown-print-test-"));
  vi.spyOn(Server.prototype, "listen").mockImplementation(function (this: Server, ...args) {
    servers.push(this);
    (args.at(-1) as () => void)();
    return this;
  });
  vi.spyOn(Server.prototype, "address").mockReturnValue({
    address: "127.0.0.1",
    family: "IPv4",
    port: 3000
  });
  vi.mocked(vscode.env.openExternal).mockReset().mockResolvedValue(true);
  vi.mocked(vscode.workspace.getWorkspaceFolder).mockReset();
});

afterEach(async () => {
  disposeMarkdownPrintPreviews();
  servers.length = 0;
  vi.restoreAllMocks();
  await rm(temp, { recursive: true, force: true });
});

/** 在内存中请求本轮导出路由，保留生产代码的资源选择、HTTP 状态与响应体。 @param path 原始请求路径。 */
function request(path: string): Promise<{ status: number; body: string; headers: Headers }> {
  return new Promise((resolve) => {
    /** 初始响应头以及 writeHead 最终写入的类型。 */
    const headers = new Headers();
    servers.at(-1)!.emit(
      "request",
      { url: path, method: "GET" },
      {
        setHeader: (key: string, value: string) => headers.set(key, value),
        writeHead(status: number, extra?: Record<string, string>) {
          for (const [key, value] of Object.entries(extra ?? {})) headers.set(key, value);
          return {
            end: (bytes?: string | Uint8Array) =>
              resolve({ status, headers, body: bytes?.toString() ?? "" })
          };
        }
      }
    );
  });
}

it("resolves untitled links from the first workspace and query-only links from the document", () => {
  /** 未命名文档没有可解析本地路径的目录。 */
  const untitled = Object.assign(fileUri("Untitled-1"), { scheme: "untitled" });
  expect(resolvePreviewLink(untitled, "/guide.md")).toBeUndefined();
  /** 模拟新文档所沿用的首个工作区目录。 */
  const root = fileUri(temp);
  vi.spyOn(vscode.workspace, "workspaceFolders", "get").mockReturnValue([
    { uri: root, name: "test", index: 0 }
  ]);
  expect(resolvePreviewLink(untitled, "/guide.md")?.uri.path).toBe(join(temp, "guide.md"));
  expect(resolvePreviewLink(untitled, "nested/guide.md")?.uri.path).toBe(
    join(temp, "nested", "guide.md")
  );
  /** 空路径的查询与井号都属于后缀，源文件名保持完整。 */
  const document = fileUri(join(temp, "notes.md"), "old=query", "previous");
  /** 新后缀替换旧查询和片段，同时保留转义的参数分隔符。 */
  const target = resolvePreviewLink(document, "?name=a%26b#part%202")!;
  expect(target.uri.toString() + target.suffix).toBe(
    pathToFileURL(document.path).href + "?name=a%26b#part%202"
  );
  expect(target.anchorId).toBe("part 2");
  expect(resolvePreviewLink(document, "/guide.md")).toBeUndefined();
});

it("serves the displayed snapshot, workspace-root links and only permitted media", async () => {
  /** 多根工作区内不同文件夹分别包含文档和图片。 */
  const folders = [join(temp, "docs"), join(temp, "shared")];
  /** 扩展内样式应从发布产物目录读取。 */
  const ui = join(temp, "extension", "dist", "webview-ui");
  await Promise.all([...folders, ui].map((folder) => mkdir(folder, { recursive: true })));
  await Promise.all([
    writeFile(join(folders[0], "notes.md"), "Previous disk revision"),
    writeFile(join(folders[1], "chart.png"), "Picture bytes"),
    writeFile(join(temp, "outside.png"), "Outside bytes"),
    writeFile(join(ui, WEBVIEW_UI_STYLE_FILE_NAME), "@media print {}")
  ]);
  await symlink(join(temp, "outside.png"), join(folders[0], "linked.png"));
  vi.mocked(vscode.workspace.getWorkspaceFolder).mockImplementation((uri) => {
    /** 根据请求的文件选择所属工作区，模拟 VS Code 自身的边界匹配。 */
    const folder = folders.find((root) => uri.fsPath.startsWith(root + sep));
    return folder
      ? { uri: fileUri(folder), name: "test", index: folders.indexOf(folder) }
      : undefined;
  });
  /** 内存中的未保存修改，以及合法图片、目录外图片和链接到目录外的图片。 */
  const snapshot = {
    uri: fileUri(join(folders[0], "notes.md")),
    source:
      "# Current revision\n\n<script>discard()</script>\n\n![chart](../shared/chart.png)\n\n![outside](../outside.png)\n\n![linked](linked.png)\n\n[Guide](/nested/guide%20one.md?theme=a%26b#part%202)"
  };
  await openMarkdownPrintPreview(
    snapshot,
    fileUri(join(temp, "extension")),
    80,
    SCRIBDOWN_THEME_DARK_CLASS_NAME
  );
  /** 打印页入口由 openExternal 的真实参数取得。 */
  const route = new URL(vi.mocked(vscode.env.openExternal).mock.calls[0][0].toString()).pathname;
  /** 已完成真实 Markdown 清洗、渲染和媒体地址转换的 HTML。 */
  const page = await request(route);
  expect(page.status).toBe(200);
  expect(page.body).toContain("Current revision");
  expect(page.body).toContain(
    `href="${fileUri(join(folders[0], "nested", "guide one.md"))}?theme=a%26b#part%202"`
  );
  expect(page.body).toContain('data-scribdown-density="80"');
  expect(page.body).toMatch(new RegExp(`<html [^>]*class="${SCRIBDOWN_THEME_DARK_CLASS_NAME}"`));
  expect(page.body).not.toContain("Previous disk revision");
  expect(page.body).not.toContain("<script>discard()");
  expect(page.body).toContain(`href="${WEBVIEW_UI_STYLE_FILE_NAME}"`);
  expect(await request(route + WEBVIEW_UI_STYLE_FILE_NAME)).toMatchObject({
    status: 200,
    body: "@media print {}"
  });
  /** 从输出 HTML 中读取实际图片路由，使测试不依赖内部编号策略。 */
  const images = Array.from(page.body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g), ([, src]) => src);
  expect(images).toHaveLength(3);
  expect(await request(route + images[0])).toMatchObject({ status: 200, body: "Picture bytes" });
  expect((await request(route + images[1])).status).toBe(404);
  expect((await request(route + images[2])).status).toBe(404);
  expect((await request("/" + WEBVIEW_UI_STYLE_FILE_NAME)).status).toBe(404);
});

it("releases the failed browser handoff and opens a fresh page on retry", async () => {
  /** 模拟浏览器拒绝打开一次，下一次成功。 */
  vi.mocked(vscode.env.openExternal).mockResolvedValueOnce(false);
  /** 验证具体哪一个服务关闭，同时仍执行真实的清理逻辑。 */
  const close = vi.spyOn(Server.prototype, "close");
  /** 无需写入磁盘的预览缓冲区。 */
  const snapshot = {
    uri: fileUri(join(temp, "notes.md")),
    source: "Retry"
  };
  await expect(openMarkdownPrintPreview(snapshot, fileUri(temp))).rejects.toThrow();
  expect(close.mock.contexts).toContain(servers[0]);
  await openMarkdownPrintPreview(
    snapshot,
    fileUri(temp),
    undefined,
    SCRIBDOWN_THEME_LIGHT_CLASS_NAME
  );
  expect(servers).toHaveLength(2);
  expect(close.mock.contexts).not.toContain(servers[1]);
  /** 一次失败重试产生一个独立页面。 */
  const urls = vi.mocked(vscode.env.openExternal).mock.calls.map(([uri]) => uri.toString());
  expect(new Set(urls).size).toBe(2);
  /** 浏览器首次加载时根元素已包含重试时的浅色主题。 */
  const page = await request(new URL(urls[1]).pathname);
  expect(page.body).toContain("Retry");
  expect(page.body).toMatch(new RegExp(`<html [^>]*class="${SCRIBDOWN_THEME_LIGHT_CLASS_NAME}"`));
});

it("prints the displayed revision while an edit is rendering and then rejects that old render id", async () => {
  /** 模拟正在编辑的同一个文档对象，编辑会立即推进版本和缓冲区。 */
  const editorDocument = {
    languageId: "markdown",
    uri: fileUri(join(temp, "notes.md")),
    version: 1,
    getText: vi.fn().mockReturnValue("# Visible revision")
  };
  vi.spyOn(vscode.window, "activeTextEditor", "get").mockReturnValue({
    document: editorDocument
  } as unknown as vscode.TextEditor);
  /** Webview 接收和发出的真实消息交由注册的宿主回调处理。 */
  const webview = {
    asWebviewUri: (uri: vscode.Uri) => uri,
    postMessage: vi.fn().mockResolvedValue(true),
    onDidReceiveMessage: vi.fn<vscode.Webview["onDidReceiveMessage"]>()
  };
  vi.mocked(vscode.window.createWebviewPanel).mockReturnValue({
    webview,
    onDidDispose: vi.fn()
  } as unknown as vscode.WebviewPanel);
  activate({
    subscriptions: [],
    extensionUri: fileUri(temp)
  } as unknown as vscode.ExtensionContext);
  /** 通过正式命令打开预览，等待初版内容发布。 */
  const openPreview = vi.mocked(vscode.commands.registerCommand).mock.lastCall![1];
  await openPreview();
  /** 第一次内容消息提供了菜单实际会发回的序号。 */
  const { renderId } = webview.postMessage.mock.calls[0][0];
  /** 回放同一面板的打印请求。 */
  const receive = webview.onDidReceiveMessage.mock.calls[0][0];
  editorDocument.version++;
  editorDocument.getText.mockReturnValue("# Next revision");
  /** 编辑已通知宿主，新内容尚未发布到 Webview。 */
  const edited = vi.mocked(vscode.workspace.onDidChangeTextDocument).mock.lastCall![0]({
    document: editorDocument
  } as unknown as vscode.TextDocumentChangeEvent);
  await receive({ type: "preview-export-pdf", renderId });
  expect(vscode.env.openExternal).toHaveBeenCalledOnce();
  /** 打开浏览器的地址中保存的正文属于点击时看到的版本。 */
  const route = new URL(vi.mocked(vscode.env.openExternal).mock.calls[0][0].toString()).pathname;
  /** 导出快照不会读到编辑缓冲区中的新文字。 */
  const page = await request(route);
  expect(page.body).toContain("Visible revision");
  expect(page.body).not.toContain("Next revision");
  await edited;
  await receive({ type: "preview-export-pdf", renderId });
  expect(vscode.env.openExternal).toHaveBeenCalledOnce();
  expect(vscode.window.showErrorMessage).toHaveBeenCalledOnce();
});
