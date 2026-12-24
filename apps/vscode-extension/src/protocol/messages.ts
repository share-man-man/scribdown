import {
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  type LocalePreference,
  type MarkdownPreviewThemeClassName,
  isLocalePreference,
  normalizeContentDensity
} from "@scribdown/shared";

/**
 * Webview 预览根节点 ID。
 */
export const PREVIEW_ROOT_ELEMENT_ID = "scribdown-preview-root";

/**
 * Webview base 标签 ID。
 */
export const PREVIEW_BASE_ELEMENT_ID = "scribdown-preview-base";

/**
 * Webview 预览外壳节点 ID：包裹 `<main>` 的满宽容器，作为浮动工具栏与目录侧栏的挂载点。
 * 关键步骤：与浏览器扩展挂在 `<body>` 上保持一致的 DOM 结构——宿主满宽且无内边距，
 * 目录折叠时侧栏可贴住视口左缘完全收起，避免挂在带边框/居中/内边距的 `.scribdown-markdown` 上漏出一截。
 */
export const PREVIEW_SHELL_ELEMENT_ID = "scribdown-preview-shell";

/**
 * Webview 全局运行时变量名，需与 `tsup.config.ts` 中 esbuild IIFE `globalName` 保持一致。
 */
export const WEBVIEW_RUNTIME_GLOBAL_NAME = "ScribdownPreviewRuntime";

/**
 * Webview -> Extension 消息类型常量表（单一真源，避免宿主与前端各自硬编码或经 HTML 透传）。
 */
export const WEBVIEW_TO_EXTENSION_MESSAGE_TYPES = {
  /** 预览运行时已就绪。 */
  previewReady: "preview-ready",
  /** 预览视口滚动位置变化。 */
  previewScrollChanged: "preview-scroll-changed",
  /** 请求打开预览内点击的链接。 */
  previewOpenLink: "preview-open-link",
  /** 请求在独立浏览器页导出当前文档为 PDF。 */
  previewExportPdf: "preview-export-pdf",
  /** 用户在工具栏中选择界面语言偏好。 */
  previewSetLocalePreference: "preview-set-locale-preference"
} as const;

/**
 * Extension -> Webview 消息类型常量表（单一真源）。
 */
export const EXTENSION_TO_WEBVIEW_MESSAGE_TYPES = {
  /** 下发最新渲染后的 HTML 与资源 base 地址。 */
  renderContent: "render-content",
  /** 按源码行号设置预览滚动位置。 */
  setPreviewScroll: "set-preview-scroll",
  /** 按源码行号高亮光标所在预览块。 */
  setPreviewCursor: "set-preview-cursor",
  /** 清除光标定位高亮。 */
  clearPreviewCursor: "clear-preview-cursor",
  /** 按锚点 id 滚动预览到对应标题（跨文件链接 `#fragment` 定位）。 */
  scrollPreviewToAnchor: "scroll-preview-to-anchor",
  /** 同步最新界面语言偏好。 */
  setPreviewLocalePreference: "set-preview-locale-preference",
  /** 宿主已完成本轮 PDF 导出请求，允许菜单重新触发。 */
  previewExportPdfFinished: "preview-export-pdf-finished"
} as const;

/**
 * VS Code Webview 侧运行时启动入参。
 * 仅传递与本次宿主会话相关的动态字段，固定节点 ID 与消息类型统一由协议模块提供。
 */
export interface VscodePreviewRuntimeBootstrapOptions {
  /** 宿主（VS Code）界面语言标签。 */
  locale: string;
  /** 宿主全局保存的显式语言偏好。 */
  localePreference: LocalePreference;
}

/**
 * Webview 发送给 Extension 的全部合法消息联合类型。
 */
export type WebviewToExtensionMessage =
  | { type: typeof WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewReady }
  | {
      type: typeof WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewScrollChanged;
      /** 当前预览视口顶部对应的源码行号（1-based，可能为小数）。 */
      sourceLine: number;
    }
  | {
      type: typeof WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewOpenLink;
      /** 链接原始 href 文本（未经 base 解析）。 */
      href: string;
    }
  | {
      type: typeof WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf;
      /** 点击导出时预览正在显示的渲染序号。 */
      renderId?: number;
      /** 当前正文的排版紧凑度百分比。 */
      density?: number;
      /** 当前预览生效的明暗主题类名。 */
      themeClassName?: MarkdownPreviewThemeClassName;
    }
  | {
      type: typeof WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference;
      /** 用户在工具栏中选择的语言偏好。 */
      localePreference: LocalePreference;
    };

/**
 * Extension 发送给 Webview 的全部合法消息联合类型。
 */
export type ExtensionToWebviewMessage =
  | {
      type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent;
      /** 渲染成功时的递增序号；错误占位页不携带序号。 */
      renderId?: number;
      /** 经过安全清洗的正文 HTML 字符串。 */
      renderedHtml: string;
      /** 当前文档目录在 Webview 中的 base href。 */
      baseHref: string;
    }
  | {
      type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll;
      /** 编辑器顶部可视行对应的源码行号（1-based）。 */
      sourceLine: number;
    }
  | {
      type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewCursor;
      /** 编辑器光标所在源码行号（1-based）。 */
      sourceLine: number;
    }
  | { type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.clearPreviewCursor }
  | {
      type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor;
      /** 目标标题锚点 id（已解码）。 */
      anchorId: string;
    }
  | {
      type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewLocalePreference;
      /** 最新界面语言偏好。 */
      localePreference: LocalePreference;
    }
  | { type: typeof EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.previewExportPdfFinished };

/**
 * 判断值是否为预览支持的明暗主题类名。
 * @param value 待校验的原始值。
 * @returns 值为受支持的主题类名时返回 true。
 */
function isPreviewThemeClassName(value: unknown): value is MarkdownPreviewThemeClassName {
  return value === SCRIBDOWN_THEME_DARK_CLASS_NAME || value === SCRIBDOWN_THEME_LIGHT_CLASS_NAME;
}

/**
 * 校验并解析 Webview 发往 Extension 的原始消息。
 * @param message 原始未知消息对象。
 * @returns 类型收窄后的消息对象；不合法或未知类型返回 undefined。
 */
export function parseWebviewToExtensionMessage(
  message: unknown
): WebviewToExtensionMessage | undefined {
  if (!message || typeof message !== "object") {
    return undefined;
  }

  /** 原始消息记录对象。 */
  const record = message as Record<string, unknown>;
  /** 消息类型字段。 */
  const type = record.type;

  switch (type) {
    case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewReady:
      return { type };

    case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewScrollChanged: {
      /** 预览上报的顶部源码行号，缺失或非法时回落到第 1 行。 */
      const sourceLine =
        typeof record.sourceLine === "number" && Number.isFinite(record.sourceLine)
          ? record.sourceLine
          : 1;
      return { type, sourceLine };
    }

    case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewOpenLink: {
      if (typeof record.href !== "string" || !record.href) {
        return undefined;
      }
      return { type, href: record.href };
    }

    case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf: {
      /** 原始紧凑度字段，只接受共享滑块允许的合法步进值。 */
      const rawDensity = record.density;
      /** 校验后的紧凑度百分比。 */
      const density =
        typeof rawDensity === "number" && normalizeContentDensity(rawDensity) === rawDensity
          ? rawDensity
          : undefined;
      /** 校验后的明暗主题类名。 */
      const themeClassName = isPreviewThemeClassName(record.themeClassName)
        ? record.themeClassName
        : undefined;
      /** 校验后的渲染版本号。 */
      const renderId = typeof record.renderId === "number" ? record.renderId : undefined;
      return { type, renderId, density, themeClassName };
    }

    case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference: {
      if (!isLocalePreference(record.localePreference)) {
        return undefined;
      }
      return { type, localePreference: record.localePreference };
    }

    default:
      return undefined;
  }
}

/**
 * 校验并解析 Extension 发往 Webview 的原始消息。
 * @param message 原始未知消息对象。
 * @returns 类型收窄后的消息对象；不合法或未知类型返回 undefined。
 */
export function parseExtensionToWebviewMessage(
  message: unknown
): ExtensionToWebviewMessage | undefined {
  if (!message || typeof message !== "object") {
    return undefined;
  }

  /** 原始消息记录对象。 */
  const record = message as Record<string, unknown>;
  /** 消息类型字段。 */
  const type = record.type;

  switch (type) {
    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent: {
      /** 渲染版本号，错误占位页可省略。 */
      const renderId = typeof record.renderId === "number" ? record.renderId : undefined;
      /** 正文 HTML 内容。 */
      const renderedHtml = typeof record.renderedHtml === "string" ? record.renderedHtml : "";
      /** 文档目录 base 地址。 */
      const baseHref = typeof record.baseHref === "string" ? record.baseHref : "";
      return { type, renderId, renderedHtml, baseHref };
    }

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll: {
      if (typeof record.sourceLine !== "number" || !Number.isFinite(record.sourceLine)) {
        return undefined;
      }
      return { type, sourceLine: record.sourceLine };
    }

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewCursor: {
      if (typeof record.sourceLine !== "number" || !Number.isFinite(record.sourceLine)) {
        return undefined;
      }
      return { type, sourceLine: record.sourceLine };
    }

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.clearPreviewCursor:
      return { type };

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor: {
      if (typeof record.anchorId !== "string" || !record.anchorId) {
        return undefined;
      }
      return { type, anchorId: record.anchorId };
    }

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewLocalePreference: {
      if (!isLocalePreference(record.localePreference)) {
        return undefined;
      }
      return { type, localePreference: record.localePreference };
    }

    case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.previewExportPdfFinished:
      return { type };

    default:
      return undefined;
  }
}
