import { PlatformType, ThemeType } from "./enums";

/**
 * 当前项目展示名称。
 */
export const PROJECT_NAME = "Scribdown";

/**
 * 当前项目主页地址（部署在 GitHub Pages 的项目站点，带 /scribdown/ 子路径）。
 */
export const PROJECT_HOMEPAGE_URL = "https://share-man-man.github.io/scribdown/";

/**
 * Chrome 应用商店上架地址。
 */
export const CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/scribdown/cfdaapmbiekdlifhkikehddnbdppfjoa";

/**
 * Visual Studio Code 插件市场上架地址。
 */
export const VSCODE_MARKETPLACE_URL =
  "https://marketplace.visualstudio.com/items?itemName=ShareManMan.scribdown-markdown-preview";

/**
 * 当前项目固定 Node.js LTS 版本。
 */
export const NODE_LTS_VERSION = "24.18.0";

/**
 * 当前项目支持的平台列表。
 */
export const SUPPORTED_PLATFORMS: PlatformType[] = [
  PlatformType.BrowserExtension,
  PlatformType.VscodeExtension
];

/**
 * 当前项目默认主题。
 */
export const DEFAULT_THEME = ThemeType.Paper;

/**
 * VS Code 预览命令 ID。
 */
export const OPEN_PREVIEW_COMMAND = "scribdown.openPreview";

/**
 * Markdown 语言 ID。
 */
export const MARKDOWN_LANGUAGE_ID = "markdown";

/**
 * Mermaid 代码块语言 ID，供 Shiki 跳过高亮与 Mermaid 渲染器识别共用。
 */
export const MERMAID_LANGUAGE_ID = "mermaid";

/**
 * Markdown 文件扩展名。
 * 用于兜底识别被宿主注册为其他语言 ID 的 Markdown 文件（如 VS Code 内置
 * prompt-basics 扩展把 SKILL.md 注册为 skill 语言）。
 */
export const MARKDOWN_FILE_EXTNAME = ".md";

/** 宿主展示 Markdown 正文时按源文档地址解析的链接和媒体属性。 */
export const MARKDOWN_URL_ATTRIBUTES = ["href", "src", "poster"] as const;

/** 渲染器交给宿主解析的单个 URL 属性名。 */
export type MarkdownUrlAttribute = (typeof MARKDOWN_URL_ATTRIBUTES)[number];

/**
 * localStorage 中保存页面内容宽度的 key。
 */
export const CONTENT_WIDTH_STORAGE_KEY = "scribdown-content-width";

/**
 * localStorage 中保存目录侧栏宽度（纯数字，单位 px）的 key。
 */
export const TOC_WIDTH_STORAGE_KEY = "scribdown-toc-width";

/**
 * 目录侧栏默认宽度（px），与 CSS 中 `min(280px, 70vw)` 的上限保持一致。
 */
export const TOC_WIDTH_DEFAULT_PX = 280;

/**
 * 目录侧栏可拖拽的最小宽度（px），低于此值目录条目已无法阅读。
 */
export const TOC_WIDTH_MIN_PX = 180;

/**
 * 目录侧栏可拖拽的最大宽度（px），另外还受「不超过宿主宽度 70%」约束。
 */
export const TOC_WIDTH_MAX_PX = 640;

/**
 * 目录侧栏宽度相对宿主容器宽度的占比上限，避免窄屏下目录挤没正文。
 */
export const TOC_WIDTH_MAX_HOST_RATIO = 0.7;

/** 打印前等待正文图片、图表和字体的最长时间，超时由宿主询问用户是否继续。 */
export const PRINT_RESOURCE_TIMEOUT_MS = 15_000;

/** 以半角字符估算常用纵向纸面可读宽度；表头与正文分别允许换成两行和三行。 */
export const PRINT_TABLE_LAYOUT = {
  readableWidth: 92,
  minimumColumnWidth: 5,
  maximumColumnWidth: 18,
  columnPadding: 1,
  headerLines: 2,
  bodyLines: 3
} as const;
