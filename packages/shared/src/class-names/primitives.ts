/**
 * 手绘视觉原语、公共交互控件与主题根类名契约。
 * 供 @scribdown/ui-handdrawn 样式原语层与各宿主统一引用。
 */

// ─── 主题根类与手绘滚动条 ───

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
 * 预览显式生效的明暗主题类名联合类型（供独立打印页与跨端消息协议复用）。
 */
export type MarkdownPreviewThemeClassName =
  typeof SCRIBDOWN_THEME_DARK_CLASS_NAME | typeof SCRIBDOWN_THEME_LIGHT_CLASS_NAME;

/**
 * 通用手绘滚动条 class：各滚动容器（目录侧栏、正文滚动层等）显式 opt-in 引入，
 * 支持伪元素的环境使用铅笔轨道与蜡笔滑块，其余环境使用标准属性配色，避免在多个容器选择器上重复罗列。
 */
export const SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME = "scribdown-scrollbar-thin";

// ─── 手绘边框 / 顶栏 / 蜡笔原语 ───

/**
 * 手绘卡片边框类名：可复用的「边框」基底（默认钢笔圆角九宫格，绘于 ::after），
 * 由内容块、工具栏与弹窗卡片显式 opt-in 引入。
 */
export const FRAME_CLASS_NAME = "scribdown-frame";

/**
 * 铅笔圆角卡片边框修饰类名：配合 {@link FRAME_CLASS_NAME} 将九宫格边框切换为 8px 铅笔圆角
 * （供目录根、元数据卡片等复用）。
 */
export const FRAME_PENCIL_CLASS_NAME = "scribdown-frame--pencil";

/**
 * 紧凑铅笔圆角边框类名：显式 opt-in 复用 frame.css 统一九宫格铅笔圆角边框（绘于 ::before，
 * 把 ::after 留给底色或蜡笔悬停反馈），供宿主按钮、图标框等紧凑控件复用。
 */
export const FRAME_PENCIL_COMPACT_CLASS_NAME = "scribdown-frame--pencil-compact";

/**
 * 直角四边出头框基类（绘于 ::after），由 frame-cross.css 统一派生四边随机相位与出头交叉遮罩。
 */
export const FRAME_CROSS_CLASS_NAME = "scribdown-frame--cross";

/**
 * 直角铅笔实线出头框预设类名：配合 {@link FRAME_CROSS_CLASS_NAME} 用于折叠块等辅助容器。
 */
export const FRAME_CROSS_PENCIL_CLASS_NAME = "scribdown-frame--cross-pencil";

/**
 * 直角铅笔虚线出头框预设类名：配合 {@link FRAME_CROSS_CLASS_NAME} 用于失败态、错误态与提示框。
 */
export const FRAME_CROSS_DASHED_CLASS_NAME = "scribdown-frame--cross-dashed";

/**
 * 直角蜡笔色带出头框预设类名：配合 {@link FRAME_CROSS_CLASS_NAME} 用于语义提示块外圈。
 */
export const FRAME_CROSS_CRAYON_CLASS_NAME = "scribdown-frame--cross-crayon";

/**
 * 卡片斜排线顶栏原语类名：统一提供 pencil-hatch 背景（::before）与手绘底部分隔线（::after）。
 */
export const CHROME_BAR_CLASS_NAME = "scribdown-chrome-bar";

/**
 * 铅笔椭圆圈注标签原语类名：统一提供宣纸底与 pencil-ring 描边（::before）。
 */
export const RING_BADGE_CLASS_NAME = "scribdown-ring-badge";

/**
 * 蜡笔点染悬停/激活底原语类名（默认绘于 ::after），供带 ::before 边框或图标的按钮复用。
 */
export const CRAYON_DOT_CLASS_NAME = "scribdown-crayon-dot";

/**
 * 蜡笔点染悬停/激活底原语类名（绘于 ::before），供 ::after 被 tooltip 占用的按钮复用。
 */
export const CRAYON_DOT_BEFORE_CLASS_NAME = "scribdown-crayon-dot--before";

/**
 * 蜡笔涂抹悬停/选中底原语类名（默认绘于 ::before），供菜单项与目录链接复用。
 */
export const CRAYON_STROKE_CLASS_NAME = "scribdown-crayon-stroke";

/**
 * 蜡笔涂抹悬停/激活底原语类名（绘于 ::after），供带 ::before 铅笔边框的按钮复用。
 */
export const CRAYON_STROKE_AFTER_CLASS_NAME = "scribdown-crayon-stroke--after";

/**
 * 横向平铺两端羽化蜡笔色带原语类名（绘于 ::before），供标题高光与滑块轨道复用。
 */
export const CRAYON_BAND_CLASS_NAME = "scribdown-crayon-band";

/**
 * 蜡笔平涂淡底原语类名（绘于 ::before，复用 crayon-fill 双向平铺纹理）。
 */
export const CRAYON_WASH_CLASS_NAME = "scribdown-crayon-wash";

// ─── 正文纸张壳层装饰（定位孔与四角构图角线） ───

/**
 * 正文纸张壳层装饰容器类名（aria-hidden，承载顶部动画用纸定位孔与四角水色铅笔构图角线）。
 */
export const SHEET_DECOR_CLASS_NAME = "scribdown-sheet-decor";

/**
 * 顶部居中动画用纸定位孔组类名。
 */
export const SHEET_PEGS_CLASS_NAME = "scribdown-sheet-pegs";

/**
 * 动画用纸圆形定位孔类名（左右各一枚）。
 */
export const SHEET_PEG_HOLE_CLASS_NAME = "scribdown-sheet-peg-hole";

/**
 * 动画用纸中央长条定位孔类名。
 */
export const SHEET_PEG_SLOT_CLASS_NAME = "scribdown-sheet-peg-slot";

/**
 * 正文纸张四角铅笔构图角线基础类名（复用单枚 pencil-trim-corner.svg 镜像渲染四角）。
 */
export const SHEET_TRIM_CLASS_NAME = "scribdown-sheet-trim";

/**
 * 正文纸张四角构图角线方位修饰类名映射。
 */
export const SHEET_TRIM_CORNER_CLASS_NAMES = {
  tl: "scribdown-sheet-trim--tl",
  tr: "scribdown-sheet-trim--tr",
  bl: "scribdown-sheet-trim--bl",
  br: "scribdown-sheet-trim--br"
} as const;

// ─── 公共交互原语（折叠摘要、失败图标、复制按钮、查看器按钮、UI 图标） ───

/**
 * 可折叠块摘要类名：目录根与内容折叠块的 summary 共用，提供手绘展开 / 收起箭头。
 */
export const DISCLOSURE_SUMMARY_CLASS_NAME = "scribdown-disclosure-summary";

/**
 * 渲染失败统一图标类名（图片 / 视频 / Mermaid 共用的手绘破损画框），与各自的图标类名并存。
 */
export const FALLBACK_ICON_CLASS_NAME = "scribdown-fallback-icon";

/**
 * Markdown 内容复制按钮类名。
 */
export const CONTENT_COPY_BUTTON_CLASS_NAME = "scribdown-copy-button";

/**
 * Markdown 内容复制按钮图标类名。
 */
export const CONTENT_COPY_ICON_CLASS_NAME = "scribdown-copy-button__icon";

/**
 * Markdown 内容复制按钮默认图标类名。
 */
export const CONTENT_COPY_ICON_COPY_CLASS_NAME = "scribdown-copy-button__icon--copy";

/**
 * Markdown 内容复制按钮成功图标类名。
 */
export const CONTENT_COPY_ICON_CHECK_CLASS_NAME = "scribdown-copy-button__icon--check";

/**
 * 图片 / Mermaid 查看器共用按钮类名。
 */
export const VIEWER_CONTROL_BUTTON_CLASS_NAME = "scribdown-viewer-control-button";

/**
 * 图片 / Mermaid 查看器共用缩放按钮组类名。
 */
export const VIEWER_ZOOM_GROUP_CLASS_NAME = "scribdown-viewer-zoom-group";

/**
 * 图片 / Mermaid 查看器共用缩放比例类名。
 */
export const VIEWER_ZOOM_VALUE_CLASS_NAME = "scribdown-viewer-zoom-value";

/**
 * 通用手绘 UI 图标基础类名（由 ui-icons.css 通过 mask 注入单色手绘 SVG 资产）。
 */
export const UI_ICON_CLASS_NAME = "scribdown-ui-icon";

/**
 * 通用手绘 UI 图标语义修饰类名映射，供工具栏、查看器与 Mermaid 控件统一引用。
 */
export const UI_ICON_VARIANT_CLASS_NAMES = {
  toc: "scribdown-ui-icon--toc",
  tocOpen: "scribdown-ui-icon--toc-open",
  more: "scribdown-ui-icon--more",
  backTop: "scribdown-ui-icon--back-top",
  exportPdf: "scribdown-ui-icon--export-pdf",
  width: "scribdown-ui-icon--width",
  density: "scribdown-ui-icon--density",
  theme: "scribdown-ui-icon--theme",
  language: "scribdown-ui-icon--language",
  about: "scribdown-ui-icon--about",
  close: "scribdown-ui-icon--close",
  minimize: "scribdown-ui-icon--minimize",
  restore: "scribdown-ui-icon--restore",
  check: "scribdown-ui-icon--check",
  selectMode: "scribdown-ui-icon--select-mode",
  dragMode: "scribdown-ui-icon--drag-mode",
  resetZoom: "scribdown-ui-icon--reset-zoom",
  fullscreen: "scribdown-ui-icon--fullscreen"
} as const;

/**
 * 通用手绘 UI 图标语义键名类型，与 {@link UI_ICON_VARIANT_CLASS_NAMES} 键集合保持同步。
 */
export type UiIconVariant = keyof typeof UI_ICON_VARIANT_CLASS_NAMES;
