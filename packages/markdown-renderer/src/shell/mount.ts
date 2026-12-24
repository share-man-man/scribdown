/**
 * 浮动页面工具栏装配入口：负责容器滚动层幂等包裹、旧实例 teardown、
 * 最小化态延续以及目录侧栏 / 调宽手柄 / 更多菜单 / Scrollspy 的组合挂载。
 */

import {
  CRAYON_DOT_BEFORE_CLASS_NAME,
  FRAME_CLASS_NAME,
  LocalePreference,
  SCRIBDOWN_CONTENT_AREA_CLASS_NAME,
  SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  SCRIBDOWN_TOC_HOST_CLASS_NAME,
  SCRIBDOWN_TOC_RESIZER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_RESTORE_BTN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME,
  type UiIconVariant,
  t
} from "@scribdown/shared";

import { createUiIconMarkup } from "../shared/ui-icon";
import type { MarkdownInteractionOptions } from "../index";
import { createMoreMenu } from "./more-menu";
import { createHeadingScrollspy } from "./scrollspy";
import { createTocDrawer } from "./toc-drawer";
import { createTocResizer } from "./toc-resizer";

/**
 * 每个 container 上当前工具栏实例的清理函数。
 * 重复挂载前先调用，断开上一轮注册在 document / window 上的全局监听，避免监听堆积与脏写入。
 */
const pageToolbarTeardowns = new WeakMap<Element, () => void>();

/**
 * 创建一个浮动工具栏图标按钮。
 * @param ownerDocument 目标文档对象。
 * @param ariaLabel 可访问名称（同时用作 tooltip）。
 * @param iconVariant 手绘 UI 图标变体。
 * @returns 配置完成的按钮元素。
 */
function createPageToolbarButton(
  ownerDocument: Document,
  ariaLabel: string,
  iconVariant: UiIconVariant
): HTMLButtonElement {
  /** 工具栏按钮节点。 */
  const buttonElement = ownerDocument.createElement("button");
  buttonElement.type = "button";
  buttonElement.className = `${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME} ${CRAYON_DOT_BEFORE_CLASS_NAME}`;
  buttonElement.setAttribute("aria-label", ariaLabel);
  buttonElement.innerHTML = createUiIconMarkup(iconVariant);
  return buttonElement;
}

/**
 * 幂等确保容器具备 `.scribdown-toc-host > .scribdown-content-area > .scribdown-content-scroll`
 * 布局层级，并把散落的正文节点归集进内部滚动层。
 * @param ownerDocument 目标文档对象。
 * @param container 工具栏挂载容器。
 * @returns 正文外层区域与实际滚动层节点。
 */
function ensureContentScrollLayers(
  ownerDocument: Document,
  container: Element
): { contentAreaElement: HTMLElement; contentScrollElement: HTMLElement } {
  container.classList.add(SCRIBDOWN_TOC_HOST_CLASS_NAME);

  /** 正文列容器（flex item，占满 TOC 之外的剩余宽度，作为滚动层的定位上下文）。 */
  let contentAreaElement = container.querySelector<HTMLElement>(
    `:scope > .${SCRIBDOWN_CONTENT_AREA_CLASS_NAME}`
  );
  if (!contentAreaElement) {
    contentAreaElement = ownerDocument.createElement("div");
    contentAreaElement.className = SCRIBDOWN_CONTENT_AREA_CLASS_NAME;
    container.appendChild(contentAreaElement);
  }

  /** 正文内部滚动层（absolute+inset:0 铺满 content-area，正文实际在此滚动）。 */
  let contentScrollElement = contentAreaElement.querySelector<HTMLElement>(
    `:scope > .${SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME}`
  );
  if (!contentScrollElement) {
    contentScrollElement = ownerDocument.createElement("div");
    // 关键步骤：正文滚动层与目录侧栏共用同一套手绘细滚动条样式。
    contentScrollElement.className = `${SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME} ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`;
    contentAreaElement.appendChild(contentScrollElement);
  }

  // 关键步骤：把裸挂在 container / content-area 下的正文内容全部移入滚动层；幂等场景下不重复搬动。
  const settledArea = contentAreaElement;
  const settledScroll = contentScrollElement;
  [...Array.from(container.children), ...Array.from(settledArea.children)].forEach((child) => {
    if (
      child === settledArea ||
      child === settledScroll ||
      child.classList.contains(SCRIBDOWN_TOOLBAR_CLASS_NAME) ||
      child.classList.contains(SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME)
    ) {
      return;
    }
    settledScroll.appendChild(child);
  });

  return {
    contentAreaElement: settledArea,
    contentScrollElement: settledScroll
  };
}

/**
 * 在指定容器内构造并挂载浮动工具栏（当前章节指示器 / 目录侧栏 / 更多菜单 / 最小化恢复入口）。
 * 重复调用时会先卸载旧实例监听并清理旧 DOM，同时保留最小化状态，便于实时预览或语言切换时无缝重建。
 * @param ownerDocument 目标 document。
 * @param container 工具栏与目录抽屉的物理挂载点，同时作为目录采集作用域。
 * @param scrollToHeading 目录跳转到目标标题的滚动实现（由宿主注入）。
 * @param options 宿主语言、主题设置与可用操作回调。
 */
export function mountPageToolbar(
  ownerDocument: Document,
  container: Element,
  scrollToHeading: (targetElement: HTMLElement) => void,
  options: MarkdownInteractionOptions
): void {
  /** 提取宿主交互配置，语言偏好默认跟随系统。 */
  const {
    onLocaleChange,
    localePreference = LocalePreference.System,
    hostLocale,
    onExportPdf,
    themePreference,
    onThemeChange
  } = options;

  // 关键步骤：重挂载前先执行上一轮实例的清理，断开 document / window 监听，避免重复绑定。
  pageToolbarTeardowns.get(container)?.();
  pageToolbarTeardowns.delete(container);

  /** 本轮实例的清理回调集合，重挂载前统一断开。 */
  const teardownCallbacks: Array<() => void> = [];

  // 关键步骤：记录上一轮工具栏是否处于最小化态，保证实时预览或自动刷新重挂载时不意外弹回展开。
  /** 重挂载前的旧工具栏节点。 */
  const previousToolbar = container.querySelector(`:scope > .${SCRIBDOWN_TOOLBAR_CLASS_NAME}`);
  /** 是否需要在新工具栏上延续最小化状态。 */
  const wasMinimized =
    previousToolbar?.classList.contains(SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME) ?? false;

  // 移除 container 作用域内的旧实例，避免重渲染后重复挂载。
  previousToolbar?.remove();
  container.querySelector(`:scope > .${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME}`)?.remove();
  container.querySelector(`:scope > .${SCRIBDOWN_TOC_RESIZER_CLASS_NAME}`)?.remove();

  /** 正文外层容器与内部滚动层。 */
  const { contentAreaElement, contentScrollElement } = ensureContentScrollLayers(
    ownerDocument,
    container
  );

  /** 工具栏容器（横向布局，显式复用钢笔圆角边框）。 */
  const toolbarElement = ownerDocument.createElement("div");
  toolbarElement.className = `${SCRIBDOWN_TOOLBAR_CLASS_NAME} ${FRAME_CLASS_NAME}`;

  /** 工具栏目录切换按钮。 */
  const tocButtonElement = createPageToolbarButton(ownerDocument, t("toolbar.toc"), "toc");
  /** 工具栏「更多」菜单触发按钮。 */
  const moreButtonElement = createPageToolbarButton(ownerDocument, t("toolbar.more"), "more");
  /** 工具栏最小化后留在右上角的紧凑展开按钮。 */
  const restoreButtonElement = createPageToolbarButton(
    ownerDocument,
    t("toolbar.restore"),
    "restore"
  );
  restoreButtonElement.classList.add(SCRIBDOWN_TOOLBAR_RESTORE_BTN_CLASS_NAME);

  /** 目录侧栏拖拽调宽控制器。 */
  const tocResizer = createTocResizer(ownerDocument, container as HTMLElement);
  teardownCallbacks.push(tocResizer.teardown);

  /**
   * 切换工具栏最小化态；最小化前先关闭「更多」下拉与嵌套浮层。
   * @param minimized 是否收起为最小化态。
   */
  const setToolbarMinimized = (minimized: boolean): void => {
    if (minimized) {
      moreMenu.close();
    }
    toolbarElement.classList.toggle(SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME, minimized);
  };

  /** 「更多」下拉菜单控制器。 */
  const moreMenu = createMoreMenu(ownerDocument, {
    container,
    contentScrollElement,
    triggerButtonElement: moreButtonElement,
    localePreference,
    hostLocale,
    themePreference,
    onLocaleChange,
    onThemeChange,
    onExportPdf,
    onMinimize: () => {
      setToolbarMinimized(true);
      // 关键步骤：最小化后将焦点移至角落展开按钮，避免焦点落空。
      restoreButtonElement.focus({ preventScroll: true });
    },
    onRemountForLocale: (nextLocalePreference, activeThemePreference) => {
      mountPageToolbar(ownerDocument, container, scrollToHeading, {
        ...options,
        localePreference: nextLocalePreference,
        themePreference: activeThemePreference
      });
    }
  });
  teardownCallbacks.push(moreMenu.teardown);

  /** 目录侧栏抽屉控制器（展开时联动显示调宽手柄并收起「更多」菜单）。 */
  const tocDrawer = createTocDrawer(ownerDocument, {
    container,
    scrollToHeading,
    toggleButtonElement: tocButtonElement,
    onOpenChange: (open) => {
      tocResizer.setOpen(open);
      if (open) {
        moreMenu.close();
      }
    }
  });

  restoreButtonElement.addEventListener("click", (event) => {
    event.stopPropagation();
    setToolbarMinimized(false);
    // 关键步骤：展开后将焦点交还「更多」按钮，保证键盘操作连贯。
    moreButtonElement.focus({ preventScroll: true });
  });

  /** 导出状态区（仅启用导出 PDF 时挂载于工具栏内）。 */
  if (moreMenu.exportStatusElement) {
    toolbarElement.appendChild(moreMenu.exportStatusElement);
  }

  /** 当前章节滚动追踪器（文档无标题时返回 null）。 */
  const scrollspy = createHeadingScrollspy(ownerDocument, container, tocDrawer.panelElement);
  if (scrollspy) {
    teardownCallbacks.push(scrollspy.teardown);
    // 指示器置于工具栏最左侧（目录按钮之前）。
    toolbarElement.appendChild(scrollspy.element);
  }

  // 关键步骤：菜单挂在工具栏内部，便于以工具栏为锚点做绝对定位。
  toolbarElement.append(
    tocButtonElement,
    moreButtonElement,
    restoreButtonElement,
    moreMenu.menuElement
  );
  if (wasMinimized) {
    setToolbarMinimized(true);
  }

  // 关键步骤：toolbar 仍为 fixed 浮动元素，append 到 container 末尾；
  // tocPanel 与调宽手柄均为 flex item，插在 contentArea 之前以位于正文左侧。
  container.appendChild(toolbarElement);
  container.insertBefore(tocDrawer.panelElement, contentAreaElement);
  container.insertBefore(tocResizer.element, contentAreaElement);

  // 关键步骤：登记本轮实例的统一清理函数，供下次重挂载前断开全部全局监听。
  pageToolbarTeardowns.set(container, () => {
    teardownCallbacks.forEach((callback) => {
      callback();
    });
  });
}
