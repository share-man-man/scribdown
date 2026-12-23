import {
  isThemePreference,
  normalizeThemePreference,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  THEME_PREFERENCE_STORAGE_KEY,
  ThemePreference
} from "@scribdown/shared";

/**
 * 读取本地存储中显式保存的主题偏好；未保存或不可访问时返回 undefined，
 * 便于区分“用户尚未在工具栏设置过主题（保留宿主当前主题类）”与“已显式选择偏好”。
 * @param ownerDocument 工具栏所属文档。
 * @returns 已保存的主题偏好，缺失或非法时返回 undefined。
 */
export function readStoredThemePreference(ownerDocument: Document): ThemePreference | undefined {
  try {
    /** 本地存储中保存的原始主题偏好字符串。 */
    const stored = ownerDocument.defaultView?.localStorage.getItem(THEME_PREFERENCE_STORAGE_KEY);
    return isThemePreference(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 读取主题偏好，缺失或非法时回落到 {@link ThemePreference.System}。
 * @param ownerDocument 工具栏所属文档。
 * @returns 合法的主题偏好。
 */
export function loadThemePreference(ownerDocument: Document): ThemePreference {
  return normalizeThemePreference(readStoredThemePreference(ownerDocument));
}

/**
 * 将主题偏好写入本地存储；受限宿主不可用时静默跳过。
 * @param ownerDocument 工具栏所属文档。
 * @param preference 待保存的主题偏好。
 */
export function saveThemePreference(ownerDocument: Document, preference: ThemePreference): void {
  try {
    ownerDocument.defaultView?.localStorage.setItem(
      THEME_PREFERENCE_STORAGE_KEY,
      normalizeThemePreference(preference)
    );
  } catch {
    // 存储不可用时不阻断本次阅读的主题切换。
  }
}

/**
 * 将主题偏好应用到文档根元素（`<html>`）的主题类名上：
 * - `Light`：添加 `scribdown-theme-light`，移除 `scribdown-theme-dark`；
 * - `Dark`：添加 `scribdown-theme-dark`，移除 `scribdown-theme-light`；
 * - `System`：移除两个强制主题类，交回系统 `prefers-color-scheme`。
 * @param ownerDocument 目标文档。
 * @param preference 目标主题偏好。
 */
export function applyThemePreference(ownerDocument: Document, preference: ThemePreference): void {
  /** 归一化后的合法主题偏好。 */
  const normalized = normalizeThemePreference(preference);
  /** 文档根元素 classList。 */
  const rootClassList = ownerDocument.documentElement.classList;
  rootClassList.toggle(SCRIBDOWN_THEME_LIGHT_CLASS_NAME, normalized === ThemePreference.Light);
  rootClassList.toggle(SCRIBDOWN_THEME_DARK_CLASS_NAME, normalized === ThemePreference.Dark);
}
