/**
 * 页面壳层、布局滚动区、源码行联动高亮与浮动工具栏的 DOM class 契约。
 */

// ─── 页面根壳层与正文滚动容器 ───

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
 * 工具栏挂载时用于包裹 container 已有内容的 wrapper class，作为 flex 流中的正文 item，与 TOC 横向并列。
 * 自身 flex:1 填满 TOC 之外的剩余宽度，并作为内部滚动层的定位上下文（position:relative）。
 */
export const SCRIBDOWN_CONTENT_AREA_CLASS_NAME = "scribdown-content-area";

/**
 * 正文内部滚动层 class：位于 .scribdown-content-area 内，position:absolute + inset:0 铺满父级，
 * 由它统一承载正文的横向与纵向滚动（外层 page / content-area 均不滚动）。
 */
export const SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME = "scribdown-content-scroll";

// ─── 编辑器与预览双向源码行联动高亮 ───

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

// ─── 浮动工具栏与目录侧栏 ───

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
 * 工具栏「当前章节指示器」class：位于目录按钮左侧，随滚动展示当前可视区所属标题。
 */
export const SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME = "scribdown-toolbar-current";

/**
 * 工具栏当前章节指示器的可见文本 class。
 */
export const SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME = "scribdown-toolbar-current-text";

// ─── 工具栏「更多」菜单与侧向浮层 ───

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
 * 工具栏菜单分组「侧向手绘浮层」共用修饰 class（页面宽度、主题与语言子菜单共用）。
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
 * 页面宽度与紧凑程度共用的排版分组。
 */
export const SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME = "scribdown-toolbar-layout";

/**
 * 排版分组标题。
 */
export const SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME = "scribdown-toolbar-layout-title";

/**
 * 紧凑程度滑块区域。
 */
export const SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME = "scribdown-toolbar-density";

/**
 * 手绘轨道与原生滑块共用的定位容器。
 */
export const SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME = "scribdown-toolbar-density-slider";
