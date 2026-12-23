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
 * Scribdown 页面根容器 class。
 */
export const SCRIBDOWN_PAGE_CLASS_NAME = "scribdown-page";

/**
 * Scribdown 应用布局容器 class。
 */
export const SCRIBDOWN_APP_CLASS_NAME = "scribdown-app";

/**
 * Scribdown Markdown 渲染容器 class。
 */
export const SCRIBDOWN_MARKDOWN_CLASS_NAME = "scribdown-markdown";

/**
 * 块级元素源码起始行号的 data 属性名，用于编辑器与预览的双向滚动对齐。
 */
export const SOURCE_LINE_DATA_ATTRIBUTE = "data-source-line";

/**
 * 编辑器光标所在源码行对应预览块的高亮 class。
 */
export const SOURCE_LINE_ACTIVE_CLASS_NAME = "scribdown-source-line-active";

/**
 * 高亮块位于预览视口外时，提示其方向的边缘弧形闪烁 class。
 */
export const SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME = "scribdown-source-line-offscreen-hint";

/**
 * 边缘提示位于视口顶部（高亮块在视口上方）的修饰 class。
 */
export const SOURCE_LINE_OFFSCREEN_HINT_TOP_CLASS_NAME =
  "scribdown-source-line-offscreen-hint--top";

/**
 * 边缘提示位于视口底部（高亮块在视口下方）的修饰 class。
 */
export const SOURCE_LINE_OFFSCREEN_HINT_BOTTOM_CLASS_NAME =
  "scribdown-source-line-offscreen-hint--bottom";

/**
 * 浮动工具栏容器 class。
 */
export const SCRIBDOWN_TOOLBAR_CLASS_NAME = "scribdown-toolbar";

/**
 * 浮动工具栏最小化状态修饰 class：收起章节指示器、目录与更多入口，仅保留右上角紧凑展开按钮。
 */
export const SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME = "scribdown-toolbar--minimized";

/**
 * 工具栏单个按钮 class。
 */
export const SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME = "scribdown-toolbar-btn";

/**
 * 浮动工具栏最小化后用于恢复展开的按钮修饰 class。
 */
export const SCRIBDOWN_TOOLBAR_RESTORE_BTN_CLASS_NAME = "scribdown-toolbar-btn--restore";

/**
 * 工具栏目录面板 class。
 */
export const SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME = "scribdown-toolbar-toc-panel";

/**
 * 工具栏「当前章节指示器」class：位于目录按钮左侧，随滚动展示当前可视区所属标题。
 */
export const SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME = "scribdown-toolbar-current";

/**
 * 强制暗色主题 class：加到文档根元素（`<html>`）上，优先级高于系统的
 * `prefers-color-scheme`，供自带主题开关的宿主（文档站、VS Code）显式指定主题。
 * 未加任何主题 class 时默认跟随系统偏好。
 */
export const SCRIBDOWN_THEME_DARK_CLASS_NAME = "scribdown-theme-dark";

/**
 * 强制浅色主题 class：与 {@link SCRIBDOWN_THEME_DARK_CLASS_NAME} 相对，
 * 用于在系统处于暗色时仍把渲染结果锁定为浅色。
 */
export const SCRIBDOWN_THEME_LIGHT_CLASS_NAME = "scribdown-theme-light";

/**
 * 工具栏挂载时附加到 container 上的 class，把 container 标记为 TOC + 正文的 flex 容器。
 */
export const SCRIBDOWN_TOC_HOST_CLASS_NAME = "scribdown-toc-host";

/**
 * 目录侧栏与正文之间的拖拽调宽手柄 class（flex 流中位于 TOC 与正文之间的独立 item）。
 */
export const SCRIBDOWN_TOC_RESIZER_CLASS_NAME = "scribdown-toc-resizer";

/**
 * 拖拽调整目录宽度期间附加到 toc-host 上的 class，用于屏蔽正文文本选中并统一光标。
 */
export const SCRIBDOWN_TOC_RESIZING_CLASS_NAME = "is-toc-resizing";

/**
 * 目录侧栏宽度的 CSS 自定义属性名：声明在 toc-host 上，由 TOC 自身定宽与折叠位移共用。
 */
export const TOC_WIDTH_CSS_VAR = "--scribdown-toc-width";

/**
 * 正文内联 Mermaid 内容区高度的 CSS 自定义属性名：由运行时按图表适配宽度后的实际高度写入，
 * 使矮扁横向图表收缩高度、避免出现大片上下留白。
 */
export const MERMAID_BODY_HEIGHT_CSS_VAR = "--scribdown-mermaid-body-height";

/**
 * 手绘边框确定性随机种子的 data 属性名：由 hydration 按节点内容稳定哈希写入，便于调试与测试验证。
 */
export const FRAME_SEED_DATA_ATTRIBUTE = "data-scribdown-frame-seed";

/**
 * 语法节点统一确定性随机因子的 CSS 自定义属性名（取值范围 `[0, 1)`，保留 4 位小数）。
 * 边框相位、标题下划线偏移、列表图标微旋、图片与胶带微倾等所有手绘扰动均由 CSS 基于该单一因子派生；
 * 最外层 `.scribdown-markdown` 整页纸不写入该变量，保持端正稳定。
 */
export const SYNTAX_RAND_CSS_VAR = "--scribdown-rand";

/**
 * 手绘边框顶边平铺相位偏移的 CSS 自定义属性名（单位 px）。
 */
export const FRAME_OFFSET_TOP_CSS_VAR = "--scribdown-frame-offset-top";

/**
 * 手绘边框底边平铺相位偏移的 CSS 自定义属性名（单位 px）。
 */
export const FRAME_OFFSET_BOTTOM_CSS_VAR = "--scribdown-frame-offset-bottom";

/**
 * 手绘边框左边平铺相位偏移的 CSS 自定义属性名（单位 px）。
 */
export const FRAME_OFFSET_LEFT_CSS_VAR = "--scribdown-frame-offset-left";

/**
 * 手绘边框右边平铺相位偏移的 CSS 自定义属性名（单位 px）。
 */
export const FRAME_OFFSET_RIGHT_CSS_VAR = "--scribdown-frame-offset-right";

/**
 * 手绘边框横边平铺尺寸的 CSS 自定义属性名（形如 `196px 6px`）。
 */
export const FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR = "--scribdown-frame-edge-tile-horizontal";

/**
 * 手绘边框竖边平铺尺寸的 CSS 自定义属性名（形如 `6px 204px`）。
 */
export const FRAME_EDGE_TILE_VERTICAL_CSS_VAR = "--scribdown-frame-edge-tile-vertical";

/**
 * 相纸图片微倾斜角度的 CSS 自定义属性名（形如 `-0.7deg`）。
 */
export const IMAGE_ROTATE_CSS_VAR = "--scribdown-image-rotate";

/**
 * 图片左上角胶带微倾斜角度的 CSS 自定义属性名（形如 `-34.2deg`）。
 */
export const IMAGE_TAPE_LEFT_ROTATE_CSS_VAR = "--scribdown-image-tape-left-rotate";

/**
 * 图片右上角胶带微倾斜角度的 CSS 自定义属性名（形如 `26.5deg`）。
 */
export const IMAGE_TAPE_RIGHT_ROTATE_CSS_VAR = "--scribdown-image-tape-right-rotate";

/**
 * 工具栏挂载时用于包裹 container 已有内容的 wrapper class，作为 flex 流中的正文 item，与 TOC 横向并列。
 * 自身 flex:1 填满 TOC 之外的剩余宽度，并作为内部滚动层的定位上下文（position:relative）。
 */
export const SCRIBDOWN_CONTENT_AREA_CLASS_NAME = "scribdown-content-area";

/**
 * 正文内部滚动层 class：位于 .scribdown-content-area 内，position:absolute + inset:0 铺满父级，
 * 由它统一承载正文的横向与纵向滚动（外层 page / content-area 均不滚动）。
 */
export const SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME = "scribdown-content-scroll";

/**
 * 通用手绘滚动条 class：各滚动容器（目录侧栏、正文滚动层等）显式 opt-in 引入，
 * 支持伪元素的环境使用铅笔轨道与蜡笔滑块，其余环境使用标准属性配色，避免在多个容器选择器上重复罗列。
 */
export const SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME = "scribdown-scrollbar-thin";

/**
 * 工具栏「更多」下拉菜单容器 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME = "scribdown-toolbar-menu";

/**
 * 工具栏「更多」下拉菜单单个菜单项 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME = "scribdown-toolbar-menu-item";

/**
 * 工具栏「更多」下拉菜单内子项分组容器 class（例：宽度选择下拉）。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME = "scribdown-toolbar-menu-group";

/**
 * 工具栏「更多」下拉菜单内子项 class（例：宽度具体档位）。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME = "scribdown-toolbar-menu-sub-item";

/**
 * 工具栏菜单子项左侧勾选占位 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME =
  "scribdown-toolbar-menu-sub-item-mark";

/**
 * 工具栏菜单子项文字标签 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME =
  "scribdown-toolbar-menu-sub-item-label";

/**
 * 工具栏菜单「下拉选择」触发行的文字标签 class（例：页面宽度）。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME = "scribdown-toolbar-menu-select-label";

/**
 * 工具栏菜单「下拉选择」触发行的当前值展示 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME = "scribdown-toolbar-menu-select-value";

/**
 * 工具栏菜单「下拉选择」触发行的 chevron 箭头 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME =
  "scribdown-toolbar-menu-select-chevron";

/**
 * 工具栏菜单分组内可折叠的档位列表容器 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME =
  "scribdown-toolbar-menu-group-choices";

/**
 * 工具栏侧向弹出的手绘子菜单浮层外壳 class（承载非滚动九宫格钢笔边框，包裹内部可滚动 listbox）。
 */
export const SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME = "scribdown-toolbar-menu-popover";

/**
 * 工具栏菜单分组「侧向手绘浮层」共用修饰 class（页面宽度与语言子菜单共用）。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME =
  "scribdown-toolbar-menu-group--popover";

/**
 * 工具栏菜单「页面宽度」分组修饰 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME = "scribdown-toolbar-menu-group--width";

/**
 * 工具栏菜单「主题切换」分组修饰 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME = "scribdown-toolbar-menu-group--theme";

/**
 * 工具栏菜单「语言切换」分组修饰 class。
 */
export const SCRIBDOWN_TOOLBAR_MENU_GROUP_LANGUAGE_CLASS_NAME =
  "scribdown-toolbar-menu-group--language";

/**
 * 工具栏目录侧栏顶部标题行 class。
 */
export const SCRIBDOWN_TOOLBAR_TOC_PANEL_TITLE_CLASS_NAME = "scribdown-toolbar-toc-panel-title";

/**
 * 工具栏目录侧栏右上角关闭按钮 class。
 */
export const SCRIBDOWN_TOOLBAR_TOC_PANEL_CLOSE_CLASS_NAME = "scribdown-toolbar-toc-panel-close";

/**
 * 工具栏目录侧栏「暂无标题」空态 class。
 */
export const SCRIBDOWN_TOOLBAR_TOC_PANEL_EMPTY_CLASS_NAME = "scribdown-toolbar-toc-panel-empty";

/**
 * 工具栏当前章节指示器的可见文本 class。
 */
export const SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME = "scribdown-toolbar-current-text";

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

/** 可复制块的原始 Markdown 属性，跨渲染与 hydration 保留。 */
export const MARKDOWN_SOURCE_DATA_ATTRIBUTE = "data-scribdown-markdown-source";

/** 原始 Markdown 的 HAST 属性名，供解析与安全清洗共用。 */
export const MARKDOWN_SOURCE_HAST_PROPERTY = "dataScribdownMarkdownSource";

/** 页面宽度与紧凑程度共用的排版分组。 */
export const SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME = "scribdown-toolbar-layout";

/** 排版分组标题。 */
export const SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME = "scribdown-toolbar-layout-title";

/** 紧凑程度滑块区域。 */
export const SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME = "scribdown-toolbar-density";

/** 手绘轨道与原生滑块共用的定位容器。 */
export const SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME = "scribdown-toolbar-density-slider";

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
