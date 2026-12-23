import { SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME } from "@scribdown/shared";

/**
 * 目录跳转的手动平滑滚动动画时长（毫秒）。
 */
const TOC_SCROLL_DURATION_MS = 320;

/**
 * 解析当前预览的滚动容器：优先 `.scribdown-content-scroll`（content-area 内的 absolute 滚动层），
 * 回退文档根滚动元素（工具栏挂载前的极早期，仅作 null 安全）。
 * @returns 当前承载正文纵向 / 横向滚动的元素。
 */
export function resolvePreviewScroller(): HTMLElement {
  return (
    document.querySelector<HTMLElement>(`.${SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME}`) ??
    (document.scrollingElement as HTMLElement | null) ??
    document.documentElement
  );
}

/**
 * 取元素相对当前滚动容器「内容坐标系」的纵向偏移，等价于把 `getBoundingClientRect` 归一到容器内容顶部。
 * @param element 目标元素。
 * @param scroller 滚动容器元素。
 * @returns 元素顶部在容器内容坐标系中的像素偏移。
 */
export function getOffsetTopInScroller(element: Element, scroller: HTMLElement): number {
  return (
    element.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
  );
}

/**
 * 以 `requestAnimationFrame` 手动平滑滚动到目标标题顶部，注入给渲染器的目录跳转使用。
 * 关键步骤：VS Code webview 内容 frame 不动画化原生 `scrollIntoView({ behavior: "smooth" })`
 * （对真实锚点点击会瞬时，且与 reduced-motion 无关），故宿主自行用逐帧 `scrollTop` 实现平滑。
 * 平台差异在此落地，渲染器保持跨端一致（只调用注入的实现）。
 * @param targetElement 目标标题元素。
 */
export function scrollHeadingIntoViewSmoothly(targetElement: HTMLElement): void {
  // 当前正文滚动容器（content-area；工具栏未挂载时回退文档根）。
  const scroller = resolvePreviewScroller();
  // 动画起始纵向滚动量。
  const startY = scroller.scrollTop;
  // 目标纵向滚动量：元素在滚动容器内容坐标系中的顶部偏移。
  const targetY = getOffsetTopInScroller(targetElement, scroller);
  // 本次滚动位移。
  const distance = targetY - startY;
  if (distance === 0) {
    return;
  }
  // 动画起始时间戳，首帧赋值。
  let startTimestamp: number | undefined;

  /**
   * 推进单帧滚动。
   * @param timestamp 当前帧时间戳。
   */
  const stepScroll = (timestamp: number): void => {
    startTimestamp ??= timestamp;
    // 动画进度 0..1。
    const progress = Math.min(1, (timestamp - startTimestamp) / TOC_SCROLL_DURATION_MS);
    // easeInOutCubic 缓动。
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    scroller.scrollTop = startY + distance * eased;
    if (progress < 1) {
      window.requestAnimationFrame(stepScroll);
    }
  };

  window.requestAnimationFrame(stepScroll);
}
