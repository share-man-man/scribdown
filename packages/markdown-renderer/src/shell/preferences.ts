/**
 * 浮动工具栏偏好设置工具：页面宽度档位、目录侧栏宽度夹取与本地存储读写、
 * 以及主题/语言选项的展示文案解析。
 */

import {
  CONTENT_WIDTH_CSS_VAR,
  CONTENT_WIDTH_STORAGE_KEY,
  LOCALE_PREFERENCE_OPTIONS,
  type LocalePreferenceOption,
  THEME_PREFERENCE_OPTIONS,
  ThemePreference,
  TOC_WIDTH_CSS_VAR,
  TOC_WIDTH_DEFAULT_PX,
  TOC_WIDTH_MAX_HOST_RATIO,
  TOC_WIDTH_MAX_PX,
  TOC_WIDTH_MIN_PX,
  TOC_WIDTH_STORAGE_KEY,
  t
} from "@scribdown/shared";

import { readSafeStorage, writeSafeStorage } from "../shared/safe-storage";

/**
 * 单个页面宽度档位预设。
 */
export interface ToolbarWidthPreset {
  /** 触发行与下拉选项展示的简短标签。 */
  label: string;
  /** 写入 CSS 自定义属性的 max-width 值。 */
  value: string;
}

/** 页面宽度预设列表（label 用于触发行与选项展示，value 为 CSS max-width 值）。 */
export const TOOLBAR_WIDTH_PRESETS: readonly ToolbarWidthPreset[] = [
  { label: "680", value: "680px" },
  { label: "840", value: "840px" },
  { label: "1080", value: "1080px" },
  { label: "100%", value: "100%" }
];

/** 默认页面内容宽度。 */
export const TOOLBAR_DEFAULT_WIDTH = "840px";

/**
 * 获取语言选择器中单个选项的显示文案。
 * 实际语言名始终显示其原生自称，避免用户在陌生翻译中找不到目标语言。
 * @param option 语言偏好选项。
 * @returns 用于语言菜单的可见文本。
 */
export function getLocaleOptionLabel(option: LocalePreferenceOption | undefined): string {
  return option?.nativeLabel ?? LOCALE_PREFERENCE_OPTIONS[0].nativeLabel;
}

/**
 * 获取指定主题偏好对应的当前语言显示文案。
 * @param preference 主题偏好枚举值。
 * @returns 用于触发行与选项列表的可见文案。
 */
export function getThemeOptionLabel(preference: ThemePreference): string {
  /** 命中目标偏好的配置项，兜底为首项（跟随系统）。 */
  const matchedOption =
    THEME_PREFERENCE_OPTIONS.find((option) => option.preference === preference) ??
    THEME_PREFERENCE_OPTIONS[0];
  return t(matchedOption.labelKey);
}

/**
 * 从文档所属窗口的 localStorage 读取已保存的内容宽度，不可用时返回默认值。
 * @param ownerDocument 目标文档对象。
 * @returns 宽度 CSS 值字符串。
 */
export function loadContentWidth(ownerDocument: Document): string {
  return readSafeStorage(ownerDocument, CONTENT_WIDTH_STORAGE_KEY) ?? TOOLBAR_DEFAULT_WIDTH;
}

/**
 * 将内容宽度写入文档所属窗口的 localStorage。
 * @param ownerDocument 目标文档对象。
 * @param value 宽度 CSS 值字符串。
 */
export function saveContentWidth(ownerDocument: Document, value: string): void {
  writeSafeStorage(ownerDocument, CONTENT_WIDTH_STORAGE_KEY, value);
}

/**
 * 把内容宽度应用到文档根节点的 CSS 自定义属性。
 * @param ownerDocument 目标 document。
 * @param value 宽度 CSS 值字符串。
 */
export function applyContentWidth(ownerDocument: Document, value: string): void {
  ownerDocument.documentElement.style.setProperty(CONTENT_WIDTH_CSS_VAR, value);
}

/**
 * 把目录宽度夹到合法区间：不小于 {@link TOC_WIDTH_MIN_PX}，
 * 且不超过 {@link TOC_WIDTH_MAX_PX} 与「宿主宽度 * {@link TOC_WIDTH_MAX_HOST_RATIO}」中的较小者。
 * 宿主宽度为 0（尚未布局 / 测试环境）时只按绝对上下限夹取。
 * @param width 期望宽度（px）。
 * @param hostWidth 目录宿主容器的可见宽度（px）。
 * @returns 夹取后的宽度（px）。
 */
export function clampTocWidth(width: number, hostWidth: number): number {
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
 * 从文档所属窗口的 localStorage 读取已保存的目录宽度，缺失或非法时返回默认宽度。
 * @param ownerDocument 目标文档对象。
 * @returns 目录宽度（px）。
 */
export function loadTocWidth(ownerDocument: Document): number {
  /** 本地存储中保存的原始宽度字符串。 */
  const rawWidth = readSafeStorage(ownerDocument, TOC_WIDTH_STORAGE_KEY);
  if (!rawWidth) {
    return TOC_WIDTH_DEFAULT_PX;
  }
  /** 解析后的数值宽度。 */
  const parsedWidth = Number.parseInt(rawWidth, 10);
  return Number.isFinite(parsedWidth) ? parsedWidth : TOC_WIDTH_DEFAULT_PX;
}

/**
 * 将目录宽度写入文档所属窗口的 localStorage。
 * @param ownerDocument 目标文档对象。
 * @param width 目录宽度（px）。
 */
export function saveTocWidth(ownerDocument: Document, width: number): void {
  writeSafeStorage(ownerDocument, TOC_WIDTH_STORAGE_KEY, String(width));
}

/**
 * 把目录宽度写到 toc-host 的 CSS 自定义属性上，侧栏定宽与折叠位移共用该变量。
 * @param hostElement 目录宿主容器（.scribdown-toc-host）。
 * @param width 目录宽度（px）。
 */
export function applyTocWidth(hostElement: HTMLElement, width: number): void {
  hostElement.style.setProperty(TOC_WIDTH_CSS_VAR, `${width}px`);
}
