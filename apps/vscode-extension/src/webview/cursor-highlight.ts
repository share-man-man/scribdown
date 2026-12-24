import {
  SOURCE_LINE_ACTIVE_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_BOTTOM_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_TOP_CLASS_NAME
} from "@scribdown/shared";

import { resolvePreviewScroller } from "./scroller";

/**
 * 离屏方向提示所在边缘。
 */
type OffscreenHintEdge = "top" | "bottom";

/**
 * 编辑器光标联动高亮浮层与离屏方向提示控制器。
 */
export interface CursorHighlightController {
  /** 将高亮浮层定位并闪烁覆盖到目标块级元素。 */
  show(targetElement: HTMLElement): void;
  /** 隐藏高亮浮层并清空当前目标引用。 */
  hide(): void;
  /** 仅清空当前目标引用（重渲染替换 DOM 后待下次光标消息重新定位）。 */
  clearActiveTarget(): void;
  /** 内容尺寸变化后重新定位当前高亮浮层。 */
  reposition(): void;
  /** 判断当前高亮块是否在视口外，必要时在对应边缘闪烁提示。 */
  evaluateOffscreenHint(force: boolean): void;
}

/**
 * 计算光标高亮浮层应覆盖的视口矩形。
 * 关键步骤：表格（`display: block; overflow-x: auto`）等祖先自带横向滚动，
 * 行元素可能比其可视区更宽或已被滚出，故按祖先可视区逐层横向裁剪，
 * 避免高亮溢出表格边界或与横向滚动错位。
 * @param element 高亮目标元素。
 * @param scroller 正文纵向滚动容器，向上裁剪的终点。
 * @returns 裁剪后的视口坐标矩形（宽度可能为 0，表示目标已滚出可视区）。
 */
function resolveClampedHighlightRect(element: HTMLElement, scroller: HTMLElement): DOMRect {
  // 目标元素相对视口的原始矩形。
  const rect = element.getBoundingClientRect();
  // 裁剪后的左边界。
  let left = rect.left;
  // 裁剪后的右边界。
  let right = rect.right;
  // 逐层向上遍历的祖先元素。
  let ancestor = element.parentElement;

  while (ancestor && ancestor !== scroller) {
    // 祖先是否为横向滚动容器（内容宽于可视区，且 overflow-x 会裁剪溢出内容）。
    const isHorizontalScrollAncestor =
      ancestor.scrollWidth > ancestor.clientWidth &&
      window.getComputedStyle(ancestor).overflowX !== "visible";

    if (isHorizontalScrollAncestor) {
      // 祖先可视区相对视口的矩形。
      const ancestorRect = ancestor.getBoundingClientRect();
      left = Math.max(left, ancestorRect.left);
      right = Math.min(right, ancestorRect.right);
    }

    ancestor = ancestor.parentElement;
  }

  return new DOMRect(left, rect.top, Math.max(0, right - left), rect.height);
}

/**
 * 创建光标定位高亮浮层及视口外边缘辉光提示控制器。
 * @returns 光标高亮控制器实例。
 */
export function createCursorHighlightController(): CursorHighlightController {
  // 当前光标定位高亮的元素；undefined 表示当前无高亮元素。
  let activeHighlightElement: HTMLElement | undefined;
  // 上次离屏提示所在边缘；undefined 表示高亮块当前在视口内。
  let lastOffscreenHintEdge: OffscreenHintEdge | undefined;

  // 关键步骤：光标定位高亮采用独立浮层，覆盖在目标块之上，不向预览内容 DOM 注入 class。
  const cursorHighlightOverlay = document.createElement("div");
  cursorHighlightOverlay.classList.add(SOURCE_LINE_ACTIVE_CLASS_NAME);
  cursorHighlightOverlay.style.display = "none";
  document.body.appendChild(cursorHighlightOverlay);

  // 关键步骤：高亮块在视口外时，用贴边的弧形辉光浮层提示其方向。
  const offscreenHintOverlay = document.createElement("div");
  offscreenHintOverlay.classList.add(SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME);
  document.body.appendChild(offscreenHintOverlay);

  /**
   * 把光标定位高亮浮层定位覆盖到目标元素之上。
   * @param targetElement 目标块级元素。
   */
  const show = (targetElement: HTMLElement): void => {
    activeHighlightElement = targetElement;

    // 当前正文滚动容器，同时作为高亮浮层宿主。
    const scroller = resolvePreviewScroller();
    // 关键步骤：浮层须挂在滚动容器内，方能以容器内容坐标定位、随内容滚动自然移动；
    // 容器在重渲染中可能被替换，故每次定位都纠正宿主归属。
    if (cursorHighlightOverlay.parentElement !== scroller) {
      scroller.appendChild(cursorHighlightOverlay);
    }

    // 目标元素相对视口的矩形，横向按祖先滚动容器（如横向滚动的表格）可视区裁剪。
    const rect = resolveClampedHighlightRect(targetElement, scroller);
    // 滚动容器可视区相对视口的矩形，用于把视口坐标换算为容器内容坐标。
    const scrollerRect = scroller.getBoundingClientRect();

    // 浮层使用滚动容器内容坐标定位，随容器滚动自然移动，无需在滚动时更新。
    cursorHighlightOverlay.style.top = `${rect.top - scrollerRect.top + scroller.scrollTop}px`;
    cursorHighlightOverlay.style.left = `${rect.left - scrollerRect.left + scroller.scrollLeft}px`;
    cursorHighlightOverlay.style.width = `${rect.width}px`;
    cursorHighlightOverlay.style.height = `${rect.height}px`;
    cursorHighlightOverlay.style.display = "block";

    // 关键步骤：浮层为复用元素，重置动画以便每次定位都重新触发 1s 闪烁。
    cursorHighlightOverlay.style.animation = "none";
    void cursorHighlightOverlay.offsetWidth;
    cursorHighlightOverlay.style.animation = "";
  };

  /**
   * 在指定边缘闪一次弧形辉光，提示视口外高亮块的方向。
   * @param edge 提示所在边缘：top 表示高亮块在上方，bottom 表示在下方。
   */
  const flashOffscreenHint = (edge: OffscreenHintEdge): void => {
    // 目标边缘对应的修饰 class。
    const edgeClassName =
      edge === "top"
        ? SOURCE_LINE_OFFSCREEN_HINT_TOP_CLASS_NAME
        : SOURCE_LINE_OFFSCREEN_HINT_BOTTOM_CLASS_NAME;

    offscreenHintOverlay.className = `${SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME} ${edgeClassName}`;

    // 关键步骤：浮层为复用元素，重置动画以便每次都重新触发闪烁。
    offscreenHintOverlay.style.animation = "none";
    void offscreenHintOverlay.offsetWidth;
    offscreenHintOverlay.style.animation = "";
  };

  return {
    show,
    hide(): void {
      activeHighlightElement = undefined;
      cursorHighlightOverlay.style.display = "none";
    },
    clearActiveTarget(): void {
      activeHighlightElement = undefined;
    },
    reposition(): void {
      if (activeHighlightElement) {
        show(activeHighlightElement);
      }
    },
    evaluateOffscreenHint(force: boolean): void {
      if (!activeHighlightElement) {
        lastOffscreenHintEdge = undefined;
        return;
      }

      // 高亮块相对视口的矩形。
      const rect = activeHighlightElement.getBoundingClientRect();
      // 当前滚动容器可视区相对视口的矩形，其上 / 下边界用于判定高亮块是否在可视区外。
      const viewportRect = resolvePreviewScroller().getBoundingClientRect();
      // 高亮块所在边缘：完全在可视区上方为 top，完全在下方为 bottom，部分可见为 undefined。
      const edge: OffscreenHintEdge | undefined =
        rect.bottom <= viewportRect.top
          ? "top"
          : rect.top >= viewportRect.bottom
            ? "bottom"
            : undefined;

      if (edge && (force || edge !== lastOffscreenHintEdge)) {
        flashOffscreenHint(edge);
      }

      lastOffscreenHintEdge = edge;
    }
  };
}
