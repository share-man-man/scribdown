/**
 * 视频 DOM hydration：为渲染后的 `<video>` 绑定加载完成与多源失败回退状态机。
 */

import {
  FRAME_CROSS_CLASS_NAME,
  FRAME_CROSS_DASHED_CLASS_NAME,
  VIDEO_ELEMENT_CLASS_NAME,
  VIDEO_FRAME_CLASS_NAME,
  VIDEO_FRAME_FAILED_CLASS_NAME,
  VIDEO_FRAME_LOADED_CLASS_NAME
} from "@scribdown/shared";

/** 视频运行时已绑定标记的 dataset 键。 */
const VIDEO_HYDRATED_DATA_KEY = "scribdownVideoHydrated";

/**
 * 给渲染后的视频绑定加载/失败状态类名。
 * @param rootElement 包含 Markdown 渲染结果的根节点。
 */
export function hydrateMarkdownVideos(rootElement: ParentNode): void {
  /** 当前根节点内的所有视频元素。 */
  const videoElements = rootElement.querySelectorAll<HTMLVideoElement>(
    `video.${VIDEO_ELEMENT_CLASS_NAME}`
  );
  videoElements.forEach(bindMarkdownVideoState);
}

/**
 * 给单个视频元素绑定加载完成与失败回退状态机。
 * @param videoElement 待绑定状态的视频元素。
 */
function bindMarkdownVideoState(videoElement: HTMLVideoElement): void {
  updateMarkdownVideoState(videoElement);

  if (videoElement.dataset[VIDEO_HYDRATED_DATA_KEY] === "true") {
    return;
  }

  videoElement.dataset[VIDEO_HYDRATED_DATA_KEY] = "true";
  videoElement.addEventListener("loadeddata", handleMarkdownVideoLoaded);
  videoElement.addEventListener("error", handleMarkdownVideoError);

  // 关键步骤：同时监听内部 <source> 的 error，覆盖多源视频在最后一个源失败后才能确认失败的场景。
  videoElement.querySelectorAll<HTMLSourceElement>("source").forEach((sourceElement) => {
    sourceElement.addEventListener("error", handleMarkdownVideoSourceError);
  });
}

/**
 * 处理视频可播放数据就绪事件，刷新 frame 状态类。
 * @param event 视频加载事件。
 */
function handleMarkdownVideoLoaded(event: Event): void {
  /** 触发就绪事件的视频元素。 */
  const videoElement = event.currentTarget as HTMLVideoElement;
  updateMarkdownVideoState(videoElement);
}

/**
 * 处理视频本体加载失败事件。
 * @param event 视频失败事件。
 */
function handleMarkdownVideoError(event: Event): void {
  /** 触发失败事件的视频元素。 */
  const videoElement = event.currentTarget as HTMLVideoElement;
  markMarkdownVideoFailed(videoElement);
}

/**
 * 处理视频内部 `<source>` 的失败事件。
 * @param event source 失败事件。
 */
function handleMarkdownVideoSourceError(event: Event): void {
  /** 触发失败事件的 source 元素。 */
  const sourceElement = event.currentTarget as HTMLElement;
  /** 关联的视频宿主元素。 */
  const videoElement = sourceElement.closest<HTMLVideoElement>(`video.${VIDEO_ELEMENT_CLASS_NAME}`);
  if (!videoElement || videoElement.networkState !== videoElement.NETWORK_NO_SOURCE) {
    return;
  }

  markMarkdownVideoFailed(videoElement);
}

/**
 * 根据视频当前播放状态刷新 frame 状态类。
 * @param videoElement 待更新状态的视频元素。
 */
function updateMarkdownVideoState(videoElement: HTMLVideoElement): void {
  /** 视频外层 frame 元素。 */
  const frameElement = videoElement.closest<HTMLElement>(`.${VIDEO_FRAME_CLASS_NAME}`);
  if (!frameElement) {
    return;
  }

  /** 当前视频是否已确认加载失败。 */
  const isFailed =
    videoElement.error !== null || videoElement.networkState === videoElement.NETWORK_NO_SOURCE;
  /** 当前视频是否已确认拿到首帧。 */
  const isLoaded = videoElement.readyState >= videoElement.HAVE_CURRENT_DATA;

  frameElement.classList.toggle(VIDEO_FRAME_FAILED_CLASS_NAME, isFailed);
  frameElement.classList.toggle(FRAME_CROSS_CLASS_NAME, isFailed);
  frameElement.classList.toggle(FRAME_CROSS_DASHED_CLASS_NAME, isFailed);
  frameElement.classList.toggle(VIDEO_FRAME_LOADED_CLASS_NAME, isLoaded && !isFailed);
}

/**
 * 把视频 frame 强制切到失败态，并清除可能已存在的 loaded 标记。
 * @param videoElement 触发失败的视频元素。
 */
function markMarkdownVideoFailed(videoElement: HTMLVideoElement): void {
  /** 视频外层 frame 元素。 */
  const frameElement = videoElement.closest<HTMLElement>(`.${VIDEO_FRAME_CLASS_NAME}`);
  if (!frameElement) {
    return;
  }

  frameElement.classList.add(
    VIDEO_FRAME_FAILED_CLASS_NAME,
    FRAME_CROSS_CLASS_NAME,
    FRAME_CROSS_DASHED_CLASS_NAME
  );
  frameElement.classList.remove(VIDEO_FRAME_LOADED_CLASS_NAME);
}
