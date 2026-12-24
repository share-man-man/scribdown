/**
 * 图片全图查看器：每个 document 复用一个基于 {@link createDocumentDialogHost} 的模态查看器，
 * 并通过 {@link createPanZoomController} 复用统一的拖拽平移、锚点缩放与键盘操作能力。
 */

import {
  CHROME_BAR_CLASS_NAME,
  FRAME_PENCIL_COMPACT_CLASS_NAME,
  IMAGE_VIEWER_BUTTON_CLASS_NAME,
  IMAGE_VIEWER_CAPTION_CLASS_NAME,
  IMAGE_VIEWER_CAPTION_GROUP_CLASS_NAME,
  IMAGE_VIEWER_CHROME_CLASS_NAME,
  IMAGE_VIEWER_CLOSE_BUTTON_CLASS_NAME,
  IMAGE_VIEWER_CONTROLS_CLASS_NAME,
  IMAGE_VIEWER_DIALOG_CLASS_NAME,
  IMAGE_VIEWER_DRAGGING_CLASS_NAME,
  IMAGE_VIEWER_HINT_CLASS_NAME,
  IMAGE_VIEWER_IMAGE_CLASS_NAME,
  IMAGE_VIEWER_VIEWPORT_CLASS_NAME,
  IMAGE_VIEWER_ZOOMED_CLASS_NAME,
  IMAGE_VIEWER_ZOOM_VALUE_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  t
} from "@scribdown/shared";

import { createDocumentDialogHost, type DocumentDialogHost } from "../../shared/dialog-host";
import { createPanZoomController, type PanZoomController } from "../../shared/pan-zoom-controller";
import {
  createMarkdownViewerControlButton,
  createMarkdownViewerZoomControls,
  VIEWER_CLOSE_ICON_SVG,
  VIEWER_RESET_ZOOM_ICON_SVG
} from "../../shared/viewer-controls";
import {
  IMAGE_VIEWER_MAX_FIT_UPSCALE,
  VIEWER_FULLSCREEN_FIT_RATIO,
  VIEWER_MAX_ZOOM,
  VIEWER_MIN_ZOOM,
  getMarkdownViewerFitScale,
  readMarkdownViewerContentSize
} from "../../shared/viewer-shared";

/** 图片查看器固定的缩放倍率上下界。 */
const IMAGE_VIEWER_ZOOM_BOUNDS = {
  min: VIEWER_MIN_ZOOM,
  max: VIEWER_MAX_ZOOM
} as const;

/**
 * 图片全图查看器的运行时状态。
 */
interface MarkdownImageViewerState {
  /** 图片说明文字节点。 */
  captionElement: HTMLElement;
  /** 托管模态 `<dialog>` 的通用宿主。 */
  dialogHost: DocumentDialogHost;
  /** 展示中的全屏图片元素。 */
  imageElement: HTMLImageElement;
  /** 当前展示图片的原始高度。 */
  naturalHeight: number;
  /** 当前展示图片的原始宽度。 */
  naturalWidth: number;
  /** 通用平移与锚点缩放控制器。 */
  panZoom: PanZoomController;
  /** 触发打开查看器的正文图片，关闭时用于交还焦点。 */
  sourceImageElement?: HTMLImageElement;
  /** 图片滚动视口节点。 */
  viewportElement: HTMLElement;
}

/** 每个 document 复用一个图片查看器实例。 */
const imageViewerStateByDocument = new WeakMap<Document, MarkdownImageViewerState>();

/**
 * 给图片绑定全图查看入口。
 * @param imageElement 待绑定的图片元素。
 */
function bindMarkdownImageViewer(imageElement: HTMLImageElement): void {
  /** 图片外层链接元素，存在时保留原始链接行为。 */
  const linkElement = imageElement.closest("a[href]");
  if (linkElement) {
    return;
  }

  imageElement.setAttribute("role", "button");
  imageElement.setAttribute("tabindex", "0");
  imageElement.setAttribute("aria-label", createMarkdownImageViewerAriaLabel(imageElement));
  imageElement.addEventListener("click", handleMarkdownImageViewerOpenClick);
  imageElement.addEventListener("keydown", handleMarkdownImageViewerOpenKeyDown);
}

/**
 * 处理图片点击打开全图查看器。
 * @param event 图片点击事件。
 */
function handleMarkdownImageViewerOpenClick(event: MouseEvent): void {
  /** 被点击的图片元素。 */
  const imageElement = event.currentTarget as HTMLImageElement;
  if (!canOpenMarkdownImageViewer(imageElement)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  openMarkdownImageViewer(imageElement);
}

/**
 * 处理图片键盘打开全图查看器。
 * @param event 图片键盘事件。
 */
function handleMarkdownImageViewerOpenKeyDown(event: KeyboardEvent): void {
  /** 当前按键是否是打开操作。 */
  const isOpenKey = event.key === "Enter" || event.key === " ";
  /** 当前聚焦的图片元素。 */
  const imageElement = event.currentTarget as HTMLImageElement;
  if (!isOpenKey || !canOpenMarkdownImageViewer(imageElement)) {
    return;
  }

  event.preventDefault();
  openMarkdownImageViewer(imageElement);
}

/**
 * 判断图片是否可以进入全图查看。
 * @param imageElement 待判断的图片元素。
 * @returns 图片是否已经加载成功且存在有效来源。
 */
function canOpenMarkdownImageViewer(imageElement: HTMLImageElement): boolean {
  /** 图片可展示来源。 */
  const imageSource = getMarkdownImageSource(imageElement);
  return (
    imageSource.length > 0 &&
    imageElement.complete &&
    imageElement.naturalWidth > 0 &&
    imageElement.naturalHeight > 0
  );
}

/**
 * 打开图片全图查看器。
 * @param sourceImageElement 触发查看的原始图片元素。
 */
function openMarkdownImageViewer(sourceImageElement: HTMLImageElement): void {
  /** 图片可展示来源。 */
  const imageSource = getMarkdownImageSource(sourceImageElement);
  if (imageSource.length === 0) {
    return;
  }

  /** 原始图片所在 document。 */
  const ownerDocument = sourceImageElement.ownerDocument;
  /** 当前 document 对应的查看器状态。 */
  const viewerState = getOrCreateMarkdownImageViewerState(ownerDocument);
  /** 原始图片可访问名称。 */
  const imageLabel = createMarkdownImageViewerCaption(sourceImageElement, imageSource);

  viewerState.sourceImageElement = sourceImageElement;
  viewerState.naturalWidth = sourceImageElement.naturalWidth;
  viewerState.naturalHeight = sourceImageElement.naturalHeight;
  viewerState.imageElement.src = imageSource;
  viewerState.imageElement.alt = sourceImageElement.alt;
  viewerState.captionElement.textContent = imageLabel;
  viewerState.dialogHost.dialogElement.setAttribute(
    "aria-label",
    createMarkdownImageViewerAriaLabel(sourceImageElement)
  );
  viewerState.panZoom.resetState();

  viewerState.dialogHost.open();
  requestMarkdownImageViewerLayout(viewerState);
}

/**
 * 获取或创建当前 document 的图片查看器。
 * @param ownerDocument 图片所在 document。
 * @returns 当前 document 可复用的查看器状态。
 */
function getOrCreateMarkdownImageViewerState(ownerDocument: Document): MarkdownImageViewerState {
  /** 已创建的查看器状态。 */
  const existingViewerState = imageViewerStateByDocument.get(ownerDocument);
  if (existingViewerState) {
    return existingViewerState;
  }

  /** 新创建的查看器状态。 */
  const createdViewerState = createMarkdownImageViewerState(ownerDocument);
  imageViewerStateByDocument.set(ownerDocument, createdViewerState);
  return createdViewerState;
}

/**
 * 创建图片查看器 DOM、通用 dialog 宿主与平移缩放控制器。
 * @param ownerDocument 图片所在 document。
 * @returns 图片查看器状态。
 */
function createMarkdownImageViewerState(ownerDocument: Document): MarkdownImageViewerState {
  /** 图片查看器顶部区域。 */
  const chromeElement = ownerDocument.createElement("div");
  /** 图片查看器标题分组（caption + hint）。 */
  const captionGroupElement = ownerDocument.createElement("div");
  /** 图片查看器说明文字。 */
  const captionElement = ownerDocument.createElement("p");
  /** 图片查看器快捷键提示。 */
  const hintElement = ownerDocument.createElement("p");
  /** 图片查看器按钮区域。 */
  const controlsElement = ownerDocument.createElement("div");
  /** 共用缩放按钮组及子节点（套用统一紧凑铅笔圆角边框）。 */
  const {
    groupElement: zoomGroupElement,
    zoomOutButtonElement,
    zoomValueElement,
    zoomInButtonElement
  } = createMarkdownViewerZoomControls(
    ownerDocument,
    {
      group: t("image.zoomControls"),
      zoomOut: t("image.zoomOut"),
      zoomIn: t("image.zoomIn")
    },
    [FRAME_PENCIL_COMPACT_CLASS_NAME],
    [IMAGE_VIEWER_BUTTON_CLASS_NAME],
    [IMAGE_VIEWER_ZOOM_VALUE_CLASS_NAME]
  );
  /** 重置缩放按钮（套用统一紧凑铅笔圆角边框）。 */
  const resetButtonElement = createMarkdownViewerControlButton(
    ownerDocument,
    t("image.zoomReset"),
    VIEWER_RESET_ZOOM_ICON_SVG,
    [IMAGE_VIEWER_BUTTON_CLASS_NAME, FRAME_PENCIL_COMPACT_CLASS_NAME]
  );
  /** 关闭按钮（套用统一紧凑铅笔圆角边框与手绘钢笔关闭图标）。 */
  const closeButtonElement = createMarkdownViewerControlButton(
    ownerDocument,
    t("image.close"),
    VIEWER_CLOSE_ICON_SVG,
    [
      IMAGE_VIEWER_BUTTON_CLASS_NAME,
      IMAGE_VIEWER_CLOSE_BUTTON_CLASS_NAME,
      FRAME_PENCIL_COMPACT_CLASS_NAME
    ]
  );
  /** 图片滚动视口。 */
  const viewportElement = ownerDocument.createElement("div");
  /** 查看器内展示的图片。 */
  const imageElement = ownerDocument.createElement("img");

  /** 状态容器引用，供 dialog 回调与控制器闭包在初始化完成后访问完整运行时状态。 */
  const viewerStateRef: { current?: MarkdownImageViewerState } = {};

  /** 托管 `<dialog>` 生命周期的通用宿主。 */
  const dialogHost = createDocumentDialogHost(ownerDocument, {
    className: IMAGE_VIEWER_DIALOG_CLASS_NAME,
    onKeyDown: (event) => {
      viewerStateRef.current?.panZoom.handleKeyDown(event);
    },
    onClose: () => {
      if (viewerStateRef.current) {
        resetMarkdownImageViewerAfterClose(viewerStateRef.current);
      }
    }
  });

  /** 通用平移与锚点缩放控制器。 */
  const panZoom = createPanZoomController({
    viewportElement,
    contentElement: imageElement,
    stateHostElement: dialogHost.dialogElement,
    draggingClassName: IMAGE_VIEWER_DRAGGING_CLASS_NAME,
    zoomedClassName: IMAGE_VIEWER_ZOOMED_CLASS_NAME,
    controls: {
      zoomOutButton: zoomOutButtonElement,
      zoomInButton: zoomInButtonElement,
      resetButton: resetButtonElement,
      zoomValueElement
    },
    getZoomBounds: () => IMAGE_VIEWER_ZOOM_BOUNDS,
    shouldZoomWheel: (event) => event.ctrlKey || event.metaKey,
    shouldPreserveFocalPoint: () => dialogHost.isOpen(),
    onApplySize: (zoomValue) => {
      if (viewerStateRef.current) {
        updateMarkdownImageViewerImageSize(viewerStateRef.current, zoomValue);
      }
    }
  });

  /** 图片全图查看器完整运行时状态。 */
  const viewerState: MarkdownImageViewerState = {
    captionElement,
    dialogHost,
    imageElement,
    naturalHeight: 1,
    naturalWidth: 1,
    panZoom,
    viewportElement
  };
  viewerStateRef.current = viewerState;

  chromeElement.className = `${IMAGE_VIEWER_CHROME_CLASS_NAME} ${CHROME_BAR_CLASS_NAME}`;
  captionGroupElement.className = IMAGE_VIEWER_CAPTION_GROUP_CLASS_NAME;
  captionElement.className = IMAGE_VIEWER_CAPTION_CLASS_NAME;
  hintElement.className = IMAGE_VIEWER_HINT_CLASS_NAME;
  hintElement.textContent = t("image.hint");
  controlsElement.className = IMAGE_VIEWER_CONTROLS_CLASS_NAME;
  viewportElement.classList.add(
    IMAGE_VIEWER_VIEWPORT_CLASS_NAME,
    SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME
  );
  imageElement.className = IMAGE_VIEWER_IMAGE_CLASS_NAME;
  imageElement.decoding = "async";

  controlsElement.append(zoomGroupElement, resetButtonElement, closeButtonElement);
  captionGroupElement.append(captionElement, hintElement);
  chromeElement.append(captionGroupElement, controlsElement);
  viewportElement.append(imageElement);
  dialogHost.dialogElement.append(chromeElement, viewportElement);
  ownerDocument.body.append(dialogHost.dialogElement);

  imageElement.addEventListener("load", () => {
    viewerState.naturalWidth = imageElement.naturalWidth || viewerState.naturalWidth;
    viewerState.naturalHeight = imageElement.naturalHeight || viewerState.naturalHeight;
    viewerState.panZoom.refresh();
  });
  // 阻止图片原生拖拽，避免与视口平移手势冲突。
  imageElement.addEventListener("dragstart", (event) => {
    event.preventDefault();
  });
  closeButtonElement.addEventListener("click", () => {
    dialogHost.close();
  });

  /** 当前 document 对应的 window，监听窗口尺寸变化重新适配展示尺寸。 */
  const ownerWindow = ownerDocument.defaultView;
  if (ownerWindow) {
    ownerWindow.addEventListener("resize", () => {
      if (viewerState.dialogHost.isOpen()) {
        viewerState.panZoom.refresh();
      }
    });
  }

  viewerState.panZoom.refresh();
  return viewerState;
}

/**
 * 延后一次布局计算，确保 dialog 已经进入可测量状态。
 * @param viewerState 图片查看器状态。
 */
function requestMarkdownImageViewerLayout(viewerState: MarkdownImageViewerState): void {
  /** 图片查看器所在 window。 */
  const ownerWindow = viewerState.dialogHost.dialogElement.ownerDocument.defaultView;
  if (!ownerWindow) {
    viewerState.panZoom.refresh();
    return;
  }

  ownerWindow.setTimeout(() => {
    viewerState.panZoom.refresh();
  }, 0);
}

/**
 * 根据视口和缩放比例更新查看器图片尺寸。
 * 大图按 1.0 贴满扣除极窄 padding 后的可用视口；小图等比放大至最多 2x 防止过度模糊。
 * @param viewerState 图片查看器状态。
 * @param zoomValue 当前缩放倍率。
 */
function updateMarkdownImageViewerImageSize(
  viewerState: MarkdownImageViewerState,
  zoomValue: number
): void {
  /** 扣除视口 CSS padding 后的实际可用绘制尺寸。 */
  const contentSize = readMarkdownViewerContentSize(viewerState.viewportElement);
  /** 图片原始宽度。 */
  const naturalWidth = Math.max(viewerState.naturalWidth, 1);
  /** 图片原始高度。 */
  const naturalHeight = Math.max(viewerState.naturalHeight, 1);
  /** 全屏适配比例：大图按 1.0 贴满可用视口，小图封顶在合理放大上限避免糊成马赛克。 */
  const fitScale = getMarkdownViewerFitScale({
    naturalWidth,
    naturalHeight,
    viewportWidth: contentSize.width,
    viewportHeight: contentSize.height,
    fitRatio: VIEWER_FULLSCREEN_FIT_RATIO,
    maxScale: IMAGE_VIEWER_MAX_FIT_UPSCALE
  });
  /** 向下取整避免 0.5px 向上进位在 100% 适配时触发多余滚动条。 */
  const displayWidth = Math.max(1, Math.floor(naturalWidth * fitScale * zoomValue));
  /** 缩放后的展示高度。 */
  const displayHeight = Math.max(1, Math.floor(naturalHeight * fitScale * zoomValue));

  viewerState.imageElement.style.width = `${displayWidth}px`;
  viewerState.imageElement.style.height = `${displayHeight}px`;
}

/**
 * 复位图片查看器关闭后的临时状态，并将焦点交回触发查看的正文图片。
 * @param viewerState 图片查看器状态。
 */
function resetMarkdownImageViewerAfterClose(viewerState: MarkdownImageViewerState): void {
  viewerState.panZoom.resetState();
  viewerState.imageElement.removeAttribute("src");
  viewerState.imageElement.removeAttribute("alt");
  viewerState.imageElement.removeAttribute("style");
  viewerState.captionElement.textContent = "";

  if (viewerState.sourceImageElement?.isConnected) {
    viewerState.sourceImageElement.focus();
  }
}

/**
 * 读取图片可展示来源。
 * @param imageElement 图片元素。
 * @returns 图片来源 URL。
 */
function getMarkdownImageSource(imageElement: HTMLImageElement): string {
  return imageElement.currentSrc || imageElement.getAttribute("src") || imageElement.src || "";
}

/**
 * 创建图片查看器可访问名称。
 * @param imageElement 图片元素。
 * @returns 图片查看器可访问名称。
 */
function createMarkdownImageViewerAriaLabel(imageElement: HTMLImageElement): string {
  /** 图片 alt 文本。 */
  const imageAltText = imageElement.alt.trim();
  if (imageAltText.length === 0) {
    return t("image.viewFull");
  }

  // 带标题时用整条含分隔符的文案，使全/半角分隔符随语言变化。
  return t("image.viewFullOf", { alt: imageAltText });
}

/**
 * 创建图片查看器说明文本。
 * @param imageElement 图片元素。
 * @param imageSource 图片来源 URL。
 * @returns 图片查看器说明文本。
 */
function createMarkdownImageViewerCaption(
  imageElement: HTMLImageElement,
  imageSource: string
): string {
  /** 图片 alt 文本。 */
  const imageAltText = imageElement.alt.trim();
  /** 图片 title 文本。 */
  const imageTitleText = imageElement.title.trim();
  return imageAltText || imageTitleText || imageSource;
}

export { bindMarkdownImageViewer };
