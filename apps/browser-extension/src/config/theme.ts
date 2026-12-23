import {
  normalizeThemePreference,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  ThemePreference
} from "@scribdown/shared";
import { EXTENSION_THEME_PREFERENCE_STORAGE_KEY } from "./storage";

/** 当前浏览器扩展上下文已加载的全局主题偏好。 */
let activeExtensionThemePreference: ThemePreference = ThemePreference.System;

/**
 * 将主题偏好同步到当前文档根元素的主题类名上。
 * @param preference 目标主题偏好。
 */
function applyDocumentThemeClass(preference: ThemePreference): void {
  if (typeof document === "undefined") {
    return;
  }
  /** 文档根元素 classList。 */
  const rootClassList = document.documentElement.classList;
  rootClassList.toggle(SCRIBDOWN_THEME_LIGHT_CLASS_NAME, preference === ThemePreference.Light);
  rootClassList.toggle(SCRIBDOWN_THEME_DARK_CLASS_NAME, preference === ThemePreference.Dark);
}

/**
 * 读取浏览器扩展的全局主题偏好并应用到当前文档。
 * @returns 实际生效的主题偏好。
 */
export async function applyExtensionTheme(): Promise<ThemePreference> {
  /** chrome.storage.local 中持久化的原始主题偏好值。 */
  const storageResult = await chrome.storage.local.get(EXTENSION_THEME_PREFERENCE_STORAGE_KEY);
  /** 校验后的全局主题偏好。 */
  const preference = normalizeThemePreference(
    storageResult[EXTENSION_THEME_PREFERENCE_STORAGE_KEY]
  );
  activeExtensionThemePreference = preference;
  applyDocumentThemeClass(preference);
  return preference;
}

/**
 * 读取当前扩展上下文已经加载的全局主题偏好。
 * @returns 已校验的主题偏好。
 */
export function getExtensionThemePreference(): ThemePreference {
  return activeExtensionThemePreference;
}

/**
 * 保存用户通过工具栏选择的主题偏好，并立即同步当前文档主题类名。
 * @param preference 用户在工具栏选中的主题偏好。
 * @returns 持久化完成后的 Promise。
 */
export async function saveExtensionThemePreference(preference: ThemePreference): Promise<void> {
  activeExtensionThemePreference = normalizeThemePreference(preference);
  applyDocumentThemeClass(activeExtensionThemePreference);
  await chrome.storage.local.set({
    [EXTENSION_THEME_PREFERENCE_STORAGE_KEY]: activeExtensionThemePreference
  });
}
