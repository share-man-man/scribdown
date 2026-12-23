import * as vscode from "vscode";
import {
  MARKDOWN_FILE_EXTNAME,
  MARKDOWN_LANGUAGE_ID,
  PROJECT_NAME,
  type LocalePreference,
  type LocaleType,
  normalizeLocalePreference,
  setActiveLocaleFromPreference
} from "@scribdown/shared";

import { resolveDocumentDisplayName, resolvePreviewUiDirectoryUri } from "./preview-assets";

/** VS Code 设置的 Scribdown 配置段名称。 */
export const VSCODE_CONFIGURATION_SECTION = "scribdown";

/** VS Code 设置中的语言偏好字段名称。 */
export const VSCODE_LOCALE_PREFERENCE_CONFIGURATION_KEY = "language";

/** VS Code 设置的完整语言偏好键名。 */
export const VSCODE_LOCALE_PREFERENCE_CONFIGURATION_FULL_KEY = `${VSCODE_CONFIGURATION_SECTION}.${VSCODE_LOCALE_PREFERENCE_CONFIGURATION_KEY}`;

/**
 * 读取 VS Code 用户级语言设置并同步共享运行时语言。
 * @returns 实际生效的界面语言。
 */
export function applyVscodeLocale(): LocaleType {
  /** 经共享规则校验后的语言偏好。 */
  const preference = getVscodeLocalePreference();
  return setActiveLocaleFromPreference(preference, vscode.env.language);
}

/**
 * 读取当前 VS Code 用户级语言偏好，供 Webview 初始化与消息同步使用。
 * @returns 经校验的语言偏好。
 */
export function getVscodeLocalePreference(): LocalePreference {
  /** VS Code 设置中保存的原始偏好值。 */
  const rawPreference = vscode.workspace
    .getConfiguration(VSCODE_CONFIGURATION_SECTION)
    .get<unknown>(VSCODE_LOCALE_PREFERENCE_CONFIGURATION_KEY);
  return normalizeLocalePreference(rawPreference);
}

/**
 * 将用户选择的界面语言偏好持久化到 VS Code 全局设置。
 * @param preference 用户选中的语言偏好。
 * @returns 设置写入完成后的 Promise。
 */
export async function saveVscodeLocalePreference(preference: LocalePreference): Promise<void> {
  await vscode.workspace
    .getConfiguration(VSCODE_CONFIGURATION_SECTION)
    .update(
      VSCODE_LOCALE_PREFERENCE_CONFIGURATION_KEY,
      preference,
      vscode.ConfigurationTarget.Global
    );
}

/**
 * 判断文件路径是否为 Markdown 文件（按 `.md` 扩展名）。
 * @param filePath 待判断的文件路径。
 * @returns 是 Markdown 文件路径时返回 true。
 */
export function isMarkdownPath(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(MARKDOWN_FILE_EXTNAME);
}

/**
 * 判断文档是否应按 Markdown 处理。
 * 关键步骤：除语言 ID 外还按 `.md` 扩展名兜底——VS Code 内置 prompt-basics
 * 扩展会把 `SKILL.md` 等文件注册为独立语言 ID，仅凭语言 ID 会漏判。
 * 与 `package.json` 中菜单的 `when` 条件（`resourceLangId == markdown || resourceExtname == .md`）保持一致。
 * @param document 待判断的文档。
 * @returns 是 Markdown 文档时返回 true。
 */
export function isMarkdownDocument(document: vscode.TextDocument): boolean {
  return document.languageId === MARKDOWN_LANGUAGE_ID || isMarkdownPath(document.uri.path);
}

/**
 * 读取当前激活 Markdown 文档。
 * @returns 当前文档，不存在或非 Markdown 时返回 undefined。
 */
export function getActiveMarkdownDocument(): vscode.TextDocument | undefined {
  // 当前激活编辑器。
  const activeEditor = vscode.window.activeTextEditor;

  if (!activeEditor) {
    return undefined;
  }

  // 当前编辑器文档。
  const activeDocument = activeEditor.document;

  if (!isMarkdownDocument(activeDocument)) {
    return undefined;
  }

  return activeDocument;
}

/**
 * 计算编辑器光标所在源码行号。
 * @param editor 目标编辑器。
 * @returns 光标所在源码行号（1-based）。
 */
export function resolveCursorSourceLine(editor: vscode.TextEditor): number {
  return editor.selection.active.line + 1;
}

/**
 * 计算编辑器顶部可视行对应的源码行号。
 * @param editor 目标编辑器。
 * @returns 顶部可视行源码行号（1-based）；无可视范围时回退到光标行。
 */
export function resolveEditorTopLine(editor: vscode.TextEditor): number {
  // 首个可视行范围。
  const visibleRange = editor.visibleRanges[0];

  return (visibleRange ? visibleRange.start.line : editor.selection.active.line) + 1;
}

/**
 * 计算 Webview 可访问资源根目录。
 * @param documentUri 当前文档 URI。
 * @param extensionUri 当前扩展目录 URI。
 * @returns 资源根目录数组。
 */
export function resolveLocalResourceRoots(
  documentUri: vscode.Uri,
  extensionUri: vscode.Uri
): vscode.Uri[] {
  // 工作区根目录集合。
  const workspaceFolders = vscode.workspace.workspaceFolders ?? [];
  // 工作区 URI 数组。
  const workspaceUris = workspaceFolders.map((folder) => folder.uri);
  // 当前文档目录 URI。
  const documentDirectoryUri = vscode.Uri.joinPath(documentUri, "..");
  // Webview UI 目录 URI。
  const previewUiDirectoryUri = resolvePreviewUiDirectoryUri(extensionUri);

  return [...workspaceUris, documentDirectoryUri, previewUiDirectoryUri];
}

/**
 * 创建预览面板标题。
 * @param document 当前文档对象。
 * @returns 预览标题。
 */
export function createPreviewPanelTitle(document: vscode.TextDocument): string {
  // 文档展示名。
  const documentDisplayName = resolveDocumentDisplayName(document.uri);

  return `${PROJECT_NAME} Preview · ${documentDisplayName}`;
}

/**
 * 确保字符串以 `/` 结尾。
 * @param value 输入字符串。
 * @returns 处理后的字符串。
 */
export function ensureTrailingSlash(value: string): string {
  return value.endsWith("/") ? value : `${value}/`;
}
