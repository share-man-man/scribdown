/**
 * 工具栏「更多」下拉菜单模块：组装回到顶部、最小化、导出 PDF、排版（页面宽度 + 紧凑程度）、
 * 主题切换、语言切换与关于入口，并通过 PopoverSelect 协调三组侧向手绘浮层互斥展开。
 */

import {
  CONTENT_DENSITY_MAX,
  CONTENT_DENSITY_MIN,
  CONTENT_DENSITY_STANDARD_DATA_ATTRIBUTE,
  CONTENT_DENSITY_STEP,
  CRAYON_BAND_CLASS_NAME,
  CRAYON_STROKE_CLASS_NAME,
  DEFAULT_CONTENT_DENSITY,
  FRAME_CLASS_NAME,
  getActiveLocale,
  LOCALE_PREFERENCE_OPTIONS,
  LocalePreference,
  PROJECT_HOMEPAGE_URL,
  SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_LANGUAGE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME,
  THEME_PREFERENCE_OPTIONS,
  ThemePreference,
  type UiIconVariant,
  setActiveLocaleFromPreference,
  t
} from "@scribdown/shared";

import { rerenderMermaidBlocksForTheme } from "../hydrate/mermaid/renderer";
import {
  applyContentDensity,
  loadContentDensity,
  saveContentDensity
} from "../shared/content-density";
import {
  applyThemePreference,
  readStoredThemePreference,
  saveThemePreference
} from "../shared/theme";
import { createUiIconMarkup } from "../shared/ui-icon";
import { createPopoverSelect, createPopoverSelectCoordinator } from "./popover-select";
import {
  TOOLBAR_DEFAULT_WIDTH,
  TOOLBAR_WIDTH_PRESETS,
  applyContentWidth,
  getLocaleOptionLabel,
  getThemeOptionLabel,
  loadContentWidth,
  saveContentWidth
} from "./preferences";

/**
 * 创建「更多」下拉菜单的配置选项。
 */
export interface MoreMenuOptions {
  /** 工具栏挂载容器（作为 Mermaid 主题重绘范围）。 */
  container: Element;
  /** 正文滚动容器，用于「回到顶部」滚动。 */
  contentScrollElement: HTMLElement;
  /** 「更多」入口按钮（由顶层 mount 工厂统一创建）。 */
  triggerButtonElement: HTMLButtonElement;
  /** 当前语言偏好。 */
  localePreference: LocalePreference;
  /** 宿主原始系统语言标签。 */
  hostLocale?: string | null;
  /** 宿主显式传入的主题偏好。 */
  themePreference?: ThemePreference;
  /** 语言偏好变更通知回调。 */
  onLocaleChange?: (preference: LocalePreference) => void;
  /** 主题偏好变更通知回调。 */
  onThemeChange?: (preference: ThemePreference) => void;
  /** 导出 PDF 宿主动作回调。 */
  onExportPdf?: (density: number) => void | Promise<void>;
  /** 点击「最小化菜单」时的回调。 */
  onMinimize: () => void;
  /** 切换语言后触发工具栏重建的回调。 */
  onRemountForLocale: (
    nextLocalePreference: LocalePreference,
    activeThemePreference: ThemePreference
  ) => void;
}

/**
 * 「更多」下拉菜单控制句柄。
 */
export interface MoreMenuController {
  /** 下拉菜单根元素。 */
  menuElement: HTMLDivElement;
  /** 导出 PDF 状态播报元素（仅提供 onExportPdf 时存在）。 */
  exportStatusElement?: HTMLSpanElement;
  /** 关闭「更多」菜单及所有嵌套侧向浮层。 */
  close: () => void;
  /** 卸载 document 点击外部关闭监听与系统深浅色媒体查询监听。 */
  teardown: () => void;
}

/**
 * 创建菜单内标准单行操作按钮（icon + 文案）。
 * @param ownerDocument 目标文档对象。
 * @param iconVariant 手绘图标变体。
 * @param label 按钮文案。
 * @returns 已配置角色与样式类的按钮元素。
 */
function createMenuActionButton(
  ownerDocument: Document,
  iconVariant: UiIconVariant,
  label: string
): HTMLButtonElement {
  /** 菜单操作按钮节点。 */
  const buttonElement = ownerDocument.createElement("button");
  buttonElement.type = "button";
  buttonElement.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  buttonElement.setAttribute("role", "menuitem");

  /** 按钮文案节点。 */
  const labelElement = ownerDocument.createElement("span");
  labelElement.textContent = label;

  buttonElement.innerHTML = createUiIconMarkup(iconVariant);
  buttonElement.appendChild(labelElement);
  return buttonElement;
}

/**
 * 构建排版分组中的紧凑程度连续滑块控件。
 * @param ownerDocument 目标文档对象。
 * @returns 滑块容器节点与底层 range input 引用。
 */
function createDensitySliderGroup(ownerDocument: Document): {
  groupElement: HTMLLabelElement;
  sliderElement: HTMLInputElement;
} {
  /** 包含文字与原生滑块的隐式 label，点击标题也能聚焦滑块。 */
  const groupElement = ownerDocument.createElement("label");
  groupElement.className = SCRIBDOWN_TOOLBAR_DENSITY_CLASS_NAME;

  /** 滑块标题行，沿用页面宽度的图标与文字对齐。 */
  const headerElement = ownerDocument.createElement("span");
  headerElement.className = SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME;

  /** 滑块标签文本节点。 */
  const labelElement = ownerDocument.createElement("span");
  labelElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME;
  labelElement.textContent = t("toolbar.density");

  /** 当前百分比数值节点，拖动过程中同步更新。 */
  const valueElement = ownerDocument.createElement("span");
  valueElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;

  headerElement.innerHTML = createUiIconMarkup("density");
  headerElement.append(labelElement, valueElement);

  /** 原生滑块，同时支持指针拖动、方向键和 Home/End。 */
  const sliderElement = ownerDocument.createElement("input");
  sliderElement.type = "range";
  sliderElement.min = String(CONTENT_DENSITY_MIN);
  sliderElement.max = String(CONTENT_DENSITY_MAX);
  sliderElement.step = String(CONTENT_DENSITY_STEP);
  sliderElement.value = String(loadContentDensity(ownerDocument));
  sliderElement.setAttribute("aria-label", t("toolbar.density"));

  /** 同步数值展示与正文排版变量，无需重新渲染 Markdown。 */
  const updateDensity = (): void => {
    /** 浏览器已按范围和步进校验的滑块值。 */
    const density = sliderElement.valueAsNumber;
    /** 当前数值是否落在默认标准档（100%），用于驱动滑块圆点换色。 */
    const isStandard = density === DEFAULT_CONTENT_DENSITY;
    /** 仅展示百分比数值，标准态通过圆点颜色直观标识。 */
    const text = `${density}%`;
    valueElement.textContent = text;
    sliderElement.setAttribute("aria-valuetext", text);
    sliderElement.setAttribute(CONTENT_DENSITY_STANDARD_DATA_ATTRIBUTE, String(isStandard));
    applyContentDensity(ownerDocument, density);
  };
  updateDensity();

  sliderElement.addEventListener("input", () => {
    // 关键步骤：拖动和键盘调整均实时预览，菜单保持打开。
    updateDensity();
  });
  sliderElement.addEventListener("change", () => {
    // 关键步骤：结束一次调整后保存，避免拖动期间持续写入存储。
    saveContentDensity(ownerDocument, sliderElement.valueAsNumber);
  });

  /** 手绘轨道独立于原生 input，显式复用横向羽化蜡笔色带原语，避免轨道 mask 裁切拖动手柄。 */
  const sliderFrameElement = ownerDocument.createElement("span");
  sliderFrameElement.className = `${SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME} ${CRAYON_BAND_CLASS_NAME}`;
  sliderFrameElement.appendChild(sliderElement);

  groupElement.append(headerElement, sliderFrameElement);
  return { groupElement, sliderElement };
}

/**
 * 构建工具栏「更多」下拉菜单并绑定所有交互与清理句柄。
 * @param ownerDocument 目标文档对象。
 * @param options 菜单配置选项。
 * @returns 菜单控制句柄。
 */
export function createMoreMenu(
  ownerDocument: Document,
  options: MoreMenuOptions
): MoreMenuController {
  /** 拆解配置选项。 */
  const {
    container,
    contentScrollElement,
    triggerButtonElement,
    localePreference,
    hostLocale,
    themePreference,
    onLocaleChange,
    onThemeChange,
    onExportPdf,
    onMinimize,
    onRemountForLocale
  } = options;
  /** 文档所属窗口。 */
  const ownerWindow = ownerDocument.defaultView;
  /** 本模块内部登记的全局清理回调。 */
  const teardownCallbacks: Array<() => void> = [];

  triggerButtonElement.classList.add(`${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}--more`);
  triggerButtonElement.setAttribute("aria-haspopup", "menu");
  triggerButtonElement.setAttribute("aria-expanded", "false");

  /** 「更多」下拉菜单容器（显式复用钢笔圆角边框）。 */
  const menuElement = ownerDocument.createElement("div");
  menuElement.className = `${SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME} ${FRAME_CLASS_NAME}`;
  menuElement.setAttribute("role", "menu");

  /** 宽度、主题与语言三个侧向浮层的统一互斥协调器。 */
  const popoverCoordinator = createPopoverSelectCoordinator();

  /** 关闭「更多」菜单并同步 aria 状态，同时重置全部嵌套侧向浮层。 */
  const close = (): void => {
    menuElement.classList.remove("is-open");
    triggerButtonElement.setAttribute("aria-expanded", "false");
    popoverCoordinator.closeAll();
  };

  // ── 1. 页面宽度与紧凑程度排版分组 ──
  /** 从本地存储读取的页面宽度值。 */
  const storedWidthValue = loadContentWidth(ownerDocument);
  /** 当前生效宽度，非法值时兜底到默认宽度档位。 */
  const initialWidthValue = TOOLBAR_WIDTH_PRESETS.some(
    (preset) => preset.value === storedWidthValue
  )
    ? storedWidthValue
    : TOOLBAR_DEFAULT_WIDTH;

  /** 页面宽度侧向选择器。 */
  const widthSelect = createPopoverSelect(
    ownerDocument,
    {
      groupModifierClassName: SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME,
      iconVariant: "width",
      label: t("toolbar.pageWidth"),
      options: TOOLBAR_WIDTH_PRESETS,
      selectedValue: initialWidthValue,
      onSelect: (preset) => {
        applyContentWidth(ownerDocument, preset.value);
        saveContentWidth(ownerDocument, preset.value);
      }
    },
    popoverCoordinator
  );

  /** 页面宽度与紧凑程度共用的排版分组容器。 */
  const layoutGroupElement = ownerDocument.createElement("div");
  layoutGroupElement.className = SCRIBDOWN_TOOLBAR_LAYOUT_CLASS_NAME;
  layoutGroupElement.setAttribute("role", "group");
  layoutGroupElement.setAttribute("aria-label", t("toolbar.layout"));

  /** 排版分组标题。 */
  const layoutTitleElement = ownerDocument.createElement("div");
  layoutTitleElement.className = SCRIBDOWN_TOOLBAR_LAYOUT_TITLE_CLASS_NAME;
  layoutTitleElement.textContent = t("toolbar.layout");

  /** 紧凑程度滑块组与原生滑块节点。 */
  const { groupElement: densityGroupElement, sliderElement: densitySliderElement } =
    createDensitySliderGroup(ownerDocument);
  layoutGroupElement.append(layoutTitleElement, widthSelect.element, densityGroupElement);

  // ── 2. 主题切换侧向选择器 ──
  /** 本地存储中显式记录的主题偏好（未设置过时为 undefined，避免覆盖宿主预设主题）。 */
  const storedThemePreference = readStoredThemePreference(ownerDocument);
  /** 当前生效的主题偏好。 */
  let activeThemePreference: ThemePreference =
    themePreference ?? storedThemePreference ?? ThemePreference.System;
  // 关键步骤：仅在宿主显式传入偏好或本地存储存在记录时主动写入主题类名，避免抹掉宿主默认主题。
  if (themePreference !== undefined || storedThemePreference !== undefined) {
    applyThemePreference(ownerDocument, activeThemePreference);
  }

  /** 主题侧向选择器。 */
  const themeSelect = createPopoverSelect(
    ownerDocument,
    {
      groupModifierClassName: SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME,
      iconVariant: "theme",
      label: t("toolbar.theme"),
      options: THEME_PREFERENCE_OPTIONS.map((option) => ({
        value: option.preference,
        label: t(option.labelKey)
      })),
      selectedValue: activeThemePreference,
      selectedLabel: getThemeOptionLabel(activeThemePreference),
      onSelect: (selectedOption) => {
        activeThemePreference = selectedOption.value;
        applyThemePreference(ownerDocument, selectedOption.value);
        if (onThemeChange) {
          onThemeChange(selectedOption.value);
        } else {
          saveThemePreference(ownerDocument, selectedOption.value);
        }
        // 关键步骤：主题切换后同步按新 CSS token 重绘页面内已渲染的 Mermaid 图表。
        rerenderMermaidBlocksForTheme(container);
      }
    },
    popoverCoordinator
  );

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

  // ── 3. 语言切换侧向选择器 ──
  /** 当前语言在可见菜单中的匹配选项。 */
  const currentLocaleOption =
    LOCALE_PREFERENCE_OPTIONS.find((option) => option.preference === localePreference) ??
    LOCALE_PREFERENCE_OPTIONS.find((option) => option.locale === getActiveLocale());

  /** 语言侧向选择器。 */
  const languageSelect = createPopoverSelect(
    ownerDocument,
    {
      groupModifierClassName: SCRIBDOWN_TOOLBAR_MENU_GROUP_LANGUAGE_CLASS_NAME,
      iconVariant: "language",
      label: t("toolbar.language"),
      options: LOCALE_PREFERENCE_OPTIONS.map((option) => ({
        value: option.preference,
        label: getLocaleOptionLabel(option)
      })),
      selectedValue: localePreference,
      selectedLabel: getLocaleOptionLabel(currentLocaleOption),
      onSelect: (selectedOption, isChanged) => {
        if (!isChanged) {
          return;
        }
        // 关键步骤：先按统一优先级立即切换运行时文案，再通知宿主异步持久化全局偏好。
        setActiveLocaleFromPreference(selectedOption.value, hostLocale);
        onLocaleChange?.(selectedOption.value);
        onRemountForLocale(selectedOption.value, activeThemePreference);
      }
    },
    popoverCoordinator
  );

  // ── 4. 顶部操作项与底部关于入口 ──
  /** 「回到顶部」菜单项。 */
  const backTopItem = createMenuActionButton(ownerDocument, "backTop", t("toolbar.backTop"));
  backTopItem.addEventListener("click", () => {
    // 关键步骤：正文滚动容器是 .scribdown-content-scroll，优先滚动它回到顶部；
    // 同时兜底滚动 window，兼容仍以整页滚动的宿主。
    contentScrollElement.scrollTo({ top: 0, behavior: "smooth" });
    ownerWindow?.scrollTo({ top: 0, behavior: "smooth" });
    close();
  });

  /** 「最小化菜单」菜单项。 */
  const minimizeItem = createMenuActionButton(ownerDocument, "minimize", t("toolbar.minimize"));
  minimizeItem.addEventListener("click", () => {
    onMinimize();
  });

  // 关键步骤：用原生 <a> 而非 button + window.open —— VS Code Webview 禁用 window.open，
  // 而 <a> 点击会被 Webview 链接拦截器转交扩展进程 openExternal，浏览器宿主则直接走新标签页。
  /** 「关于」菜单项链接。 */
  const aboutItem = ownerDocument.createElement("a");
  aboutItem.href = PROJECT_HOMEPAGE_URL;
  aboutItem.target = "_blank";
  aboutItem.rel = "noopener noreferrer";
  aboutItem.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  aboutItem.setAttribute("role", "menuitem");
  /** 关于菜单项文案节点。 */
  const aboutLabelElement = ownerDocument.createElement("span");
  aboutLabelElement.textContent = t("toolbar.about");
  aboutItem.innerHTML = createUiIconMarkup("about");
  aboutItem.appendChild(aboutLabelElement);
  aboutItem.addEventListener("click", () => {
    close();
  });

  // 文档与工具栏操作放在排版与偏好设置之前：最小化菜单位于导出 PDF 之前。
  menuElement.append(backTopItem, minimizeItem);

  /** 导出 PDF 期间展示于工具栏外的状态播报元素。 */
  let exportStatusElement: HTMLSpanElement | undefined;
  if (onExportPdf) {
    exportStatusElement = ownerDocument.createElement("span");
    exportStatusElement.setAttribute("role", "status");
    exportStatusElement.className = SCRIBDOWN_TOOLBAR_CURRENT_TEXT_CLASS_NAME;

    /** 「导出 PDF」菜单项按钮。 */
    const exportPdfItem = createMenuActionButton(
      ownerDocument,
      "exportPdf",
      t("toolbar.exportPdf")
    );
    exportPdfItem.addEventListener("click", async () => {
      close();
      triggerButtonElement.focus({ preventScroll: true });
      // 导出期间保留焦点在「更多」按钮，状态区在打印样式下随整个工具栏隐藏。
      exportPdfItem.disabled = true;
      triggerButtonElement.setAttribute("aria-disabled", "true");
      if (exportStatusElement) {
        exportStatusElement.textContent = t("toolbar.exportPdfPreparing");
      }
      try {
        await onExportPdf(densitySliderElement.valueAsNumber);
      } finally {
        if (exportStatusElement) {
          exportStatusElement.textContent = "";
        }
        triggerButtonElement.removeAttribute("aria-disabled");
        exportPdfItem.disabled = false;
      }
    });
    menuElement.appendChild(exportPdfItem);
  }

  menuElement.append(layoutGroupElement, themeSelect.element, languageSelect.element, aboutItem);

  // ── 5. 菜单展开切换与点击外部关闭 ──
  triggerButtonElement.addEventListener("click", (event) => {
    event.stopPropagation();
    if (triggerButtonElement.getAttribute("aria-disabled") === "true") {
      return;
    }
    /** 切换后菜单是否处于展开态。 */
    const opened = menuElement.classList.toggle("is-open");
    triggerButtonElement.setAttribute("aria-expanded", String(opened));
    if (!opened) {
      popoverCoordinator.closeAll();
    }
  });

  // 点击「更多」菜单外部时收起菜单；目录侧栏不参与外部点击关闭，避免阅读时误触。
  /** document 级点外部收起监听，随实例清理移除，避免重挂载后监听堆积。 */
  const handleDocumentClick = (event: MouseEvent): void => {
    /** 触发点击的目标节点。 */
    const target = event.target as Node;
    if (!menuElement.contains(target) && target !== triggerButtonElement) {
      close();
    }
  };
  ownerDocument.addEventListener("click", handleDocumentClick);
  teardownCallbacks.push(() => {
    ownerDocument.removeEventListener("click", handleDocumentClick);
  });

  return {
    menuElement,
    exportStatusElement,
    close,
    teardown() {
      teardownCallbacks.forEach((callback) => {
        callback();
      });
    }
  };
}
