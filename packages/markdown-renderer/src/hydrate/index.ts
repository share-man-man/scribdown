/**
 * 正文内 DOM 交互 hydration 总装配入口（不含外围浮动工具栏壳层）。
 */

import type { MarkdownInteractionOptions } from "../index";
import { hydrateCodeBlocks } from "./code-block";
import { hydrateFrameBorders, hydrateSheetDecor } from "./frame";
import { hydrateMathBlocks } from "./math";
import { hydrateMarkdownImages } from "./media/images";
import { hydrateMarkdownVideos } from "./media/videos";
import { hydrateMermaidBlocks } from "./mermaid";
import { hydrateMarkdownTables } from "./tables";
import { hydrateToc } from "./toc";

/**
 * 默认目录跳转滚动实现：原生平滑 `scrollIntoView`。
 * @param targetElement 目标标题元素。
 */
export function defaultScrollToHeading(targetElement: HTMLElement): void {
  targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * 对已渲染到 DOM 的 Markdown 内容执行交互 hydration。
 * 处理图片放大查看、视频占位、Mermaid、代码块、表格、公式复制、目录折叠与手绘边框随机种子。
 * 不挂载浮动工具栏；如需工具栏请额外调用 `mountMarkdownToolbar`。
 * @param rootElement 包含 Markdown 渲染结果的根节点。
 * @param options 可注入交互选项（如目录跳转滚动实现）。
 */
export function hydrateMarkdown(
  rootElement: ParentNode,
  options: MarkdownInteractionOptions = {}
): void {
  hydrateMarkdownImages(rootElement);
  hydrateMarkdownVideos(rootElement);
  // 关键步骤：mermaid 必须先于代码块 hydrate，避免被通用 code chrome 包装。
  hydrateMermaidBlocks(rootElement);
  hydrateCodeBlocks(rootElement);
  hydrateMarkdownTables(rootElement);
  hydrateMathBlocks(rootElement);
  // 关键步骤：为行内 [TOC] 绑定折叠与标题跳转；滚动实现由宿主注入，缺省原生平滑。
  hydrateToc(rootElement, options.scrollToHeading ?? defaultScrollToHeading);
  // 关键步骤：所有带手绘边框的块级容器落定后，按内容稳定哈希分配随机因子，
  // 并为最外层正文纸张挂载顶部动画用纸定位孔与四角构图角线。
  hydrateFrameBorders(rootElement);
  hydrateSheetDecor(rootElement);
}
