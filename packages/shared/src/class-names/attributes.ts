/**
 * 跨包共享的 DOM data 属性名、HAST 属性名与 CSS 自定义属性（CSS Variable）名契约。
 */

// ─── DOM data 属性与 HAST 属性 ───

/**
 * 块级元素源码起始行号的 data 属性名，用于编辑器与预览的双向滚动对齐。
 */
export const SOURCE_LINE_DATA_ATTRIBUTE = "data-source-line";

/**
 * 可复制块的原始 Markdown 属性，跨渲染与 hydration 保留。
 */
export const MARKDOWN_SOURCE_DATA_ATTRIBUTE = "data-scribdown-markdown-source";

/**
 * 原始 Markdown 的 HAST 属性名，供解析与安全清洗共用。
 */
export const MARKDOWN_SOURCE_HAST_PROPERTY = "dataScribdownMarkdownSource";

/**
 * 手绘边框确定性随机种子的 data 属性名：由 hydration 按节点内容稳定哈希写入，便于调试与测试验证。
 */
export const FRAME_SEED_DATA_ATTRIBUTE = "data-scribdown-frame-seed";

// ─── CSS 自定义属性（运行时由 JS 写入并由样式层消费） ───

/**
 * 页面正文最大宽度的 CSS 自定义属性名（由工具栏宽度档位写入文档根元素）。
 */
export const CONTENT_WIDTH_CSS_VAR = "--scribdown-content-width";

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
