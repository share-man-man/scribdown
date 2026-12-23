/**
 * 浮动页面工具栏：目录侧栏、「更多」菜单（回到顶部 / 页面宽度 / 紧凑程度 / 语言 / 关于）
 * 与当前章节 scrollspy 指示器。
 */

import {
  CONTENT_WIDTH_STORAGE_KEY,
  CONTENT_DENSITY_MIN,
  CONTENT_DENSITY_MAX,
  CONTENT_DENSITY_STANDARD_DATA_ATTRIBUTE,
  CONTENT_DENSITY_STEP,
  CRAYON_BAND_CLASS_NAME,
  CRAYON_DOT_BEFORE_CLASS_NAME,
  CRAYON_DOT_CLASS_NAME,
  CRAYON_STROKE_CLASS_NAME,
  DEFAULT_CONTENT_DENSITY,
  FRAME_CLASS_NAME,
  FRAME_PENCIL_COMPACT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_RESTORE_BTN_CLASS_NAME,
  getActiveLocale,
  LOCALE_PREFERENCE_OPTIONS,
  LocalePreference,
  type LocalePreferenceOption,
  PROJECT_HOMEPAGE_URL,
  SCRIBDOWN_CONTENT_AREA_CLASS_NAME,
  SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  SCRIBDOWN_TOC_HOST_CLASS_NAME,
  SCRIBDOWN_TOC_RESIZER_CLASS_NAME,
  SCRIBDOWN_TOC_RESIZING_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_LANGUAGE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLOSE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_EMPTY_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_TITLE_CLASS_NAME,
  THEME_PREFERENCE_OPTIONS,
  ThemePreference,
  TOC_LINK_ACTIVE_CLASS_NAME,
  TOC_LINK_CLASS_NAME,
  TOC_WIDTH_CSS_VAR,
  TOC_WIDTH_DEFAULT_PX,
  TOC_WIDTH_MAX_HOST_RATIO,
  TOC_WIDTH_MAX_PX,
  TOC_WIDTH_MIN_PX,
  TOC_WIDTH_STORAGE_KEY,
  UI_ICON_CLASS_NAME,
  UI_ICON_VARIANT_CLASS_NAMES,
  setActiveLocaleFromPreference,
  t
} from "@scribdown/shared";

import { rerenderMermaidBlocksForTheme } from "./code/mermaid-renderer";
import {
  applyContentDensity,
  loadContentDensity,
  saveContentDensity
} from "./core/content-density";
import { applyThemePreference, readStoredThemePreference, saveThemePreference } from "./core/theme";
import type { MarkdownInteractionOptions } from "./index";

import {
  collectTocHeadingsFromDom,
  createTocNavElement,
  createTocTree,
  hydrateToc
} from "./syntax/toc";

// ─── Page Toolbar ────────────────────────────────────────────────────────────

// 页面宽度预设列表（label 用于按钮徽章，value 为 CSS max-width 值）。
const TOOLBAR_WIDTH_PRESETS: Array<{ label: string; value: string }> = [
  { label: "680", value: "680px" },
  { label: "840", value: "840px" },
  { label: "1080", value: "1080px" },
  { label: "100%", value: "100%" }
];

// 默认内容宽度。
const TOOLBAR_DEFAULT_WIDTH = "840px";

/**
 * 获取语言选择器中单个选项的显示文案。
 * 「跟随系统」随当前界面语言翻译；实际语言名始终显示其原生自称，避免用户在陌生翻译中找不到目标语言。
 * @param option 语言偏好选项。
 * @returns 用于语言菜单的可见文本。
 */
function getLocaleOptionLabel(option: LocalePreferenceOption | undefined): string {
  return option?.nativeLabel ?? LOCALE_PREFERENCE_OPTIONS[0].nativeLabel;
}

/**
 * 从 localStorage 读取已保存的内容宽度，不可用时返回默认值。
 * @returns 宽度 CSS 值字符串。
 */
function loadContentWidth(): string {
  try {
    return localStorage.getItem(CONTENT_WIDTH_STORAGE_KEY) ?? TOOLBAR_DEFAULT_WIDTH;
  } catch {
    return TOOLBAR_DEFAULT_WIDTH;
  }
}

/**
 * 将内容宽度写入 localStorage。
 * @param value 宽度 CSS 值字符串。
 */
function saveContentWidth(value: string): void {
  try {
    localStorage.setItem(CONTENT_WIDTH_STORAGE_KEY, value);
  } catch {
    // localStorage 不可用时静默跳过。
  }
}

/**
 * 把内容宽度应用到文档根节点的 CSS 自定义属性。
 * @param ownerDocument 目标 document。
 * @param value 宽度 CSS 值字符串。
 */
function applyContentWidth(ownerDocument: Document, value: string): void {
  ownerDocument.documentElement.style.setProperty("--scribdown-content-width", value);
}

/** 键盘调整目录宽度时单次方向键的步进（px）。 */
const TOC_RESIZE_KEYBOARD_STEP_PX = 16;

/**
 * 把目录宽度夹到合法区间：不小于 {@link TOC_WIDTH_MIN_PX}，
 * 且不超过 {@link TOC_WIDTH_MAX_PX} 与「宿主宽度 * {@link TOC_WIDTH_MAX_HOST_RATIO}」中的较小者。
 * 宿主宽度为 0（尚未布局 / 测试环境）时只按绝对上下限夹取。
 * @param width 期望宽度（px）。
 * @param hostWidth 目录宿主容器的可见宽度（px）。
 * @returns 夹取后的宽度（px）。
 */
function clampTocWidth(width: number, hostWidth: number): number {
  /** 本次生效的宽度上限：绝对上限与宿主占比上限取小。 */
  const maxWidth =
    hostWidth > 0
      ? Math.min(TOC_WIDTH_MAX_PX, Math.round(hostWidth * TOC_WIDTH_MAX_HOST_RATIO))
      : TOC_WIDTH_MAX_PX;
  // 宿主极窄时占比上限可能低于最小宽度，先保证不小于最小宽度。
  return Math.round(
    Math.min(Math.max(width, TOC_WIDTH_MIN_PX), Math.max(maxWidth, TOC_WIDTH_MIN_PX))
  );
}

/**
 * 从 localStorage 读取已保存的目录宽度，缺失 / 非法时返回默认宽度。
 * @returns 目录宽度（px）。
 */
function loadTocWidth(): number {
  try {
    /** localStorage 中保存的原始宽度字符串。 */
    const raw = localStorage.getItem(TOC_WIDTH_STORAGE_KEY);
    if (!raw) {
      return TOC_WIDTH_DEFAULT_PX;
    }
    /** 解析后的数值宽度。 */
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : TOC_WIDTH_DEFAULT_PX;
  } catch {
    return TOC_WIDTH_DEFAULT_PX;
  }
}

/**
 * 将目录宽度写入 localStorage。
 * @param width 目录宽度（px）。
 */
function saveTocWidth(width: number): void {
  try {
    localStorage.setItem(TOC_WIDTH_STORAGE_KEY, String(width));
  } catch {
    // localStorage 不可用时静默跳过。
  }
}

/**
 * 把目录宽度写到 toc-host 的 CSS 自定义属性上，侧栏定宽与折叠位移共用该变量。
 * @param hostElement 目录宿主容器（.scribdown-toc-host）。
 * @param width 目录宽度（px）。
 */
function applyTocWidth(hostElement: HTMLElement, width: number): void {
  hostElement.style.setProperty(TOC_WIDTH_CSS_VAR, `${width}px`);
}

/**
 * 创建一个工具栏按钮。
 * @param ownerDocument 目标 document。
 * @param ariaLabel 可访问名称（同时用作 tooltip）。
 * @param svgContent 按钮内嵌 SVG 字符串。
 * @returns 按钮元素。
 */
function createPageToolbarBtn(
  ownerDocument: Document,
  ariaLabel: string,
  svgContent: string
): HTMLButtonElement {
  const btn = ownerDocument.createElement("button");
  btn.type = "button";
  btn.className = `${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME} ${CRAYON_DOT_BEFORE_CLASS_NAME}`;
  btn.setAttribute("aria-label", ariaLabel);
  btn.innerHTML = svgContent;
  return btn;
}

/**
 * 生成单个手绘 UI 图标占位 span（形状由 ui-icons.css 通过单色 SVG mask 注入，颜色继承 currentColor）。
 * @param variantClassName 图标语义修饰类名。
 * @returns 带无障碍隐藏标记的图标 span HTML 文本。
 */
function buildUiIconMarkup(variantClassName: string): string {
  return `<span class="${UI_ICON_CLASS_NAME} ${variantClassName}" aria-hidden="true"></span>`;
}

/**
 * 工具栏目录按钮「收起态」的手绘图标（三道手绘横线，点击展开侧栏）。
 */
const TOOLBAR_TOC_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.toc);

/**
 * 工具栏目录按钮「展开态」的手绘图标（三道手绘横线 + 左向收起折角箭头）。
 */
const TOOLBAR_TOC_OPEN_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.tocOpen);

/**
 * 工具栏「更多」按钮的手绘图标（三枚手绘墨点）。
 */
const TOOLBAR_MORE_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.more);

/**
 * 「回到顶部」菜单项的手绘图标。
 */
const TOOLBAR_BACK_TOP_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.backTop);

/** 「导出 PDF」菜单项的手绘文档下载图标。 */
const TOOLBAR_EXPORT_PDF_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.exportPdf);

/**
 * 「切换页面宽度」菜单项的手绘图标。
 */
const TOOLBAR_WIDTH_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.width);

/** 紧凑程度菜单项的手绘间距图标。 */
const TOOLBAR_DENSITY_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.density);

/** 「主题」菜单项的手绘明暗半圆图标。 */
const TOOLBAR_THEME_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.theme);

/**
 * 「语言」菜单项的手绘图标（手绘「文 / A」笔触）。
 */
const TOOLBAR_LANGUAGE_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.language);

/**
 * 「关于」菜单项的手绘信息图标。
 */
const TOOLBAR_ABOUT_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.about);

/** 目录侧栏右上角关闭按钮的手绘叉图标。 */
const TOOLBAR_CLOSE_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.close);

/** 「最小化菜单」菜单项的手绘收起图标。 */
const TOOLBAR_MINIMIZE_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.minimize);

/** 最小化后展开恢复按钮的手绘展开图标。 */
const TOOLBAR_RESTORE_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.restore);

/** 下拉选项选中态复用既有蜡笔勾图标。 */
const TOOLBAR_CHECK_ICON_SVG = buildUiIconMarkup(UI_ICON_VARIANT_CLASS_NAMES.check);

/**
 * 每个 container 上当前工具栏实例的清理函数。
 * 重复挂载前先调用，断开上一轮注册在 document / window 上的监听
 * （「更多」菜单的点外部收起、scrollspy 的 scroll/resize），避免监听堆积与对已卸载 DOM 的写入。
 */
const pageToolbarTeardowns = new WeakMap<Element, () => void>();

/**
 * 在指定容器内构造并挂载浮动工具栏：横向「目录」+「更多」两个入口。
 * 「更多」下拉菜单承载回到顶部、切换页面宽度等次要功能。
 * 重复调用时先清理 container 内的旧实例，保证每次 hydrate 只有一个工具栏。
 * 浏览器环境检查由对外的 {@link mountMarkdownToolbar} 完成。
 * @param ownerDocument 目标 document。
 * @param container 工具栏与目录抽屉的物理挂载点，同时作为目录采集作用域。
 * @param scrollToHeading 目录跳转到目标标题的滚动实现（由宿主注入）。
 * @param options 宿主语言设置与可用的工具栏操作。
 */
function mountPageToolbar(
  ownerDocument: Document,
  container: Element,
  scrollToHeading: (targetElement: HTMLElement) => void,
  options: MarkdownInteractionOptions
): void {
  /** 当前语言配置、主题配置与宿主提供的操作，语言切换后继续复用。 */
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

  /** 本轮实例的清理回调集合，挂载过程中注册的全局监听都在此登记，重挂载前统一断开。 */
  const teardownCallbacks: Array<() => void> = [];

  // 关键步骤：记录上一轮工具栏是否处于最小化态，保证实时预览或自动刷新重挂载时不意外弹回展开。
  /** 重挂载前工具栏是否已最小化。 */
  const previousToolbar = container.querySelector(`:scope > .${SCRIBDOWN_TOOLBAR_CLASS_NAME}`);
  /** 是否需要在新工具栏上延续最小化状态。 */
  const wasMinimized =
    previousToolbar?.classList.contains(SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME) ?? false;

  // 移除 container 作用域内的旧实例，避免重渲染后重复挂载。
  previousToolbar?.remove();
  container.querySelector(`:scope > .${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME}`)?.remove();
  container.querySelector(`:scope > .${SCRIBDOWN_TOC_RESIZER_CLASS_NAME}`)?.remove();

  // 关键步骤：把 container 已有内容包进 .scribdown-content-area > .scribdown-content-scroll，
  // 形成统一布局：container 是 flex 容器（TOC + 正文横向并列），content-area flex:1 占满剩余宽度，
  // 其内部的 content-scroll 以 absolute+inset:0 铺满并承载横向 / 纵向滚动（外层不滚动）。
  // 幂等：复用已存在的 wrapper / 滚动层，避免重复包装。
  container.classList.add(SCRIBDOWN_TOC_HOST_CLASS_NAME);

  /** 正文列容器（flex item，占满 TOC 之外的剩余宽度，作为滚动层的定位上下文）。 */
  let contentArea = container.querySelector(
    `:scope > .${SCRIBDOWN_CONTENT_AREA_CLASS_NAME}`
  ) as HTMLElement | null;
  if (!contentArea) {
    contentArea = ownerDocument.createElement("div");
    contentArea.className = SCRIBDOWN_CONTENT_AREA_CLASS_NAME;
    container.appendChild(contentArea);
  }

  /** 正文内部滚动层（absolute+inset:0 铺满 content-area，正文实际在此滚动）。 */
  let contentScroll = contentArea.querySelector(
    `:scope > .${SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME}`
  ) as HTMLElement | null;
  if (!contentScroll) {
    contentScroll = ownerDocument.createElement("div");
    // 关键步骤：正文滚动层与目录侧栏共用同一套细滚动条样式，显式 opt-in 引入。
    contentScroll.className = `${SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME} ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`;
    contentArea.appendChild(contentScroll);
  }

  // 关键步骤：把散落在 container / content-area 下的「裸正文内容」（剔除工具栏 / 侧栏 / 两层 wrapper 自身）
  // 全部归集进滚动层；首次挂载时正文原本直接挂在 container 下，需移入，幂等情况下已在层内不会重复搬动。
  const contentScrollElement = contentScroll;
  const contentAreaElement = contentArea;
  [...Array.from(container.children), ...Array.from(contentArea.children)].forEach((child) => {
    if (
      child === contentAreaElement ||
      child === contentScrollElement ||
      child.classList.contains(SCRIBDOWN_TOOLBAR_CLASS_NAME) ||
      child.classList.contains(SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME)
    ) {
      return;
    }
    contentScrollElement.appendChild(child);
  });

  const ownerWindow = ownerDocument.defaultView;

  /** 工具栏容器（横向布局，显式复用钢笔圆角边框，仅承载「目录」「更多」两个入口）。 */
  const toolbar = ownerDocument.createElement("div");
  toolbar.className = `${SCRIBDOWN_TOOLBAR_CLASS_NAME} ${FRAME_CLASS_NAME}`;

  // ── 目录抽屉（按钮回调需要引用，先建好）──
  /** 目录浮动面板。 */
  const tocPanel = ownerDocument.createElement("div");
  // 关键步骤：目录侧栏与正文滚动层共用同一套细滚动条样式，显式 opt-in 引入。
  tocPanel.className = `${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME} ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`;

  /** 目录与正文之间的拖拽调宽手柄（flex 流中的独立 item，随侧栏一起展开 / 收起）。 */
  const tocResizer = ownerDocument.createElement("div");
  tocResizer.className = SCRIBDOWN_TOC_RESIZER_CLASS_NAME;
  // 关键步骤：以 separator 语义暴露给辅助技术，并支持键盘左右方向键微调宽度。
  tocResizer.setAttribute("role", "separator");
  tocResizer.setAttribute("aria-orientation", "vertical");
  tocResizer.setAttribute("aria-label", t("toolbar.tocResize"));
  tocResizer.tabIndex = 0;

  const tocTitle = ownerDocument.createElement("div");
  tocTitle.className = SCRIBDOWN_TOOLBAR_TOC_PANEL_TITLE_CLASS_NAME;

  /** 抽屉顶部标题文本节点。 */
  const tocTitleText = ownerDocument.createElement("span");
  tocTitleText.textContent = t("toolbar.toc");
  tocTitle.appendChild(tocTitleText);

  /** 抽屉关闭按钮（右上角 ×，显式复用紧凑铅笔圆角边框与蜡笔点染原语）。 */
  const tocCloseBtn = ownerDocument.createElement("button");
  tocCloseBtn.type = "button";
  tocCloseBtn.className = `${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLOSE_CLASS_NAME} ${FRAME_PENCIL_COMPACT_CLASS_NAME} ${CRAYON_DOT_CLASS_NAME}`;
  tocCloseBtn.setAttribute("aria-label", t("toolbar.tocClose"));
  tocCloseBtn.innerHTML = TOOLBAR_CLOSE_ICON_SVG;
  // ── 目录按钮（工具栏第 1 个入口） ──
  // 关键步骤：按钮需在 setTocOpen 之前创建 —— 侧栏开合时要同步刷新按钮的图标 / 高亮 / 无障碍状态。
  /** 目录切换按钮，初始为收起态。 */
  const tocBtn = createPageToolbarBtn(ownerDocument, t("toolbar.toc"), TOOLBAR_TOC_ICON_SVG);
  tocBtn.setAttribute("aria-expanded", "false");

  /**
   * 切换目录侧栏的展开态：margin-left 由 CSS 配合 `.is-open` 在 flex 流中切换收起/展开。
   * @param open 是否打开侧栏。
   */
  const setTocOpen = (open: boolean): void => {
    tocPanel.classList.toggle("is-open", open);
    // 关键步骤：手柄只在展开态占位 / 可交互，收起时同步塌陷，避免正文左侧留下空条。
    tocResizer.classList.toggle("is-open", open);
    // 关键步骤：按钮同步呈现开合态 —— 图标换成带左向箭头的收起图标，
    // aria-expanded 驱动 CSS 高亮（与「更多」按钮共用同一条状态样式），
    // aria-label 同时是 tooltip 文案，展开后提示「关闭目录」。
    tocBtn.innerHTML = open ? TOOLBAR_TOC_OPEN_ICON_SVG : TOOLBAR_TOC_ICON_SVG;
    tocBtn.setAttribute("aria-expanded", String(open));
    tocBtn.setAttribute("aria-label", open ? t("toolbar.tocClose") : t("toolbar.toc"));
  };

  tocCloseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setTocOpen(false);
  });
  tocTitle.appendChild(tocCloseBtn);

  tocPanel.appendChild(tocTitle);

  // 关键步骤：与 inline [TOC] 共用层级数据 + DOM 结构，确保两处目录的层级渲染逻辑一致。
  const tocHeadings = collectTocHeadingsFromDom(container);
  if (tocHeadings.length === 0) {
    const emptyElement = ownerDocument.createElement("p");
    emptyElement.className = SCRIBDOWN_TOOLBAR_TOC_PANEL_EMPTY_CLASS_NAME;
    emptyElement.textContent = t("toolbar.tocEmpty");
    tocPanel.appendChild(emptyElement);
  } else {
    const tocTree = createTocTree(tocHeadings);
    // 关键步骤：与 inline [TOC] 共用同一个 createTocNavElement —— 叶子/分支同元素、同跳转。
    // 标题为原生 <a href="#id">；折叠按钮与标题跳转随后由 hydrateToc 绑定，滚动用注入实现。
    const tocNavElement = createTocNavElement(ownerDocument, tocTree);
    tocPanel.appendChild(tocNavElement);
    hydrateToc(tocNavElement, scrollToHeading);
  }

  // ── 目录宽度拖拽 ──
  // 关键步骤：宽度写在 toc-host 的 CSS 变量上（侧栏定宽与折叠位移共用同一个变量），
  // 用户拖拽结果持久化到 localStorage；窗口尺寸变化时按「宿主宽度占比上限」重新夹取，
  // 但用户意图宽度（preferredTocWidth）保持不变，窗口变宽后可自动恢复。
  /** 目录宿主容器（即 container，已挂上 .scribdown-toc-host）。 */
  const tocHostElement = container as HTMLElement;

  /** 用户意图宽度（px），未经宿主占比上限夹取，作为窗口缩放后的恢复基准。 */
  let preferredTocWidth = clampTocWidth(loadTocWidth(), 0);

  /**
   * 按当前宿主宽度夹取并应用目录宽度，同时同步无障碍取值。
   * @returns 实际生效的宽度（px）。
   */
  const syncTocWidth = (): number => {
    /** 本次实际生效的宽度（px）。 */
    const appliedWidth = clampTocWidth(preferredTocWidth, tocHostElement.clientWidth);
    applyTocWidth(tocHostElement, appliedWidth);
    tocResizer.setAttribute("aria-valuenow", String(appliedWidth));
    return appliedWidth;
  };

  /**
   * 更新用户意图宽度并立即生效。
   * @param nextWidth 期望宽度（px）。
   * @param persist 是否写入 localStorage（拖拽过程中传 false，结束时统一持久化）。
   * @returns 实际生效的宽度（px）。
   */
  const setTocWidth = (nextWidth: number, persist: boolean): number => {
    preferredTocWidth = clampTocWidth(nextWidth, tocHostElement.clientWidth);
    if (persist) {
      saveTocWidth(preferredTocWidth);
    }
    return syncTocWidth();
  };

  tocResizer.setAttribute("aria-valuemin", String(TOC_WIDTH_MIN_PX));
  tocResizer.setAttribute("aria-valuemax", String(TOC_WIDTH_MAX_PX));
  syncTocWidth();

  /** 当前拖拽的 pointerId；-1 表示未处于拖拽中。 */
  let tocDragPointerId = -1;
  /** 拖拽起始点的视口横坐标（px）。 */
  let tocDragStartX = 0;
  /** 拖拽起始时的目录实际宽度（px）。 */
  let tocDragStartWidth = 0;

  /** 结束拖拽：清除拖拽态并持久化最终宽度。 */
  const endTocDrag = (): void => {
    if (tocDragPointerId === -1) {
      return;
    }
    tocDragPointerId = -1;
    tocResizer.classList.remove("is-dragging");
    tocHostElement.classList.remove(SCRIBDOWN_TOC_RESIZING_CLASS_NAME);
    saveTocWidth(preferredTocWidth);
  };

  tocResizer.addEventListener("pointerdown", (event) => {
    // 仅响应主键（鼠标左键 / 触摸 / 笔）拖拽。
    if (event.button !== 0) {
      return;
    }
    tocDragPointerId = event.pointerId;
    tocDragStartX = event.clientX;
    tocDragStartWidth = syncTocWidth();
    tocResizer.classList.add("is-dragging");
    // 关键步骤：拖拽期间给宿主加类屏蔽正文文本选中，避免拖动时误选内容。
    tocHostElement.classList.add(SCRIBDOWN_TOC_RESIZING_CLASS_NAME);
    // 关键步骤：捕获指针，后续 move / up 即便移出手柄也仍派发到本元素，无需挂 document 监听。
    tocResizer.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  tocResizer.addEventListener("pointermove", (event) => {
    if (event.pointerId !== tocDragPointerId) {
      return;
    }
    event.preventDefault();
    // 目录在左侧，指针右移即变宽，直接按位移增量计算。
    setTocWidth(tocDragStartWidth + (event.clientX - tocDragStartX), false);
  });

  tocResizer.addEventListener("pointerup", endTocDrag);
  tocResizer.addEventListener("pointercancel", endTocDrag);
  tocResizer.addEventListener("lostpointercapture", endTocDrag);

  // 双击手柄恢复默认宽度。
  tocResizer.addEventListener("dblclick", () => {
    setTocWidth(TOC_WIDTH_DEFAULT_PX, true);
  });

  tocResizer.addEventListener("keydown", (event) => {
    // 关键步骤：可聚焦的 separator 需自行处理方向键调节；Home 恢复默认宽度。
    if (event.key === "ArrowLeft") {
      setTocWidth(preferredTocWidth - TOC_RESIZE_KEYBOARD_STEP_PX, true);
    } else if (event.key === "ArrowRight") {
      setTocWidth(preferredTocWidth + TOC_RESIZE_KEYBOARD_STEP_PX, true);
    } else if (event.key === "Home") {
      setTocWidth(TOC_WIDTH_DEFAULT_PX, true);
    } else {
      return;
    }
    event.preventDefault();
  });

  /** 窗口尺寸变化时按新的宿主宽度重新夹取（用户意图宽度保持不变）。 */
  const handleTocHostResize = (): void => {
    syncTocWidth();
  };
  ownerWindow?.addEventListener("resize", handleTocHostResize, { passive: true });
  teardownCallbacks.push(() => {
    ownerWindow?.removeEventListener("resize", handleTocHostResize);
  });

  // ── 更多按钮（工具栏第 2 个入口） ──
  /** 「更多」按钮，点击展开下拉菜单。 */
  const moreBtn = createPageToolbarBtn(ownerDocument, t("toolbar.more"), TOOLBAR_MORE_ICON_SVG);
  moreBtn.classList.add(`${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}--more`);
  moreBtn.setAttribute("aria-haspopup", "menu");
  moreBtn.setAttribute("aria-expanded", "false");

  // ── 更多下拉菜单 ──
  /** 「更多」下拉菜单容器（显式复用钢笔圆角边框）。 */
  const menu = ownerDocument.createElement("div");
  menu.className = `${SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME} ${FRAME_CLASS_NAME}`;
  menu.setAttribute("role", "menu");

  // 菜单项：切换页面宽度（下拉选择）
  // 关键步骤：宽度初始 index 取自 localStorage，兜底到默认宽度档位。
  let widthIndex = TOOLBAR_WIDTH_PRESETS.findIndex((p) => p.value === loadContentWidth());
  if (widthIndex === -1) {
    widthIndex = TOOLBAR_WIDTH_PRESETS.findIndex((p) => p.value === TOOLBAR_DEFAULT_WIDTH);
  }

  /** 宽度切换分组容器（包裹触发行与侧向弹出的手绘浮层，与语言子菜单对齐）。 */
  const widthGroup = ownerDocument.createElement("div");
  widthGroup.className = [
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME
  ].join(" ");

  /** 宽度下拉触发行：左侧 icon + 文字、右侧当前档位值 + chevron。 */
  const widthTrigger = ownerDocument.createElement("button");
  widthTrigger.type = "button";
  widthTrigger.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME}--select ${CRAYON_STROKE_CLASS_NAME}`;
  widthTrigger.setAttribute("role", "menuitem");
  widthTrigger.setAttribute("aria-haspopup", "listbox");
  widthTrigger.setAttribute("aria-expanded", "false");

  /** 触发行内当前档位值展示节点，切换档位时同步更新文本。 */
  const widthValueElement = ownerDocument.createElement("span");
  widthValueElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;
  widthValueElement.textContent = TOOLBAR_WIDTH_PRESETS[widthIndex].label;

  widthTrigger.innerHTML = `${TOOLBAR_WIDTH_ICON_SVG}<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME}">${t("toolbar.pageWidth")}</span>`;
  widthTrigger.appendChild(widthValueElement);
  widthTrigger.insertAdjacentHTML(
    "beforeend",
    `<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME}" aria-hidden="true"></span>`
  );

  widthGroup.appendChild(widthTrigger);

  /** 宽度档位列表（垂直 listbox，默认折叠，is-open 时展开）。 */
  const widthChoices = ownerDocument.createElement("div");
  widthChoices.classList.add(
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
    SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME
  );
  widthChoices.setAttribute("role", "listbox");

  /** 已渲染的宽度子项 DOM 列表，用于切换 aria-selected。 */
  const widthSubItems: HTMLButtonElement[] = [];
  TOOLBAR_WIDTH_PRESETS.forEach((preset, idx) => {
    /** 单个宽度档位选项按钮。 */
    const subItem = ownerDocument.createElement("button");
    subItem.type = "button";
    subItem.className = `${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
    subItem.setAttribute("role", "option");
    subItem.setAttribute("aria-selected", String(idx === widthIndex));
    // 关键步骤：左侧勾选位预留固定宽度的占位，未选中时不可见，避免标签左右抖动。
    subItem.innerHTML =
      `<span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME}" aria-hidden="true">` +
      TOOLBAR_CHECK_ICON_SVG +
      `</span><span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME}">${preset.label}</span>`;
    subItem.addEventListener("click", () => {
      widthIndex = idx;
      applyContentWidth(ownerDocument, preset.value);
      saveContentWidth(preset.value);
      widthValueElement.textContent = preset.label;
      widthSubItems.forEach((item, i) => {
        item.setAttribute("aria-selected", String(i === idx));
      });
      // 选完后收起下拉，更多菜单整体保持开启便于继续操作其他项。
      closeWidthSelect();
    });
    widthChoices.appendChild(subItem);
    widthSubItems.push(subItem);
  });
  /** 页面宽度手绘浮层外壳：与语言子菜单共用非滚动九宫格钢笔外框与内收底色。 */
  const widthPopover = ownerDocument.createElement("div");
  widthPopover.classList.add(SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME, FRAME_CLASS_NAME);
  widthPopover.appendChild(widthChoices);
  widthGroup.appendChild(widthPopover);

  /** 关闭宽度下拉并同步 aria 状态。 */
  const closeWidthSelect = (): void => {
    widthGroup.classList.remove("is-open");
    widthTrigger.setAttribute("aria-expanded", "false");
  };

  /** 页面宽度与紧凑程度共用的排版分组。 */
  const layoutGroup = ownerDocument.createElement("div");
  layoutGroup.className = SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME;
  layoutGroup.setAttribute("role", "group");
  layoutGroup.setAttribute("aria-label", t("toolbar.layout"));
  /** 可见分组标题，明确两种阅读调整属于同一区域。 */
  const layoutTitle = ownerDocument.createElement("div");
  layoutTitle.className = SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME;
  layoutTitle.textContent = t("toolbar.layout");
  layoutGroup.append(layoutTitle, widthGroup);

  /** 包含文字与原生滑块的隐式 label，点击标题也能聚焦滑块。 */
  const densityGroup = ownerDocument.createElement("label");
  densityGroup.className = SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME;
  /** 滑块标题行，沿用页面宽度的图标与文字对齐。 */
  const densityHeader = ownerDocument.createElement("span");
  densityHeader.className = SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME;
  densityHeader.innerHTML = `${TOOLBAR_DENSITY_ICON_SVG}<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME}">${t("toolbar.density")}</span>`;
  /** 当前数值，拖动过程中同步更新。 */
  const densityValue = ownerDocument.createElement("span");
  densityValue.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;
  densityHeader.appendChild(densityValue);
  /** 原生滑块同时支持指针拖动、方向键和 Home/End。 */
  const densitySlider = ownerDocument.createElement("input");
  densitySlider.type = "range";
  densitySlider.min = String(CONTENT_DENSITY_MIN);
  densitySlider.max = String(CONTENT_DENSITY_MAX);
  densitySlider.step = String(CONTENT_DENSITY_STEP);
  densitySlider.value = String(loadContentDensity(ownerDocument));
  densitySlider.setAttribute("aria-label", t("toolbar.density"));
  /** 同步数值与正文排版，无需重新渲染 Markdown。 */
  const updateDensity = (): void => {
    /** 浏览器已按范围和步进校验的滑块值。 */
    const density = densitySlider.valueAsNumber;
    /** 当前数值是否落在默认标准档（100%），用于驱动滑块圆点换色。 */
    const isStandard = density === DEFAULT_CONTENT_DENSITY;
    /** 仅展示百分比数值，标准态通过圆点颜色直观标识。 */
    const text = `${density}%`;
    densityValue.textContent = text;
    densitySlider.setAttribute("aria-valuetext", text);
    densitySlider.setAttribute(CONTENT_DENSITY_STANDARD_DATA_ATTRIBUTE, String(isStandard));
    applyContentDensity(ownerDocument, density);
  };
  updateDensity();
  densitySlider.addEventListener("input", () => {
    // 关键步骤：拖动和键盘调整均实时预览，菜单保持打开。
    updateDensity();
  });
  densitySlider.addEventListener("change", () => {
    // 关键步骤：结束一次调整后保存，避免拖动期间持续写入存储。
    saveContentDensity(ownerDocument, densitySlider.valueAsNumber);
  });
  /** 手绘轨道独立于原生 input，显式复用横向羽化蜡笔色带原语，避免轨道 mask 裁切拖动手柄。 */
  const densitySliderFrame = ownerDocument.createElement("span");
  densitySliderFrame.className = `${SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME} ${CRAYON_BAND_CLASS_NAME}`;
  densitySliderFrame.appendChild(densitySlider);
  densityGroup.append(densityHeader, densitySliderFrame);
  layoutGroup.appendChild(densityGroup);

  // 菜单项：主题切换（侧向手绘浮层下拉选择：跟随系统 / 浅色 / 深色）。
  /** 本地存储中显式记录的主题偏好（未设置过时为 undefined，避免覆盖宿主预设主题）。 */
  const storedThemePreference = readStoredThemePreference(ownerDocument);
  /** 当前生效的主题偏好。 */
  let activeThemePreference: ThemePreference =
    themePreference ?? storedThemePreference ?? ThemePreference.System;
  // 关键步骤：仅在宿主显式传入偏好或本地存储存在记录时主动写入主题类名，避免抹掉宿主默认主题。
  if (themePreference !== undefined || storedThemePreference !== undefined) {
    applyThemePreference(ownerDocument, activeThemePreference);
  }

  /**
   * 获取指定主题偏好对应的当前语言显示文案。
   * @param preference 主题偏好枚举值。
   * @returns 用于触发行与选项列表的可见文案。
   */
  const getThemeOptionLabel = (preference: ThemePreference): string => {
    /** 命中目标偏好的配置项，兜底为首项（跟随系统）。 */
    const matched =
      THEME_PREFERENCE_OPTIONS.find((option) => option.preference === preference) ??
      THEME_PREFERENCE_OPTIONS[0];
    return t(matched.labelKey);
  };

  /** 主题切换分组容器（包裹触发行与侧向弹出的手绘浮层）。 */
  const themeGroup = ownerDocument.createElement("div");
  themeGroup.className = [
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME
  ].join(" ");

  /** 主题下拉触发行，右侧展示当前主题文案与箭头。 */
  const themeTrigger = ownerDocument.createElement("button");
  themeTrigger.type = "button";
  themeTrigger.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME}--select ${CRAYON_STROKE_CLASS_NAME}`;
  themeTrigger.setAttribute("role", "menuitem");
  themeTrigger.setAttribute("aria-haspopup", "listbox");
  themeTrigger.setAttribute("aria-expanded", "false");

  /** 主题触发行内当前值展示节点。 */
  const themeValueElement = ownerDocument.createElement("span");
  themeValueElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;
  themeValueElement.textContent = getThemeOptionLabel(activeThemePreference);

  themeTrigger.innerHTML = `${TOOLBAR_THEME_ICON_SVG}<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME}">${t("toolbar.theme")}</span>`;
  themeTrigger.appendChild(themeValueElement);
  themeTrigger.insertAdjacentHTML(
    "beforeend",
    `<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME}" aria-hidden="true"></span>`
  );
  themeGroup.appendChild(themeTrigger);

  /** 主题选项列表（垂直 listbox，默认折叠）。 */
  const themeChoices = ownerDocument.createElement("div");
  themeChoices.classList.add(
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
    SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME
  );
  themeChoices.setAttribute("role", "listbox");

  /** 关闭主题下拉并同步 aria 状态。 */
  const closeThemeSelect = (): void => {
    themeGroup.classList.remove("is-open");
    themeTrigger.setAttribute("aria-expanded", "false");
  };

  /** 已渲染的主题子项 DOM 列表，切换选项时同步更新 aria-selected。 */
  const themeSubItems: HTMLButtonElement[] = [];
  THEME_PREFERENCE_OPTIONS.forEach((option, optionIndex) => {
    /** 单个主题选项按钮。 */
    const subItem = ownerDocument.createElement("button");
    subItem.type = "button";
    subItem.className = `${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
    subItem.setAttribute("role", "option");
    subItem.setAttribute("aria-selected", String(option.preference === activeThemePreference));
    subItem.innerHTML =
      `<span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME}" aria-hidden="true">` +
      TOOLBAR_CHECK_ICON_SVG +
      `</span><span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME}">${t(option.labelKey)}</span>`;
    subItem.addEventListener("click", () => {
      activeThemePreference = option.preference;
      applyThemePreference(ownerDocument, option.preference);
      if (onThemeChange) {
        onThemeChange(option.preference);
      } else {
        saveThemePreference(ownerDocument, option.preference);
      }
      // 关键步骤：主题切换后同步按新 CSS token 重绘页面内已渲染的 Mermaid 图表。
      rerenderMermaidBlocksForTheme(container);
      themeValueElement.textContent = getThemeOptionLabel(option.preference);
      themeSubItems.forEach((item, index) => {
        item.setAttribute("aria-selected", String(index === optionIndex));
      });
      closeThemeSelect();
    });
    themeChoices.appendChild(subItem);
    themeSubItems.push(subItem);
  });

  /** 主题子菜单手绘浮层外壳：与页面宽度/语言子菜单共用九宫格钢笔外框与内收底色。 */
  const themePopover = ownerDocument.createElement("div");
  themePopover.classList.add(SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME, FRAME_CLASS_NAME);
  themePopover.appendChild(themeChoices);
  themeGroup.appendChild(themePopover);

  /** 系统深色偏好媒体查询对象，跟随系统模式下随 OS 切换重绘 Mermaid。 */
  const systemDarkMediaQuery = ownerWindow?.matchMedia?.("(prefers-color-scheme: dark)");
  if (systemDarkMediaQuery && typeof systemDarkMediaQuery.addEventListener === "function") {
    /** 系统明暗变化回调：仅在跟随系统时刷新 Mermaid 图表配色。 */
    const handleSystemThemeChange = (): void => {
      if (activeThemePreference === ThemePreference.System) {
        rerenderMermaidBlocksForTheme(container);
      }
    };
    systemDarkMediaQuery.addEventListener("change", handleSystemThemeChange);
    teardownCallbacks.push(() => {
      systemDarkMediaQuery.removeEventListener("change", handleSystemThemeChange);
    });
  }

  // 菜单项：语言切换（侧向手绘浮层下拉选择）。
  /** 语言下拉分组容器（包裹触发行与侧向弹出的手绘浮层）。 */
  const languageGroup = ownerDocument.createElement("div");
  languageGroup.className = [
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_LANGUAGE_CLASS_NAME
  ].join(" ");

  /** 语言下拉触发行，右侧展示当前生效语言。 */
  const languageTrigger = ownerDocument.createElement("button");
  languageTrigger.type = "button";
  languageTrigger.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME}--select ${CRAYON_STROKE_CLASS_NAME}`;
  languageTrigger.setAttribute("role", "menuitem");
  languageTrigger.setAttribute("aria-haspopup", "listbox");
  languageTrigger.setAttribute("aria-expanded", "false");

  /** 当前语言在可见菜单中的显示文本。 */
  const currentLocaleOption =
    LOCALE_PREFERENCE_OPTIONS.find((option) => option.preference === localePreference) ??
    LOCALE_PREFERENCE_OPTIONS.find((option) => option.locale === getActiveLocale());

  /** 语言触发行内当前值展示节点。 */
  const languageValueElement = ownerDocument.createElement("span");
  languageValueElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;
  languageValueElement.textContent = getLocaleOptionLabel(currentLocaleOption);

  languageTrigger.innerHTML = `${TOOLBAR_LANGUAGE_ICON_SVG}<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME}">${t("toolbar.language")}</span>`;
  languageTrigger.appendChild(languageValueElement);
  languageTrigger.insertAdjacentHTML(
    "beforeend",
    `<span class="${SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME}" aria-hidden="true"></span>`
  );
  languageGroup.appendChild(languageTrigger);

  /** 语言选项列表（vertical listbox，默认折叠）。 */
  const languageChoices = ownerDocument.createElement("div");
  languageChoices.classList.add(
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
    SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME
  );
  languageChoices.setAttribute("role", "listbox");

  LOCALE_PREFERENCE_OPTIONS.forEach((option) => {
    /** 单个语言选项按钮。 */
    const subItem = ownerDocument.createElement("button");
    subItem.type = "button";
    subItem.className = `${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
    subItem.setAttribute("role", "option");
    subItem.setAttribute("aria-selected", String(option.preference === localePreference));
    subItem.innerHTML =
      `<span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME}" aria-hidden="true">` +
      TOOLBAR_CHECK_ICON_SVG +
      `</span><span class="${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME}">${getLocaleOptionLabel(option)}</span>`;
    subItem.addEventListener("click", () => {
      if (option.preference === localePreference) {
        closeLanguageSelect();
        return;
      }

      // 关键步骤：先按统一优先级立即切换运行时文案，再通知宿主异步持久化全局偏好。
      setActiveLocaleFromPreference(option.preference, hostLocale);
      onLocaleChange?.(option.preference);
      mountPageToolbar(ownerDocument, container, scrollToHeading, {
        ...options,
        localePreference: option.preference,
        themePreference: activeThemePreference
      });
    });
    languageChoices.appendChild(subItem);
  });
  /** 语言子菜单手绘浮层外壳：承载非滚动九宫格钢笔外框与内收底色，避免随选项滚动。 */
  const languagePopover = ownerDocument.createElement("div");
  languagePopover.classList.add(SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME, FRAME_CLASS_NAME);
  languagePopover.appendChild(languageChoices);
  languageGroup.appendChild(languagePopover);

  /** 关闭语言下拉并同步 aria 状态。 */
  const closeLanguageSelect = (): void => {
    languageGroup.classList.remove("is-open");
    languageTrigger.setAttribute("aria-expanded", "false");
  };

  // 关键步骤：页面宽度、主题与语言子菜单共用左侧手绘浮层槽位，打开其一时自动收起其余浮层，避免重叠。
  widthTrigger.addEventListener("click", () => {
    /** 切换后页面宽度浮层是否处于展开态。 */
    const opened = widthGroup.classList.toggle("is-open");
    widthTrigger.setAttribute("aria-expanded", String(opened));
    if (opened) {
      closeThemeSelect();
      closeLanguageSelect();
    }
  });

  themeTrigger.addEventListener("click", () => {
    /** 切换后主题浮层是否处于展开态。 */
    const opened = themeGroup.classList.toggle("is-open");
    themeTrigger.setAttribute("aria-expanded", String(opened));
    if (opened) {
      closeWidthSelect();
      closeLanguageSelect();
    }
  });

  languageTrigger.addEventListener("click", () => {
    /** 切换后语言浮层是否处于展开态。 */
    const opened = languageGroup.classList.toggle("is-open");
    languageTrigger.setAttribute("aria-expanded", String(opened));
    if (opened) {
      closeWidthSelect();
      closeThemeSelect();
    }
  });

  /** 关闭「更多」菜单并同步 aria 状态，同时重置嵌套的宽度、主题与语言下拉。 */
  const closeMoreMenu = (): void => {
    menu.classList.remove("is-open");
    moreBtn.setAttribute("aria-expanded", "false");
    closeWidthSelect();
    closeThemeSelect();
    closeLanguageSelect();
  };

  /** 工具栏最小化后留在右上角的紧凑展开按钮，点击恢复完整工具栏。 */
  const restoreBtn = createPageToolbarBtn(
    ownerDocument,
    t("toolbar.restore"),
    TOOLBAR_RESTORE_ICON_SVG
  );
  restoreBtn.classList.add(SCRIBDOWN_TOOLBAR_RESTORE_BTN_CLASS_NAME);

  /**
   * 切换右上角浮动工具栏的最小化状态；最小化前先关闭「更多」下拉与嵌套浮层。
   * @param minimized 是否收起为最小化态。
   */
  const setToolbarMinimized = (minimized: boolean): void => {
    if (minimized) {
      closeMoreMenu();
    }
    toolbar.classList.toggle(SCRIBDOWN_TOOLBAR_MINIMIZED_CLASS_NAME, minimized);
  };

  restoreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setToolbarMinimized(false);
    // 关键步骤：展开后将焦点交还「更多」按钮，保证键盘操作连贯。
    moreBtn.focus({ preventScroll: true });
  });

  // 菜单项：回到顶部（声明顺序晚于 closeMoreMenu，便于在点击回调里关闭整个菜单）。
  /** 「回到顶部」菜单项。 */
  const backTopItem = ownerDocument.createElement("button");
  backTopItem.type = "button";
  backTopItem.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  backTopItem.setAttribute("role", "menuitem");
  backTopItem.innerHTML = `${TOOLBAR_BACK_TOP_ICON_SVG}<span>${t("toolbar.backTop")}</span>`;
  backTopItem.addEventListener("click", () => {
    // 关键步骤：正文滚动容器是 .scribdown-content-scroll，优先滚动它回到顶部；
    // 同时兜底滚动 window，兼容仍以整页滚动的宿主（无害的空操作）。
    contentScroll?.scrollTo({ top: 0, behavior: "smooth" });
    ownerWindow?.scrollTo({ top: 0, behavior: "smooth" });
    closeMoreMenu();
  });

  // 菜单项：最小化菜单（将右上角工具栏收起为紧凑的角落展开入口）。
  /** 「最小化菜单」菜单项。 */
  const minimizeItem = ownerDocument.createElement("button");
  minimizeItem.type = "button";
  minimizeItem.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  minimizeItem.setAttribute("role", "menuitem");
  minimizeItem.innerHTML = `${TOOLBAR_MINIMIZE_ICON_SVG}<span>${t("toolbar.minimize")}</span>`;
  minimizeItem.addEventListener("click", () => {
    setToolbarMinimized(true);
    // 关键步骤：最小化后将焦点移至角落展开按钮，避免焦点落空。
    restoreBtn.focus({ preventScroll: true });
  });

  // 菜单项：关于（点击在新标签页打开项目 GitHub Pages 主页）。
  // 关键步骤：用原生 <a> 而非 button + window.open —— VS Code Webview 沙箱禁用 window.open，
  // 但 <a> 点击会被 Webview 侧的链接拦截器捕获并转交扩展进程 openExternal；
  // 浏览器宿主则直接走原生新标签页行为，两端共用同一实现。
  /** 「关于」菜单项。 */
  const aboutItem = ownerDocument.createElement("a");
  aboutItem.href = PROJECT_HOMEPAGE_URL;
  aboutItem.target = "_blank";
  // noopener/noreferrer 阻断被打开页对本页的引用。
  aboutItem.rel = "noopener noreferrer";
  aboutItem.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  aboutItem.setAttribute("role", "menuitem");
  aboutItem.innerHTML = `${TOOLBAR_ABOUT_ICON_SVG}<span>${t("toolbar.about")}</span>`;
  aboutItem.addEventListener("click", () => {
    closeMoreMenu();
  });

  // 文档与工具栏操作放在排版与偏好设置之前：最小化菜单位于导出 PDF 之前。
  menu.appendChild(backTopItem);
  menu.appendChild(minimizeItem);
  if (onExportPdf) {
    /** 常驻于菜单外的状态区，使菜单关闭后等待反馈仍可见，也可由读屏工具播报。 */
    const exportStatus = ownerDocument.createElement("span");
    exportStatus.setAttribute("role", "status");
    exportStatus.className = SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME;
    toolbar.appendChild(exportStatus);
    /** 使用原生按钮，使键盘与指针均可启动宿主导出流程。 */
    const exportPdfItem = ownerDocument.createElement("button");
    exportPdfItem.type = "button";
    exportPdfItem.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
    exportPdfItem.setAttribute("role", "menuitem");
    exportPdfItem.innerHTML = `${TOOLBAR_EXPORT_PDF_ICON_SVG}<span>${t("toolbar.exportPdf")}</span>`;
    exportPdfItem.addEventListener("click", async () => {
      closeMoreMenu();
      moreBtn.focus({ preventScroll: true });
      // 导出期间保留焦点在「更多」按钮，状态区在打印样式下随整个工具栏隐藏。
      exportPdfItem.disabled = true;
      moreBtn.setAttribute("aria-disabled", "true");
      exportStatus.textContent = t("toolbar.exportPdfPreparing");
      try {
        await onExportPdf(densitySlider.valueAsNumber);
      } finally {
        exportStatus.textContent = "";
        moreBtn.removeAttribute("aria-disabled");
        exportPdfItem.disabled = false;
      }
    });
    menu.appendChild(exportPdfItem);
  }
  menu.appendChild(layoutGroup);
  menu.appendChild(themeGroup);
  menu.appendChild(languageGroup);
  menu.appendChild(aboutItem);

  tocBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    /** 切换前 tocPanel 是否打开。 */
    const wasOpen = tocPanel.classList.contains("is-open");
    setTocOpen(!wasOpen);
    // 打开目录侧栏时同时收起更多菜单，避免视觉重叠。
    if (!wasOpen) {
      closeMoreMenu();
    }
  });

  moreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (moreBtn.getAttribute("aria-disabled") === "true") return;
    const opened = menu.classList.toggle("is-open");
    moreBtn.setAttribute("aria-expanded", String(opened));
  });

  // 点击「更多」菜单外部时收起菜单；目录侧栏不参与外部点击关闭，
  // 仅由目录按钮再次点击或侧栏顶部 × 主动关闭，避免阅读时误触收起。
  /** document 级点外部收起监听，随实例清理移除，避免重挂载后监听堆积。 */
  const handleDocumentClick = (e: MouseEvent): void => {
    const target = e.target as Node;
    if (!menu.contains(target) && target !== moreBtn) {
      closeMoreMenu();
    }
  };
  ownerDocument.addEventListener("click", handleDocumentClick);
  teardownCallbacks.push(() => {
    ownerDocument.removeEventListener("click", handleDocumentClick);
  });

  // ── 当前章节指示器（工具栏最左侧）──
  // 关键步骤：收集正文标题做 scrollspy，随滚动展示「当前可视区」所属标题；
  // 窄条最宽 30px、超出省略号，hover 时由 ::after 读取 aria-label 显示全文。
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

  if (headingElements.length > 0) {
    /** 判定线：标题 top 越过工具栏下沿（距视口顶 48px）即视为已进入当前章节。 */
    const ACTIVE_HEADING_OFFSET = 48;

    /** 指示器容器（position:relative 承载 hover tip），点击跳转到当前章节标题。 */
    const currentHeading = ownerDocument.createElement("div");
    currentHeading.className = SCRIBDOWN_TOOLBAR_CURRENT_CLASS_NAME;
    // 关键步骤：作为可点击元素暴露给辅助技术，并支持键盘聚焦 / 触发。
    currentHeading.setAttribute("role", "button");
    currentHeading.tabIndex = 0;

    /** 指示器可见文本节点（max-width 30px，超出省略号）。 */
    const currentHeadingText = ownerDocument.createElement("span");
    currentHeadingText.className = SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME;
    currentHeading.appendChild(currentHeadingText);

    /** 上一次写入的标题文本，相同则跳过 DOM 写入。 */
    let lastHeadingText = "";
    /** 当前命中的标题元素，供点击跳转使用。 */
    let activeHeadingElement: HTMLHeadingElement = headingElements[0];

    // ── 目录侧栏「当前章节」高亮（复用同一份 scrollspy 结果）──
    // 关键步骤：建立「正文标题元素 → 目录链接」映射，使 scrollspy 命中标题后可反查并高亮对应目录项。
    // 链接目标 id 解析与 hydrateToc 一致：优先原文匹配，失败再解码兜底（兼容被编码的中文 id）。
    /** 正文标题元素 → 目录侧栏对应跳转链接的映射。 */
    const tocLinkByHeading = new Map<HTMLHeadingElement, HTMLAnchorElement>();
    tocPanel
      .querySelectorAll<HTMLAnchorElement>(`a.${TOC_LINK_CLASS_NAME}`)
      .forEach((linkElement) => {
        /** 链接目标标题 id（去掉前导 #）。 */
        const rawTargetId = (linkElement.getAttribute("href") ?? "").slice(1);
        if (!rawTargetId) {
          return;
        }
        /** 链接指向的标题元素，按原文匹配失败时解码兜底。 */
        let targetHeading = ownerDocument.getElementById(rawTargetId);
        if (!targetHeading) {
          try {
            targetHeading = ownerDocument.getElementById(decodeURIComponent(rawTargetId));
          } catch {
            targetHeading = null;
          }
        }
        if (targetHeading instanceof HTMLHeadingElement) {
          tocLinkByHeading.set(targetHeading, linkElement);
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
     * 计算当前可视区所属标题并刷新指示器文本 + tip。
     * 取文档顺序中最后一个 top ≤ 判定线的标题；都未越线时回退到首个标题。
     */
    const updateCurrentHeading = (): void => {
      /** 命中的当前标题元素，默认首个标题。 */
      let activeElement: HTMLHeadingElement = headingElements[0];
      for (const headingElement of headingElements) {
        if (headingElement.getBoundingClientRect().top <= ACTIVE_HEADING_OFFSET) {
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
      currentHeadingText.textContent = headingText;
      // 关键步骤：全文写入 aria-label，hover 时由 ::after 读取展示完整标题。
      currentHeading.setAttribute("aria-label", headingText);
    };

    /** 点击 / 回车：平滑滚动到当前章节标题，与「回到顶部」一致采用 smooth 行为。 */
    const jumpToActiveHeading = (): void => {
      activeHeadingElement.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    currentHeading.addEventListener("click", jumpToActiveHeading);
    currentHeading.addEventListener("keydown", (event) => {
      // 关键步骤：role=button 需自行处理 Enter / Space 触发。
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        jumpToActiveHeading();
      }
    });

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

    // 关键步骤：正文已改为在 .scribdown-content-area 内部滚动（整页 window 不再滚动），
    // scroll 事件不冒泡，故用「捕获阶段」在 window 上监听，可同时捕获到内部滚动容器派发的 scroll。
    ownerWindow?.addEventListener("scroll", onScrollOrResize, {
      passive: true,
      capture: true
    });
    ownerWindow?.addEventListener("resize", onScrollOrResize, { passive: true });
    // 首次同步一次当前章节。
    updateCurrentHeading();

    // 关键步骤：登记清理回调，下次重挂载工具栏前断开窗口监听（capture 标志需与注册时一致）。
    teardownCallbacks.push(() => {
      if (scrollRafId) {
        ownerWindow?.cancelAnimationFrame(scrollRafId);
      }
      ownerWindow?.removeEventListener("scroll", onScrollOrResize, { capture: true });
      ownerWindow?.removeEventListener("resize", onScrollOrResize);
    });

    // 指示器置于工具栏最左侧（目录按钮之前）。
    toolbar.appendChild(currentHeading);
  }

  toolbar.appendChild(tocBtn);
  toolbar.appendChild(moreBtn);
  toolbar.appendChild(restoreBtn);
  // 关键步骤：菜单挂在工具栏内部，便于以工具栏为锚点做绝对定位。
  toolbar.appendChild(menu);
  if (wasMinimized) {
    setToolbarMinimized(true);
  }

  // 关键步骤：toolbar 仍为 fixed 浮动元素，append 到 container 末尾；
  // tocPanel 是 flex item，必须插在 contentArea 之前才能视觉上位于正文左侧。
  container.appendChild(toolbar);
  container.insertBefore(tocPanel, contentArea);
  // 关键步骤：调宽手柄夹在目录侧栏与正文之间，作为 flex 流中的独立 item。
  container.insertBefore(tocResizer, contentArea);

  // 关键步骤：登记本轮实例的统一清理函数，供下次重挂载前断开全部全局监听。
  pageToolbarTeardowns.set(container, () => {
    teardownCallbacks.forEach((teardownCallback) => {
      teardownCallback();
    });
  });
}

export { mountPageToolbar, loadContentWidth, applyContentWidth };
