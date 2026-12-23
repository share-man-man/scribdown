/**
 * 工具栏当前章节 Scrollspy 模块：随正文滚动实时追踪当前可视区所属标题，
 * 同步更新工具栏左侧章节指示器文案与目录侧栏的当前项高亮。
 */

import {
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME,
  TOC_LINK_ACTIVE_CLASS_NAME,
  TOC_LINK_CLASS_NAME
} from "@scribdown/shared";

import { findAnchorTargetElement } from "../shared/anchor";

/** 判定线：标题 top 越过工具栏下沿（距视口顶 48px）即视为已进入当前章节。 */
const ACTIVE_HEADING_OFFSET_PX = 48;

/**
 * 章节滚动追踪器控制句柄。
 */
export interface HeadingScrollspyController {
  /** 位于工具栏最左侧的当前章节指示器节点。 */
  element: HTMLDivElement;
  /** 清理 rAF 句柄与窗口 scroll/resize 监听。 */
  teardown: () => void;
}

/**
 * 创建正文标题 Scrollspy 指示器并联动目录侧栏当前项高亮。
 * 正文无带 ID 标题时返回 `null`。
 * @param ownerDocument 目标文档对象。
 * @param container 工具栏挂载容器（用于查找 `.scribdown-markdown` 标题范围）。
 * @param tocPanel 目录侧栏面板（用于建立「标题元素 → 目录链接」反向映射）。
 * @returns 指示器控制句柄；无标题时返回 `null`。
 */
export function createHeadingScrollspy(
  ownerDocument: Document,
  container: Element,
  tocPanel: HTMLElement
): HeadingScrollspyController | null {
  /** 正文 Markdown 容器，作为标题采集作用域。 */
  const markdownContainer = container.matches(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`)
    ? (container as HTMLElement)
    : container.querySelector<HTMLElement>(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`);
  /** 正文内全部带 id 的标题元素，按文档顺序排列，用于判定当前章节。 */
  const headingElements = markdownContainer
    ? Array.from(
        markdownContainer.querySelectorAll<HTMLHeadingElement>(
          "h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]"
        )
      )
    : [];

  if (headingElements.length === 0) {
    return null;
  }

  /** 指示器容器（position:relative 承载 hover tip），点击跳转到当前章节标题。 */
  const currentHeadingElement = ownerDocument.createElement("div");
  currentHeadingElement.className = SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME;
  // 关键步骤：作为可点击元素暴露给辅助技术，并支持键盘聚焦 / 触发。
  currentHeadingElement.setAttribute("role", "button");
  currentHeadingElement.tabIndex = 0;

  /** 指示器可见文本节点（最宽 120px，超出省略号）。 */
  const currentHeadingTextElement = ownerDocument.createElement("span");
  currentHeadingTextElement.className = SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME;
  currentHeadingElement.appendChild(currentHeadingTextElement);

  /** 上一次写入的标题文本，相同则跳过 DOM 写入。 */
  let lastHeadingText = "";
  /** 当前命中的标题元素，供点击跳转使用。 */
  let activeHeadingElement: HTMLHeadingElement = headingElements[0];

  // 关键步骤：建立「正文标题元素 → 目录链接」映射，统一使用 findAnchorTargetElement 解析编码 ID。
  /** 正文标题元素 → 目录侧栏对应跳转链接的映射。 */
  const tocLinkByHeading = new Map<HTMLHeadingElement, HTMLAnchorElement>();
  tocPanel
    .querySelectorAll<HTMLAnchorElement>(`a.${TOC_LINK_CLASS_NAME}`)
    .forEach((linkElement) => {
      /** 链接目标标题 id（去掉前导 #）。 */
      const rawTargetId = (linkElement.getAttribute("href") ?? "").slice(1);
      /** 命中的目标元素。 */
      const targetElement = findAnchorTargetElement(ownerDocument, rawTargetId);
      if (targetElement instanceof HTMLHeadingElement) {
        tocLinkByHeading.set(targetElement, linkElement);
      }
    });

  /** 当前高亮的目录链接；undefined 表示尚未高亮任何项。 */
  let activeTocLink: HTMLAnchorElement | undefined;

  /**
   * 把目录侧栏「当前章节」高亮切换到指定标题对应的链接上。
   * 按链接元素去重，未变化时直接返回，避免每帧重复读写 DOM。
   * @param headingElement 当前命中的正文标题元素。
   */
  const setActiveTocLink = (headingElement: HTMLHeadingElement): void => {
    /** 命中标题对应的目录链接，无对应项时为 undefined。 */
    const nextLink = tocLinkByHeading.get(headingElement);
    if (nextLink === activeTocLink) {
      return;
    }
    if (activeTocLink) {
      activeTocLink.classList.remove(TOC_LINK_ACTIVE_CLASS_NAME);
      activeTocLink.removeAttribute("aria-current");
    }
    if (nextLink) {
      nextLink.classList.add(TOC_LINK_ACTIVE_CLASS_NAME);
      // 关键步骤：aria-current 把「当前所在位置」语义同步给读屏，与高亮类保持一致。
      nextLink.setAttribute("aria-current", "location");
    }
    activeTocLink = nextLink;
  };

  /**
   * 计算当前可视区所属标题并刷新指示器文本、hover tip 与目录高亮。
   * 取文档顺序中最后一个 top ≤ 判定线的标题；都未越线时回退到首个标题。
   */
  const updateCurrentHeading = (): void => {
    /** 命中的当前标题元素，默认首个标题。 */
    let activeElement: HTMLHeadingElement = headingElements[0];
    for (const headingElement of headingElements) {
      if (headingElement.getBoundingClientRect().top <= ACTIVE_HEADING_OFFSET_PX) {
        activeElement = headingElement;
      } else {
        break;
      }
    }
    // 关键步骤：始终同步当前标题引用（即便文本未变），保证点击跳转目标准确。
    activeHeadingElement = activeElement;
    // 关键步骤：同步目录侧栏高亮到当前章节；按元素去重，独立于下方的文本去重短路。
    setActiveTocLink(activeElement);
    /** 当前标题可见文本。 */
    const headingText = activeElement.textContent?.trim() ?? "";
    if (headingText === lastHeadingText) {
      return;
    }
    lastHeadingText = headingText;
    currentHeadingTextElement.textContent = headingText;
    // 关键步骤：全文写入 aria-label，hover 时由 ::after 读取展示完整标题。
    currentHeadingElement.setAttribute("aria-label", headingText);
  };

  /** 点击或键盘触发：平滑滚动到当前章节标题。 */
  const jumpToActiveHeading = (): void => {
    activeHeadingElement.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  currentHeadingElement.addEventListener("click", jumpToActiveHeading);
  currentHeadingElement.addEventListener("keydown", (event) => {
    // 关键步骤：role=button 需自行处理 Enter / Space 触发。
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      jumpToActiveHeading();
    }
  });

  /** 文档所属窗口，用于监听滚动与缩放事件。 */
  const ownerWindow = ownerDocument.defaultView;
  /** rAF 节流句柄，避免滚动时每个事件都同步读取 rect。 */
  let scrollRafId = 0;
  /** 滚动/缩放回调：在一帧内合并一次计算。 */
  const onScrollOrResize = (): void => {
    if (scrollRafId) {
      return;
    }
    scrollRafId =
      ownerWindow?.requestAnimationFrame(() => {
        scrollRafId = 0;
        updateCurrentHeading();
      }) ?? 0;
  };

  // 关键步骤：正文在 .scribdown-content-scroll 内部滚动，scroll 事件不冒泡，
  // 故在捕获阶段监听 window，可同时捕获内部滚动层派发的 scroll。
  ownerWindow?.addEventListener("scroll", onScrollOrResize, {
    passive: true,
    capture: true
  });
  ownerWindow?.addEventListener("resize", onScrollOrResize, { passive: true });
  updateCurrentHeading();

  return {
    element: currentHeadingElement,
    teardown() {
      if (scrollRafId) {
        ownerWindow?.cancelAnimationFrame(scrollRafId);
      }
      ownerWindow?.removeEventListener("scroll", onScrollOrResize, { capture: true });
      ownerWindow?.removeEventListener("resize", onScrollOrResize);
    }
  };
}
