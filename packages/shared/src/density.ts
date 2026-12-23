import type { Messages } from "./i18n/messages.types.js";

/** 阅读排版的紧凑程度，标准档保持既有排版。 */
export enum ContentDensity {
  Compact = "compact",
  Standard = "standard",
  Relaxed = "relaxed"
}

/** 阅读紧凑程度的本地存储键，与页面宽度使用相同的宿主存储范围。 */
export const CONTENT_DENSITY_STORAGE_KEY = "scribdown-content-density";

/** 紧凑程度滑块当前是否处于标准值（100%）的 data 属性名，供样式切换手柄圆点颜色。 */
export const CONTENT_DENSITY_STANDARD_DATA_ATTRIBUTE = "data-scribdown-density-standard";

/** 正文纵向间距的缩放变量，不影响工具栏和侧栏。 */
export const CONTENT_DENSITY_SPACING_CSS_VAR = "--scribdown-density-spacing";

/** 正文与代码行号共用的行高变量。 */
export const CONTENT_DENSITY_LINE_HEIGHT_CSS_VAR = "--scribdown-density-line-height";

/** 默认保持原有正文行高与间距。 */
export const DEFAULT_CONTENT_DENSITY = 100;

/** 滑块最小值：原紧凑档的间距比例。 */
export const CONTENT_DENSITY_MIN = 75;

/** 滑块最大值：原宽松档的间距比例。 */
export const CONTENT_DENSITY_MAX = 150;

/** 每次键盘移动或拖动吸附的步进，单位为百分比。 */
export const CONTENT_DENSITY_STEP = 5;

/** 百分比换算为 CSS 缩放比例的除数。 */
export const CONTENT_DENSITY_PERCENT_SCALE = 100;

/** 紧凑程度档位定义，各端统一复用数值与翻译键。 */
export const CONTENT_DENSITY_PRESETS: ReadonlyArray<{
  value: ContentDensity;
  labelKey: keyof Messages;
  spacing: number;
  lineHeight: number;
}> = [
  {
    value: ContentDensity.Compact,
    labelKey: "toolbar.densityCompact",
    spacing: 0.75,
    lineHeight: 1.45
  },
  {
    value: ContentDensity.Standard,
    labelKey: "toolbar.densityStandard",
    spacing: 1,
    lineHeight: 1.65
  },
  {
    value: ContentDensity.Relaxed,
    labelKey: "toolbar.densityRelaxed",
    spacing: 1.5,
    lineHeight: 1.9
  }
];

/**
 * 限制紧凑程度滑块值并吸附步进，非法数值恢复标准排版。
 * 纯数值计算不依赖任何 DOM，供浏览器侧滑块与 Node 宿主消息校验共用。
 * @param density 待校验的间距百分比。
 * @returns 可供滑块与 CSS 使用的百分比。
 */
export function normalizeContentDensity(density: number): number {
  if (!Number.isFinite(density)) return DEFAULT_CONTENT_DENSITY;
  return Math.min(
    CONTENT_DENSITY_MAX,
    Math.max(CONTENT_DENSITY_MIN, Math.round(density / CONTENT_DENSITY_STEP) * CONTENT_DENSITY_STEP)
  );
}
