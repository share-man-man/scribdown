import * as vscode from "vscode";
import { OPEN_PREVIEW_COMMAND } from "@scribdown/shared";

import {
  VSCODE_LOCALE_PREFERENCE_CONFIGURATION_FULL_KEY,
  applyVscodeLocale
} from "./document-utils";
import { ScribdownPreviewController } from "./preview-controller";
import { disposeMarkdownPrintPreviews } from "./print-preview";

/**
 * 插件激活入口：初始化语言偏好，注册预览命令与配置变更监听。
 * @param context VS Code 扩展上下文。
 */
export function activate(context: vscode.ExtensionContext): void {
  // 关键步骤：显式用户设置优先；未设置时才跟随 VS Code 界面语言。
  applyVscodeLocale();

  // 预览控制器实例。
  const previewController = new ScribdownPreviewController(context.extensionUri);
  // 打开预览命令。
  const previewCommand = vscode.commands.registerCommand(OPEN_PREVIEW_COMMAND, async () => {
    await previewController.openPreviewForActiveMarkdown();
  });
  // 外部修改 VS Code 设置时，同步宿主侧后续渲染与提示文案的语言。
  const localeConfigurationDisposable = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration(VSCODE_LOCALE_PREFERENCE_CONFIGURATION_FULL_KEY)) {
      previewController.syncLocalePreference();
    }
  });

  context.subscriptions.push(previewController, previewCommand, localeConfigurationDisposable, {
    dispose: disposeMarkdownPrintPreviews
  });
}

/**
 * 插件停用入口。
 */
export function deactivate(): void {
  // 当前模式下所有资源均已注册至 context.subscriptions，停用时由宿主统一释放。
}
