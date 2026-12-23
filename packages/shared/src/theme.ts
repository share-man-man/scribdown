import type { Messages } from "./i18n/messages.types.js";

/**
 * 界面主题偏好枚举。
 * `System` 表示跟随系统或宿主默认明暗设置；`Light` / `Dark` 显式锁定日间宣纸 / 夜读月夜森林。
 */
export enum ThemePreference {
  /** 跟随系统或宿主明暗模式。 */
  System = "system",
  /** 始终使用日间浅色主题。 */
  Light = "light",
  /** 始终使用夜读深色主题。 */
  Dark = "dark"
}

/** 主题偏好在宿主本地存储（localStorage）中的键名。 */
export const THEME_PREFERENCE_STORAGE_KEY = "scribdown-theme-preference";

/** 工具栏主题选择器中的单个选项定义。 */
export interface ThemePreferenceOption {
  /** 对应的主题偏好枚举值。 */
  preference: ThemePreference;
  /** 选项文案在多语言目录中的 key。 */
  labelKey: keyof Messages;
}

/** 工具栏主题选择器按稳定顺序展示的全部主题选项。 */
export const THEME_PREFERENCE_OPTIONS: readonly ThemePreferenceOption[] = [
  { preference: ThemePreference.System, labelKey: "toolbar.themeSystem" },
  { preference: ThemePreference.Light, labelKey: "toolbar.themeLight" },
  { preference: ThemePreference.Dark, labelKey: "toolbar.themeDark" }
];

/**
 * 判断值是否为受支持的主题偏好枚举值。
 * @param value 待校验的原始值。
 * @returns 值为合法 {@link ThemePreference} 时返回 true。
 */
export function isThemePreference(value: unknown): value is ThemePreference {
  switch (value) {
    case ThemePreference.System:
    case ThemePreference.Light:
    case ThemePreference.Dark:
      return true;
    default:
      return false;
  }
}

/**
 * 校验并归一化存储中的主题偏好值，非法或缺失值回落到 {@link ThemePreference.System}。
 * @param rawPreference 存储或宿主配置中读到的原始值。
 * @returns 合法的主题偏好。
 */
export function normalizeThemePreference(rawPreference: unknown): ThemePreference {
  return isThemePreference(rawPreference) ? rawPreference : ThemePreference.System;
}
