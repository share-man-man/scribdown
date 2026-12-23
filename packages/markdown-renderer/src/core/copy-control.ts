/**
 * Markdown 内容复制控件：统一复制图标、剪贴板兼容逻辑与成功反馈。
 */

import {
  CRAYON_DOT_CLASS_NAME,
  FRAME_PENCIL_COMPACT_CLASS_NAME,
  MARKDOWN_SOURCE_DATA_ATTRIBUTE,
  CONTENT_COPY_BUTTON_CLASS_NAME,
  CONTENT_COPY_ICON_CHECK_CLASS_NAME,
  CONTENT_COPY_ICON_CLASS_NAME,
  CONTENT_COPY_ICON_COPY_CLASS_NAME,
  t
} from "@scribdown/shared";

// 复制成功状态恢复延迟，单位毫秒。
const CONTENT_COPY_RESTORE_DELAY_MS = 1600;

/**
 * 创建通用内容复制按钮。
 * 图标由 ui-handdrawn 的单色手绘 SVG 资产经 CSS mask 渲染，不内联硬编码路径。
 * @param ownerDocument 当前内容所属 document。
 * @param ariaLabel 默认可访问名称。
 * @returns 已配置图标与类型的按钮。
 */
function createMarkdownCopyButton(
  ownerDocument: Document,
  ariaLabel: string = t("content.copy")
): HTMLButtonElement {
  // 复制按钮。
  const buttonElement = ownerDocument.createElement("button");
  // 默认复制手绘图标占位。
  const copyIconElement = createMarkdownCopyIcon(ownerDocument, CONTENT_COPY_ICON_COPY_CLASS_NAME);
  // 复制成功手绘对勾图标占位。
  const checkIconElement = createMarkdownCopyIcon(
    ownerDocument,
    CONTENT_COPY_ICON_CHECK_CLASS_NAME
  );

  buttonElement.type = "button";
  buttonElement.className = `${CONTENT_COPY_BUTTON_CLASS_NAME} ${FRAME_PENCIL_COMPACT_CLASS_NAME} ${CRAYON_DOT_CLASS_NAME}`;
  buttonElement.setAttribute("aria-label", ariaLabel);
  buttonElement.append(copyIconElement, checkIconElement);
  return buttonElement;
}

/**
 * 创建复制按钮内的手绘图标占位元素，由 CSS mask 注入对应单色 SVG 资产。
 * @param ownerDocument 当前内容所属 document。
 * @param modifierClassName 图标状态修饰类名。
 * @returns 图标 span 元素。
 */
function createMarkdownCopyIcon(
  ownerDocument: Document,
  modifierClassName: string
): HTMLSpanElement {
  // 图标占位节点。
  const iconElement = ownerDocument.createElement("span");
  iconElement.className = `${CONTENT_COPY_ICON_CLASS_NAME} ${modifierClassName}`;
  iconElement.setAttribute("aria-hidden", "true");
  return iconElement;
}

/**
 * 复制文本，并在成功时短暂切换按钮状态。
 * @param buttonElement 触发复制的按钮。
 * @param text 待复制文本。
 * @param defaultAriaLabel 成功反馈结束后恢复的可访问名称。
 * @returns 是否复制成功。
 */
async function copyMarkdownTextWithFeedback(
  buttonElement: HTMLButtonElement,
  text: string,
  defaultAriaLabel: string = t("content.copy")
): Promise<boolean> {
  // 剪贴板写入结果。
  const isSucceeded = await writeMarkdownTextToClipboard(buttonElement.ownerDocument, text);
  if (!isSucceeded) {
    return false;
  }

  buttonElement.dataset.scribdownCopied = "true";
  buttonElement.setAttribute("aria-label", t("content.copied"));

  // 按钮所属窗口，用于隔离 iframe / Webview 的定时器环境。
  const ownerWindow = buttonElement.ownerDocument.defaultView;
  ownerWindow?.setTimeout(() => {
    delete buttonElement.dataset.scribdownCopied;
    buttonElement.setAttribute("aria-label", defaultAriaLabel);
  }, CONTENT_COPY_RESTORE_DELAY_MS);
  return true;
}

/**
 * 把文本写入剪贴板，兼容不支持 Clipboard API 的宿主。
 * @param ownerDocument 当前内容所属 document。
 * @param text 待复制文本。
 * @returns 是否复制成功。
 */
async function writeMarkdownTextToClipboard(
  ownerDocument: Document,
  text: string
): Promise<boolean> {
  // 当前 document 对应的 navigator。
  const ownerNavigator = ownerDocument.defaultView?.navigator;
  if (ownerNavigator?.clipboard?.writeText) {
    try {
      await ownerNavigator.clipboard.writeText(text);
      return true;
    } catch {
      // 非安全上下文可能拒绝 Clipboard API，继续使用 execCommand 兜底。
    }
  }

  // 临时 textarea，用于兼容旧浏览器与部分 Webview。
  const fallbackTextarea = ownerDocument.createElement("textarea");
  fallbackTextarea.value = text;
  fallbackTextarea.setAttribute("readonly", "");
  fallbackTextarea.style.position = "fixed";
  fallbackTextarea.style.opacity = "0";
  fallbackTextarea.style.pointerEvents = "none";
  ownerDocument.body.append(fallbackTextarea);
  fallbackTextarea.select();

  // execCommand 的布尔返回值表示宿主是否接受复制命令。
  const isSucceeded = ownerDocument.execCommand("copy");
  fallbackTextarea.remove();
  return isSucceeded;
}

export { copyMarkdownTextWithFeedback, createMarkdownCopyButton };

/**
 * 读取安全编码的 Markdown 原文属性。
 * @param element 保存源码的元素。
 * @returns 解码后的原文；外部 HTML 中无效的编码返回 undefined。
 */
export function readMarkdownSource(element: Element): string | undefined {
  /** 编码后的原文，可能由原生 HTML 提供。 */
  const encodedSource = element.getAttribute(MARKDOWN_SOURCE_DATA_ATTRIBUTE);
  if (encodedSource === null) {
    return undefined;
  }
  try {
    return decodeURIComponent(encodedSource);
  } catch {
    return undefined;
  }
}
