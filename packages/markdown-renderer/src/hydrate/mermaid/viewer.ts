/** Mermaid 全屏宿主：复用通用 DocumentDialogHost 管理对话框生命周期，图表由统一渲染器创建。 */
import {
  MERMAID_VIEWER_DIALOG_CLASS_NAME,
  MERMAID_VIEWER_CLOSE_BUTTON_CLASS_NAME,
  MERMAID_VIEWER_CANVAS_CLASS_NAME,
  MERMAID_CANVAS_CLASS_NAME,
  t
} from "@scribdown/shared";

import { createDocumentDialogHost, type DocumentDialogHost } from "../../shared/dialog-host";
import { VIEWER_CLOSE_ICON_SVG } from "../../shared/viewer-controls";
import { createMarkdownMermaidRenderer, type MarkdownMermaidRenderer } from "./renderer";

/** 全屏宿主只保留自己的对话框宿主与当前图表实例，不与正文同步状态。 */
interface MermaidViewerHost {
  /** 托管 `<dialog>` 生命周期的通用宿主。 */
  dialogHost: DocumentDialogHost;
  /** 本次打开时创建的独立图表实例。 */
  renderer?: MarkdownMermaidRenderer;
}

/** 每个文档复用一个对话框壳层，每次打开重新创建默认状态的图表实例。 */
const hosts = new WeakMap<Document, MermaidViewerHost>();

/**
 * 打开独立的全屏图表实例。
 * @param ownerDocument 宿主文档。
 * @param svgSource 当前图表的 SVG 内容。
 * @param markdownSource 完整 Markdown 原文。
 */
function openMarkdownMermaidViewer(
  ownerDocument: Document,
  svgSource: string,
  markdownSource: string
): void {
  /** 全屏宿主壳层。 */
  const host = getViewerHost(ownerDocument);
  host.renderer?.destroy();
  host.renderer = createMarkdownMermaidRenderer(
    ownerDocument,
    markdownSource,
    {
      actionLabel: t("mermaid.close"),
      actionIcon: VIEWER_CLOSE_ICON_SVG,
      actionClassNames: [MERMAID_VIEWER_CLOSE_BUTTON_CLASS_NAME],
      actionAvailableWhileLoading: true,
      onAction: () => host.dialogHost.close()
    },
    svgSource
  );
  // 保留全屏画布的场景样式与定位入口；交互类名由统一渲染器管理。
  host.renderer.element
    .querySelector(`.${MERMAID_CANVAS_CLASS_NAME}`)
    ?.classList.add(MERMAID_VIEWER_CANVAS_CLASS_NAME);
  host.dialogHost.dialogElement.append(host.renderer.element);
  host.dialogHost.open(host.renderer.element);
  // 关键步骤：showModal 后布局已可测量，统一渲染器按实际容器尺寸重新适配。
  host.renderer.refresh();
}

/**
 * 获取或创建轻量对话框宿主。
 * @param ownerDocument 当前文档。
 * @returns 全屏宿主。
 */
function getViewerHost(ownerDocument: Document): MermaidViewerHost {
  /** 已存在的宿主。 */
  const existing = hosts.get(ownerDocument);
  if (existing) {
    return existing;
  }

  /** 与该对话框对应的宿主状态。 */
  const host: MermaidViewerHost = {
    dialogHost: createDocumentDialogHost(ownerDocument, {
      className: MERMAID_VIEWER_DIALOG_CLASS_NAME,
      ariaLabel: t("mermaid.fullscreen"),
      onClose: () => disposeViewerRenderer(host)
    })
  };
  hosts.set(ownerDocument, host);
  return host;
}

/**
 * 断开图表观察器并清理 DOM。
 * @param host 当前全屏宿主。
 */
function disposeViewerRenderer(host: MermaidViewerHost): void {
  host.renderer?.destroy();
  host.renderer = undefined;
}

export { openMarkdownMermaidViewer };
