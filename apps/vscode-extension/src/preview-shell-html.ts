import * as vscode from "vscode";
import {
  PROJECT_NAME,
  SCRIBDOWN_APP_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_PAGE_CLASS_NAME,
  SOURCE_LINE_ACTIVE_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_BOTTOM_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME,
  SOURCE_LINE_OFFSCREEN_HINT_TOP_CLASS_NAME
} from "@scribdown/shared";

import { getVscodeLocalePreference } from "./document-utils";
import {
  WEBVIEW_UI_RUNTIME_FILE_NAME,
  WEBVIEW_UI_STYLE_FILE_NAME,
  resolvePreviewUiDirectoryUri
} from "./preview-assets";
import {
  PREVIEW_BASE_ELEMENT_ID,
  PREVIEW_ROOT_ELEMENT_ID,
  PREVIEW_SHELL_ELEMENT_ID,
  WEBVIEW_RUNTIME_GLOBAL_NAME,
  type VscodePreviewRuntimeBootstrapOptions
} from "./protocol/messages";

/** VS Code Webview 预览面板的标题文本，用于 `data-preview-title` 标识。 */
const PREVIEW_TITLE = "VS Code Preview";

/**
 * 生成随机 CSP script nonce。
 * @returns 32 位字母数字随机 nonce 字符串。
 */
function createNonce(): string {
  // nonce 字符集。
  const nonceCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  // nonce 固定长度。
  const nonceLength = 32;
  // nonce 结果累积值。
  let nonceText = "";

  for (let index = 0; index < nonceLength; index += 1) {
    // 当前字符随机索引。
    const randomIndex = Math.floor(Math.random() * nonceCharacters.length);
    nonceText += nonceCharacters[randomIndex] ?? "";
  }

  return nonceText;
}

/**
 * 解析 Webview 样式资源 URI。
 * @param webview 当前 Webview。
 * @param extensionUri 当前扩展目录 URI。
 * @returns 样式资源 URI。
 */
function resolvePreviewStylesUri(webview: vscode.Webview, extensionUri: vscode.Uri): vscode.Uri {
  // Webview UI 目录 URI。
  const previewUiDirectoryUri = resolvePreviewUiDirectoryUri(extensionUri);
  // 样式文件绝对 URI。
  const previewStylesAbsoluteUri = vscode.Uri.joinPath(
    previewUiDirectoryUri,
    WEBVIEW_UI_STYLE_FILE_NAME
  );

  return webview.asWebviewUri(previewStylesAbsoluteUri);
}

/**
 * 解析 Webview runtime 资源 URI。
 * @param webview 当前 Webview。
 * @param extensionUri 当前扩展目录 URI。
 * @returns runtime 资源 URI。
 */
function resolvePreviewRuntimeScriptUri(
  webview: vscode.Webview,
  extensionUri: vscode.Uri
): vscode.Uri {
  // Webview UI 目录 URI。
  const previewUiDirectoryUri = resolvePreviewUiDirectoryUri(extensionUri);
  // runtime 文件绝对 URI。
  const previewRuntimeAbsoluteUri = vscode.Uri.joinPath(
    previewUiDirectoryUri,
    WEBVIEW_UI_RUNTIME_FILE_NAME
  );

  return webview.asWebviewUri(previewRuntimeAbsoluteUri);
}

/**
 * 生成 runtime 初始化内联脚本。
 * 关键步骤：固定元素 ID 与消息协议由 `protocol/messages.ts` 编译期共享，
 * 启动脚本只需注入会话动态字段（系统语言与显式语言偏好）。
 * @returns 内联脚本字符串。
 */
function createRuntimeBootstrapScript(): string {
  // runtime 初始化入参。
  const runtimeBootstrapOptions: VscodePreviewRuntimeBootstrapOptions = {
    // 关键步骤：把宿主系统语言和显式设置均注入 webview，保证与扩展侧解析结果一致。
    locale: vscode.env.language,
    localePreference: getVscodeLocalePreference()
  };
  // JSON 序列化后的初始化入参。
  const runtimeBootstrapOptionsText = JSON.stringify(runtimeBootstrapOptions);
  // runtime 全局变量名字符串。
  const runtimeGlobalNameText = JSON.stringify(WEBVIEW_RUNTIME_GLOBAL_NAME);

  return `(() => {
  const runtimeGlobalName = ${runtimeGlobalNameText};
  const runtimeModule = globalThis[runtimeGlobalName];

  if (!runtimeModule || typeof runtimeModule.bootstrapVscodePreviewRuntime !== "function") {
    return;
  }

  runtimeModule.bootstrapVscodePreviewRuntime(${runtimeBootstrapOptionsText});
})();`;
}

/**
 * 生成 Webview 固定外壳 HTML。
 * @param webview 当前 Webview。
 * @param extensionUri 当前扩展目录 URI。
 * @returns 完整的 Webview HTML 文档字符串。
 */
export function createPreviewShellHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  // 预览样式 URI 字符串。
  const previewStylesHref = resolvePreviewStylesUri(webview, extensionUri).toString();
  // 预览 runtime 脚本 URI 字符串。
  const previewRuntimeScriptHref = resolvePreviewRuntimeScriptUri(webview, extensionUri).toString();
  // 当前文档随机 nonce。
  const scriptNonce = createNonce();
  // Webview CSP 源。
  const cspSource = webview.cspSource;
  // runtime 初始化脚本文本。
  const runtimeBootstrapScript = createRuntimeBootstrapScript();

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; img-src ${cspSource} https: data:; media-src ${cspSource} https: data: blob:; style-src ${cspSource} 'unsafe-inline'; font-src ${cspSource}; script-src ${cspSource} 'nonce-${scriptNonce}';"
    />
    <base id="${PREVIEW_BASE_ELEMENT_ID}" href="" />
    <title>${PROJECT_NAME} Preview</title>
    <link rel="stylesheet" href="${previewStylesHref}" />
    <style>
      .${SOURCE_LINE_ACTIVE_CLASS_NAME} {
        position: absolute;
        z-index: 2147483646;
        pointer-events: none;
        border-radius: 4px;
        background-color: rgba(255, 184, 0, 0.4);
        box-shadow: 0 0 0 4px rgba(255, 184, 0, 0.4);
        /* 高亮仅出现 1s 后淡出，提示当前光标所在源码行 */
        animation: ${SOURCE_LINE_ACTIVE_CLASS_NAME}-flash 1s ease-out forwards;
      }
      @keyframes ${SOURCE_LINE_ACTIVE_CLASS_NAME}-flash {
        0%,
        70% {
          opacity: 1;
        }
        100% {
          opacity: 0;
        }
      }
      .${SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME} {
        position: fixed;
        left: 0;
        right: 0;
        height: 48px;
        z-index: 2147483646;
        pointer-events: none;
        opacity: 0;
      }
      /* 高亮块在视口上方：顶部弧形辉光闪一下，提示向上 */
      .${SOURCE_LINE_OFFSCREEN_HINT_TOP_CLASS_NAME} {
        top: 0;
        background: radial-gradient(
          ellipse 100% 100% at 50% 0%,
          rgba(255, 184, 0, 0.55),
          transparent 72%
        );
        animation: ${SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME}-flash 1.4s ease-out forwards;
      }
      /* 高亮块在视口下方：底部弧形辉光闪一下，提示向下 */
      .${SOURCE_LINE_OFFSCREEN_HINT_BOTTOM_CLASS_NAME} {
        bottom: 0;
        background: radial-gradient(
          ellipse 100% 100% at 50% 100%,
          rgba(255, 184, 0, 0.55),
          transparent 72%
        );
        animation: ${SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME}-flash 1.4s ease-out forwards;
      }
      @keyframes ${SOURCE_LINE_OFFSCREEN_HINT_CLASS_NAME}-flash {
        0% {
          opacity: 0;
        }
        35% {
          opacity: 1;
        }
        100% {
          opacity: 0;
        }
      }
    </style>
  </head>
  <body class="${SCRIBDOWN_PAGE_CLASS_NAME}">
    <div id="${PREVIEW_SHELL_ELEMENT_ID}">
      <main class="${SCRIBDOWN_APP_CLASS_NAME}">
        <article
          id="${PREVIEW_ROOT_ELEMENT_ID}"
          class="${SCRIBDOWN_MARKDOWN_CLASS_NAME}"
          data-preview-title="${PREVIEW_TITLE}"
        ></article>
      </main>
    </div>
    <script src="${previewRuntimeScriptHref}"></script>
    <script nonce="${scriptNonce}">
${runtimeBootstrapScript}
    </script>
  </body>
</html>`;
}
