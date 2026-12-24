/**
 * Scribdown 跨端 DOM 契约总出口（class 名、data/HAST 属性与 CSS 自定义属性）。
 * 由 @scribdown/markdown-renderer 写入 DOM，@scribdown/ui-handdrawn 的样式与各宿主按名引用，
 * 统一按域拆分为 primitives / content / shell / attributes，禁止在其他包重新定义或硬编码。
 */

export * from "./class-names/attributes.js";
export * from "./class-names/content.js";
export * from "./class-names/primitives.js";
export * from "./class-names/shell.js";
