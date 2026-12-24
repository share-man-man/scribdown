import "./print-page";
import {
  findAnchorTargetElement,
  mountMarkdownToolbar,
  patchMarkdownHtml,
  resolveMarkdownPreviewThemeClass
} from "@scribdown/markdown-renderer";
import {
  type LocalePreference,
  type ThemePreference,
  setActiveLocaleFromPreference
} from "@scribdown/shared";

import {
  EXTENSION_TO_WEBVIEW_MESSAGE_TYPES,
  PREVIEW_BASE_ELEMENT_ID,
  PREVIEW_ROOT_ELEMENT_ID,
  PREVIEW_SHELL_ELEMENT_ID,
  WEBVIEW_TO_EXTENSION_MESSAGE_TYPES,
  parseExtensionToWebviewMessage,
  type VscodePreviewRuntimeBootstrapOptions,
  type WebviewToExtensionMessage
} from "../protocol/messages";
import { createCursorHighlightController } from "./cursor-highlight";
import { bindPreviewLinkInterceptor } from "./link-interceptor";
import { resolvePreviewScroller, scrollHeadingIntoViewSmoothly } from "./scroller";
import {
  createSourceLineAnchorIndex,
  findAnchorElementForLine,
  resolveTopSourceLine,
  scrollPreviewToSourceLine
} from "./source-line-anchors";

export type { VscodePreviewRuntimeBootstrapOptions };

/**
 * VS Code Webview API 的最小能力声明。
 */
interface VscodeWebviewApi {
  postMessage(message: WebviewToExtensionMessage): void;
}

/**
 * 在 VS Code Webview 环境中挂载消息桥、工具栏、链接拦截、光标高亮与双向滚动同步。
 * @param options 运行时初始化参数（宿主系统语言与显式语言偏好）。
 */
export function bootstrapVscodePreviewRuntime(options: VscodePreviewRuntimeBootstrapOptions): void {
  // 关键步骤：显式偏好优先于 VS Code 系统语言，与扩展宿主 renderMarkdown 的规则一致。
  setActiveLocaleFromPreference(options.localePreference, options.locale);

  // 全局对象上的 VS Code API 获取函数。
  const acquireVsCodeApiFunction = (globalThis as { acquireVsCodeApi?: () => VscodeWebviewApi })
    .acquireVsCodeApi;

  if (typeof acquireVsCodeApiFunction !== "function") {
    return;
  }

  // VS Code Webview 提供的消息 API。
  const vscodeApi = acquireVsCodeApiFunction();
  // 预览内容根节点。
  const previewRootElement = document.getElementById(PREVIEW_ROOT_ELEMENT_ID);
  // 预览 base 标签节点。
  const previewBaseElement = document.getElementById(
    PREVIEW_BASE_ELEMENT_ID
  ) as HTMLBaseElement | null;
  // 预览满宽外壳节点，浮动工具栏与目录侧栏的挂载点。
  const previewShellElement = document.getElementById(PREVIEW_SHELL_ELEMENT_ID);

  if (!previewRootElement || !previewBaseElement || !previewShellElement) {
    return;
  }

  /** 当前显示的成功渲染版本；错误占位页没有可导出的正文。 */
  let displayedRenderId: number | undefined;
  /** 当前生效的语言偏好，在正文变化后重建菜单时也要保留。 */
  let localePreference: LocalePreference = options.localePreference;
  /** 当前面板内用户选中的主题偏好，在正文实时编辑重挂载菜单时保持不变。 */
  let themePreference: ThemePreference | undefined;
  /** 宿主回执负责结束准备状态，重复点击或重挂载菜单共用同一请求。 */
  let pendingExport: Promise<void> | undefined;
  /** 正在等待打印页打开的菜单操作。 */
  let finishExport: (() => void) | undefined;

  /**
   * 把当前工具栏选择交给 VS Code 扩展宿主持久化到用户设置。
   * @param preference 用户在工具栏中选中的语言偏好。
   */
  const handleLocaleChange = (preference: LocalePreference): void => {
    vscodeApi.postMessage({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference,
      localePreference: preference
    });
  };

  /**
   * 请求宿主在浏览器打开当前文档的打印页。
   * @param density 正文的间距百分比。
   * @returns 宿主完成本轮导出请求后 resolve 的 Promise。
   */
  const requestExport = (density: number): Promise<void> => {
    pendingExport ??= new Promise<void>((resolve) => {
      finishExport = resolve;
      vscodeApi.postMessage({
        type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf,
        renderId: displayedRenderId,
        density,
        // 在用户点击时取 Webview 中生效的主题，独立浏览器的系统偏好可能与它不同。
        themeClassName: resolveMarkdownPreviewThemeClass(previewRootElement.ownerDocument)
      });
    });
    return pendingExport;
  };

  /** 内容或语言变化时用同一组宿主回调更新预览菜单。 */
  const mountToolbar = (): void => {
    mountMarkdownToolbar(previewShellElement, {
      scrollToHeading: scrollHeadingIntoViewSmoothly,
      onLocaleChange: handleLocaleChange,
      onExportPdf: displayedRenderId === undefined ? undefined : requestExport,
      localePreference,
      hostLocale: options.locale,
      themePreference,
      onThemeChange: (preference) => {
        themePreference = preference;
      }
    });
  };

  // 关键步骤：捕获阶段统一拦截链接（锚点平滑滚动、危险 scheme 屏蔽、其余交宿主路由）。
  bindPreviewLinkInterceptor(previewShellElement, (href) => {
    vscodeApi.postMessage({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewOpenLink,
      href
    });
  });

  // 滚动上报的 rAF 节流句柄，0 表示当前无待处理帧。
  let scrollReportFrameHandle = 0;
  // 程序化滚动后的实际纵向位置，用于跳过自身触发的 scroll 回声；undefined 表示无待跳过回声。
  let suppressedScrollY: number | undefined;
  // 源码行锚点索引，缓存锚点测量结果。
  const anchorIndex = createSourceLineAnchorIndex(previewRootElement);
  // 光标定位高亮浮层及视口外方向提示控制器。
  const cursorHighlight = createCursorHighlightController();

  // 内容尺寸变化（重渲染外的图片/字体加载、窗口缩放等）会改变锚点偏移，使缓存失效。
  const previewResizeObserver = new ResizeObserver(() => {
    anchorIndex.invalidate();
    // 内容尺寸变化会改变目标元素位置，同步重新定位高亮浮层。
    cursorHighlight.reposition();
  });
  previewResizeObserver.observe(previewRootElement);

  window.addEventListener("message", (event) => {
    // 经统一协议校验并收窄后的宿主消息。
    const message = parseExtensionToWebviewMessage(event.data);

    if (!message) {
      return;
    }

    switch (message.type) {
      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent: {
        previewBaseElement.setAttribute("href", message.baseHref);
        // 关键步骤：统一复用 patchMarkdownHtml 完成游离容器首次 hydrate、morphdom 增量合并与二次幂等 hydrate，
        // 并注入宿主平滑滚动实现以适配 webview 原生平滑降级问题；工具栏仍由调用方在外壳上独立挂载。
        patchMarkdownHtml(previewRootElement, message.renderedHtml, {
          scrollToHeading: scrollHeadingIntoViewSmoothly
        });
        displayedRenderId = message.renderId;
        mountToolbar();
        // 关键步骤：重渲染替换了 DOM，锚点缓存立即失效，旧高亮目标引用同步清空。
        anchorIndex.invalidate();
        cursorHighlight.clearActiveTarget();
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewLocalePreference: {
        // 关键步骤：设置面板或工具栏写入的新偏好会回传 Webview，使当前预览无需重新打开。
        localePreference = message.localePreference;
        setActiveLocaleFromPreference(localePreference, options.locale);
        mountToolbar();
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.previewExportPdfFinished: {
        finishExport?.();
        finishExport = undefined;
        pendingExport = undefined;
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll: {
        // 程序化滚动后的实际位置，用于在 scroll 回声中跳过上报。
        const scrolledY = scrollPreviewToSourceLine(anchorIndex.getAnchors(), message.sourceLine);
        if (scrolledY !== undefined) {
          suppressedScrollY = scrolledY;
        }
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewCursor: {
        // 光标所在源码行对应的预览块元素。
        const targetElement = findAnchorElementForLine(
          anchorIndex.getAnchors(),
          message.sourceLine
        );
        if (!targetElement) {
          return;
        }
        // 关键步骤：光标消息只更新高亮浮层，不触发滚动；滚动统一由编辑器可视区同步驱动。
        cursorHighlight.show(targetElement);
        // 关键步骤：光标移动是显式操作，只要高亮块在视口外就闪一次方向提示。
        cursorHighlight.evaluateOffscreenHint(true);
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.clearPreviewCursor: {
        // 关键步骤：光标离开绑定文档，隐藏高亮浮层。
        cursorHighlight.hide();
        return;
      }

      case EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor: {
        // 锚点对应的目标元素（原文与解码兜底双重匹配）。
        const anchorTargetElement = findAnchorTargetElement(document, message.anchorId);
        // 关键步骤：跨文件链接打开新文档后按锚点定位章节；未命中时保持默认位置。
        anchorTargetElement?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  });

  // 关键步骤：正文在 .scribdown-content-scroll 内部滚动，scroll 事件不冒泡，
  // 故用「捕获阶段」在 window 上监听，可同时捕获到内部滚动容器派发的 scroll。
  window.addEventListener(
    "scroll",
    () => {
      // 关键步骤：用 rAF 节流，避免每个 scroll 事件都重新测量锚点。
      if (scrollReportFrameHandle !== 0) {
        return;
      }

      scrollReportFrameHandle = window.requestAnimationFrame(() => {
        scrollReportFrameHandle = 0;

        // 当前滚动容器视口顶部的纵向滚动量。
        const currentScrollTop = resolvePreviewScroller().scrollTop;
        // 当前 scroll 事件是否为程序化滚动自身触发的回声。
        const isProgrammaticEcho =
          suppressedScrollY !== undefined && Math.abs(currentScrollTop - suppressedScrollY) < 1;

        // 关键步骤：滚动可能让高亮块移出视口，在「进入视口外/方向翻转」时闪一次方向提示。
        cursorHighlight.evaluateOffscreenHint(false);

        // 关键步骤：跳过程序化滚动自身触发的 scroll 回声，避免无谓的往返消息。
        if (isProgrammaticEcho) {
          suppressedScrollY = undefined;
          return;
        }

        // 当前预览视口顶部对应的源码行号（可能为小数）。
        const topSourceLine = resolveTopSourceLine(anchorIndex.getAnchors());

        vscodeApi.postMessage({
          type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewScrollChanged,
          sourceLine: topSourceLine
        });
      });
    },
    { passive: true, capture: true }
  );

  vscodeApi.postMessage({ type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewReady });
}
