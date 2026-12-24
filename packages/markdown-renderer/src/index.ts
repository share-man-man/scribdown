/**
 * `@scribdown/markdown-renderer` 完整公共入口：
 * - `pipeline/`：纯 AST → 安全 HTML（`renderMarkdown`，亦可经 `@scribdown/markdown-renderer/pipeline` 单独引入）
 * - `hydrate/`：正文内 DOM 交互增强与打印准备（`hydrateMarkdown`、`withPreparedMarkdownForPrint`）
 * - `shell/`：浮动页面工具栏与目录侧栏（`mountMarkdownToolbar`）
 * - `shared/`：跨端通用增量更新、锚点查找、排版密度与主题工具
 */

import type { LocalePreference, ThemePreference } from "@scribdown/shared";

import { defaultScrollToHeading, hydrateMarkdown } from "./hydrate";
import { patchMarkdownHtmlWithHydrator, type PatchMarkdownHtmlOptions } from "./shared/patch-dom";
import { mountPageToolbar } from "./shell/mount";
import { applyContentWidth, loadContentWidth } from "./shell/preferences";

export { renderMarkdown } from "./pipeline";
export { hydrateMarkdown } from "./hydrate";
export { resolveMarkdownPreviewThemeClass, withPreparedMarkdownForPrint } from "./hydrate/print";
export { findAnchorTargetElement } from "./shared/anchor";
export { applyContentDensity, normalizeContentDensity } from "./shared/content-density";
export type { PatchMarkdownHtmlOptions } from "./shared/patch-dom";
export {
  applyThemePreference,
  loadThemePreference,
  readStoredThemePreference,
  saveThemePreference
} from "./shared/theme";

/**
 * Markdown 交互 hydration 与工具栏的可注入选项，用于让各宿主落地平台差异，
 * 渲染器自身保持跨端一致（仅调用注入的实现）。
 */
export interface MarkdownInteractionOptions {
  /**
   * 目录条目跳转到目标标题的滚动实现，由宿主注入以适配各端平滑滚动差异。
   * @param targetElement 目标标题元素。
   */
  scrollToHeading?: (targetElement: HTMLElement) => void;
  /**
   * 用户从工具栏切换界面语言偏好后的通知回调。
   * @param preference 用户选中的语言偏好。
   */
  onLocaleChange?: (preference: LocalePreference) => void;
  /**
   * 宿主提供的整篇文档 PDF 导出操作。异步宿主应返回任务，供工具栏显示准备状态。
   * @param density 当前正文的间距百分比，供独立打印页复用。
   */
  onExportPdf?: (density: number) => void | Promise<void>;
  /** 宿主当前保存的语言偏好，缺省时视为跟随系统。 */
  localePreference?: LocalePreference;
  /** 宿主原始系统语言标签，选择「跟随系统」时用它即时刷新工具栏文案。 */
  hostLocale?: string | null;
  /** 宿主当前保存的主题偏好，缺省时按本地存储或默认跟随系统处理。 */
  themePreference?: ThemePreference;
  /**
   * 用户从工具栏切换主题偏好后的通知回调。
   * @param preference 用户选中的主题偏好。
   */
  onThemeChange?: (preference: ThemePreference) => void;
}

/**
 * 将最新渲染的安全 HTML 增量合并到已挂载的目标 Markdown 容器中：
 * 在游离同标签容器上执行预处理与首次 hydration 对齐结构，通过 `morphdom` 仅更新变化节点，
 * 再执行一次幂等 hydration 纠正运行时状态类，原地保留滚动位置与未变节点。
 * @param targetElement 已挂载在文档中的目标正文容器。
 * @param renderedHtml 最新渲染并完成安全清洗的 HTML 字符串。
 * @param options 预处理钩子（如相对 URL 改写）与交互选项。
 */
export function patchMarkdownHtml(
  targetElement: HTMLElement,
  renderedHtml: string,
  options: PatchMarkdownHtmlOptions = {}
): void {
  patchMarkdownHtmlWithHydrator(targetElement, renderedHtml, hydrateMarkdown, options);
}

/**
 * 在指定 DOM 容器上挂载 Scribdown 浮动工具栏（当前章节 / 目录 / 页面宽度 / 紧凑度 / 主题 / 语言）。
 * 仅在浏览器环境生效；非浏览器环境（如 Node.js 单测）或 SSR 阶段直接跳过。
 * 重复调用会先清理 container 内的旧实例，可在每次 {@link hydrateMarkdown} 后安全重新挂载。
 * @param container 目标挂载容器；同时作为目录采集与点击外部关闭的作用域。
 * @param options 可注入交互选项（如目录跳转滚动实现）。
 */
export function mountMarkdownToolbar(
  container: Element,
  options: MarkdownInteractionOptions = {}
): void {
  /** 容器所属的 document。 */
  const ownerDocument = container.ownerDocument;
  if (!ownerDocument) {
    return;
  }
  if (typeof ownerDocument.defaultView?.scrollTo !== "function") {
    return;
  }
  /** 宿主未显式注入时，从所属窗口读取语言，保证“跟随应用语言”可恢复初始语言。 */
  const hostLocale = options.hostLocale ?? ownerDocument.defaultView.navigator.language;
  // 关键步骤：恢复上次保存的内容宽度，再挂载工具栏。
  applyContentWidth(ownerDocument, loadContentWidth(ownerDocument));
  mountPageToolbar(ownerDocument, container, options.scrollToHeading ?? defaultScrollToHeading, {
    ...options,
    hostLocale
  });
}
