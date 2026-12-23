/**
 * 图片 DOM hydration：为渲染后的图片绑定加载/失败状态类与全图查看器入口。
 */

import {
  FRAME_CROSS_CLASS_NAME,
  FRAME_CROSS_DASHED_CLASS_NAME,
  IMAGE_ELEMENT_CLASS_NAME,
  IMAGE_FRAME_CLASS_NAME,
  IMAGE_FRAME_FAILED_CLASS_NAME,
  IMAGE_FRAME_LOADED_CLASS_NAME
} from "@scribdown/shared";

import { bindMarkdownImageViewer } from "./image-viewer";

/** 图片运行时已绑定标记的 dataset 键。 */
const IMAGE_HYDRATED_DATA_KEY = "scribdownImageHydrated";

/**
 * 给渲染后的图片绑定加载状态类名与全图查看交互。
 * @param rootElement 包含 Markdown 渲染结果的根节点。
 */
export function hydrateMarkdownImages(rootElement: ParentNode): void {
  /** 当前根节点内的所有图片元素。 */
  const imageElements = rootElement.querySelectorAll<HTMLImageElement>(
    `img.${IMAGE_ELEMENT_CLASS_NAME}`
  );
  imageElements.forEach(bindMarkdownImageState);
}

/**
 * 给单个图片元素绑定加载、失败状态与全图查看行为。
 * @param imageElement 待绑定状态的图片元素。
 */
function bindMarkdownImageState(imageElement: HTMLImageElement): void {
  updateMarkdownImageState(imageElement);

  if (imageElement.dataset[IMAGE_HYDRATED_DATA_KEY] === "true") {
    return;
  }

  imageElement.dataset[IMAGE_HYDRATED_DATA_KEY] = "true";
  imageElement.addEventListener("load", handleMarkdownImageLoad);
  imageElement.addEventListener("error", handleMarkdownImageError);
  bindMarkdownImageViewer(imageElement);
}

/**
 * 处理图片加载成功事件。
 * @param event 图片加载事件。
 */
function handleMarkdownImageLoad(event: Event): void {
  /** 触发加载事件的图片元素。 */
  const imageElement = event.currentTarget as HTMLImageElement;
  updateMarkdownImageState(imageElement);
}

/**
 * 处理图片加载失败事件。
 * @param event 图片加载失败事件。
 */
function handleMarkdownImageError(event: Event): void {
  /** 触发失败事件的图片元素。 */
  const imageElement = event.currentTarget as HTMLImageElement;
  updateMarkdownImageState(imageElement);
}

/**
 * 根据图片当前加载结果更新 frame 状态类。
 * @param imageElement 待更新状态的图片元素。
 */
function updateMarkdownImageState(imageElement: HTMLImageElement): void {
  /** 图片外层 frame 元素。 */
  const frameElement = imageElement.closest<HTMLElement>(`.${IMAGE_FRAME_CLASS_NAME}`);
  if (!frameElement) {
    return;
  }

  /** 当前图片是否已确认加载失败。 */
  const isFailed = imageElement.complete && imageElement.naturalWidth === 0;
  /** 当前图片是否已确认加载完成。 */
  const isLoaded = imageElement.complete && imageElement.naturalWidth > 0;

  frameElement.classList.toggle(IMAGE_FRAME_FAILED_CLASS_NAME, isFailed);
  frameElement.classList.toggle(FRAME_CROSS_CLASS_NAME, isFailed);
  frameElement.classList.toggle(FRAME_CROSS_DASHED_CLASS_NAME, isFailed);
  frameElement.classList.toggle(IMAGE_FRAME_LOADED_CLASS_NAME, isLoaded);
}
