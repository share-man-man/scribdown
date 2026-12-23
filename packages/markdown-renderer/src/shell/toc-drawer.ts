/**
 * 工具栏目录侧栏（TOC Drawer）模块：构建侧栏面板、标题栏、空态/目录树及开关按钮状态联动。
 */

import {
  CRAYON_DOT_CLASS_NAME,
  FRAME_PENCIL_COMPACT_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLOSE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_EMPTY_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_TITLE_CLASS_NAME,
  t
} from "@scribdown/shared";

import { createUiIconMarkup } from "../shared/ui-icon";
import {
  collectTocHeadingsFromDom,
  createTocNavElement,
  createTocTree,
  hydrateToc
} from "../hydrate/toc";

/**
 * 创建目录侧栏所需入参。
 */
export interface TocDrawerOptions {
  /** 目录采集与侧栏挂载作用域容器。 */
  container: Element;
  /** 目录条目跳转到目标标题的滚动实现。 */
  scrollToHeading: (targetElement: HTMLElement) => void;
  /** 开关按钮由调用方提供的通用工厂，用于保持工具栏按钮统一样式。 */
  toggleButtonElement: HTMLButtonElement;
  /**
   * 侧栏开合态变化时的回调（用于联动调宽手柄显隐与互斥收起「更多」菜单）。
   * @param open 切换后的展开状态。
   */
  onOpenChange: (open: boolean) => void;
}

/**
 * 目录侧栏控制句柄。
 */
export interface TocDrawerController {
  /** 侧栏面板根元素。 */
  panelElement: HTMLDivElement;
  /**
   * 切换目录侧栏展开态并同步按钮图标与无障碍属性。
   * @param open 目标展开状态。
   */
  setOpen: (open: boolean) => void;
  /** 查询目录侧栏当前是否展开。 */
  isOpen: () => boolean;
}

/**
 * 构建目录侧栏面板并绑定开合联动。
 * 目录树与正文行内 `[TOC]` 共用 {@link createTocNavElement} 与 {@link hydrateToc}，
 * 确保层级、折叠按钮与跳转行为完全一致。
 * @param ownerDocument 目标文档对象。
 * @param options 目录侧栏配置选项。
 * @returns 目录侧栏控制句柄。
 */
export function createTocDrawer(
  ownerDocument: Document,
  options: TocDrawerOptions
): TocDrawerController {
  /** 拆解配置参数。 */
  const { container, scrollToHeading, toggleButtonElement, onOpenChange } = options;
  /** 目录按钮收起态手绘图标 HTML。 */
  const tocCollapsedIconMarkup = createUiIconMarkup("toc");
  /** 目录按钮展开态手绘图标 HTML。 */
  const tocExpandedIconMarkup = createUiIconMarkup("tocOpen");

  /** 目录侧栏根面板（与正文滚动层共用细滚动条样式）。 */
  const panelElement = ownerDocument.createElement("div");
  panelElement.className = `${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME} ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`;

  /** 抽屉顶部标题栏。 */
  const titleElement = ownerDocument.createElement("div");
  titleElement.className = SCRIBDOWN_TOOLBAR_TOC_PANEL_TITLE_CLASS_NAME;

  /** 抽屉顶部标题文本节点。 */
  const titleTextElement = ownerDocument.createElement("span");
  titleTextElement.textContent = t("toolbar.toc");
  titleElement.appendChild(titleTextElement);

  /** 抽屉右上角关闭按钮（显式复用紧凑铅笔圆角边框与蜡笔点染原语）。 */
  const closeButtonElement = ownerDocument.createElement("button");
  closeButtonElement.type = "button";
  closeButtonElement.className = `${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLOSE_CLASS_NAME} ${FRAME_PENCIL_COMPACT_CLASS_NAME} ${CRAYON_DOT_CLASS_NAME}`;
  closeButtonElement.setAttribute("aria-label", t("toolbar.tocClose"));
  closeButtonElement.innerHTML = createUiIconMarkup("close");

  toggleButtonElement.setAttribute("aria-expanded", "false");

  /**
   * 切换目录侧栏展开态并同步工具栏目录按钮图标、高亮与无障碍标签。
   * @param open 是否打开目录侧栏。
   */
  const setOpen = (open: boolean): void => {
    panelElement.classList.toggle("is-open", open);
    // 关键步骤：按钮同步呈现开合态 —— 展开后切换为带左向箭头的收起图标并更新提示文案。
    toggleButtonElement.innerHTML = open ? tocExpandedIconMarkup : tocCollapsedIconMarkup;
    toggleButtonElement.setAttribute("aria-expanded", String(open));
    toggleButtonElement.setAttribute("aria-label", open ? t("toolbar.tocClose") : t("toolbar.toc"));
    onOpenChange(open);
  };

  closeButtonElement.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(false);
  });
  titleElement.appendChild(closeButtonElement);
  panelElement.appendChild(titleElement);

  // 关键步骤：与 inline [TOC] 共用标题采集、树构造与交互绑定，保证两处目录体验一致。
  /** 从正文采集到的全部标题列表。 */
  const tocHeadings = collectTocHeadingsFromDom(container);
  if (tocHeadings.length === 0) {
    /** 无标题时的空态提示段落。 */
    const emptyElement = ownerDocument.createElement("p");
    emptyElement.className = SCRIBDOWN_TOOLBAR_TOC_PANEL_EMPTY_CLASS_NAME;
    emptyElement.textContent = t("toolbar.tocEmpty");
    panelElement.appendChild(emptyElement);
  } else {
    /** 层级化后的目录树。 */
    const tocTree = createTocTree(tocHeadings);
    /** 目录导航 DOM。 */
    const tocNavElement = createTocNavElement(ownerDocument, tocTree);
    panelElement.appendChild(tocNavElement);
    hydrateToc(tocNavElement, scrollToHeading);
  }

  toggleButtonElement.addEventListener("click", (event) => {
    event.stopPropagation();
    setOpen(!panelElement.classList.contains("is-open"));
  });

  return {
    panelElement,
    setOpen,
    isOpen: () => panelElement.classList.contains("is-open")
  };
}
