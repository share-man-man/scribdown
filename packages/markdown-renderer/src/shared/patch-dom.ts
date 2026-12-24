/**
 * Markdown 增量 DOM 更新引擎：基于 `morphdom` 统一浏览器扩展与 VS Code Webview 的
 * 「游离容器预处理 → 首次 hydrate 对齐结构 → morphdom 子节点增量合并 → 二次幂等 hydrate」三步链路，
 * 原地保留未变节点、滚动位置、全屏弹窗与图片加载状态。
 */

import morphdom from "morphdom";

import type { MarkdownInteractionOptions } from "../index";

/**
 * Markdown 增量更新配置选项。
 */
export interface PatchMarkdownHtmlOptions extends MarkdownInteractionOptions {
  /**
   * 游离容器写入新 HTML 后、执行首次 hydration 之前的预处理钩子
   *（例如浏览器扩展基于源文档 URL 重写相对链接与媒体资源地址）。
   * @param incomingRoot 与目标节点同标签、已写入最新 HTML 的游离容器。
   */
  beforeHydrate?: (incomingRoot: HTMLElement) => void;
}

/**
 * 使用指定 hydration 实现把新渲染 HTML 增量合并到目标容器。
 * @param targetElement 已挂载在文档中的目标正文容器。
 * @param renderedHtml 最新渲染并完成安全清洗的 HTML 字符串。
 * @param hydrate 对容器执行交互 hydration 的幂等函数。
 * @param options 预处理钩子与交互选项。
 */
export function patchMarkdownHtmlWithHydrator(
  targetElement: HTMLElement,
  renderedHtml: string,
  hydrate: (rootElement: ParentNode, options?: MarkdownInteractionOptions) => void,
  options: PatchMarkdownHtmlOptions = {}
): void {
  /** 目标容器所属文档。 */
  const ownerDocument = targetElement.ownerDocument;
  // 关键步骤：在游离节点上构建并 hydrate 新内容，使代码块包装等结构与现有 DOM 对齐，
  // morphdom 才能逐节点比对而非按标签差异整块销毁重建。
  /** 与目标容器同标签同类的游离快照节点。 */
  const incomingRoot = ownerDocument.createElement(targetElement.tagName);
  incomingRoot.className = targetElement.className;
  incomingRoot.innerHTML = renderedHtml;

  // 关键步骤：允许宿主在 hydration 前做 DOM 级 URL 改写等预处理。
  options.beforeHydrate?.(incomingRoot);
  hydrate(incomingRoot, options);

  // 关键步骤：仅增量合并子节点，未变化节点原地保留，不丢失滚动位置与运行时状态。
  morphdom(targetElement, incomingRoot, { childrenOnly: true });

  // 关键步骤：morphdom 同步属性会抹掉运行时写入的图片/视频加载状态类，
  // 二次幂等 hydrate 会按真实加载结果纠正并跳过已包装的节点。
  hydrate(targetElement, options);
}
