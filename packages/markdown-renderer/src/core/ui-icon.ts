/**
 * 通用手绘 UI 图标占位标记生成工具。
 * 图标矢量轮廓由 `@scribdown/ui-handdrawn` 的 `ui-icons.css` 经单色 SVG mask 注入，颜色继承 `currentColor`。
 */

import {
  UI_ICON_CLASS_NAME,
  UI_ICON_VARIANT_CLASS_NAMES,
  type UiIconVariant
} from "@scribdown/shared";

/**
 * 生成单个手绘 UI 图标占位 `<span>` HTML 片段。
 * @param variant 图标语义变体键名，与 {@link UI_ICON_VARIANT_CLASS_NAMES} 对应。
 * @returns 带 `aria-hidden="true"` 的图标占位 HTML 字符串。
 */
export function createUiIconMarkup(variant: UiIconVariant): string {
  /** 语义变体对应的 CSS 修饰类名。 */
  const variantClassName = UI_ICON_VARIANT_CLASS_NAMES[variant];
  return `<span class="${UI_ICON_CLASS_NAME} ${variantClassName}" aria-hidden="true"></span>`;
}
