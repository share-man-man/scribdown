/**
 * 通用平移与锚点缩放控制器：统一图片全图查看器与 Mermaid 图表查看器的
 * 指针拖拽平移、滚轮/按钮/键盘缩放、缩放焦点保持与控件状态同步。
 */

import {
  VIEWER_DEFAULT_ZOOM,
  getMarkdownViewerAnchoredScrollOffset,
  getMarkdownViewerWheelZoom,
  getMarkdownViewerZoomStep,
  shouldSkipMarkdownViewerAnchoredZoom,
  type MarkdownViewerFocalPoint,
  type MarkdownViewerZoomAnchor
} from "./viewer-shared";

/**
 * 缩放倍率上下界。
 */
export interface PanZoomBounds {
  /** 允许的最小缩放倍率。 */
  min: number;
  /** 允许的最大缩放倍率。 */
  max: number;
}

/**
 * 平移缩放控制器绑定的界面控件节点。
 */
export interface PanZoomControlElements {
  /** 缩小按钮。 */
  zoomOutButton: HTMLButtonElement;
  /** 放大按钮。 */
  zoomInButton: HTMLButtonElement;
  /** 重置缩放按钮。 */
  resetButton: HTMLButtonElement;
  /** 当前缩放百分比文本节点。 */
  zoomValueElement: HTMLElement;
}

/**
 * 创建平移缩放控制器的配置选项。
 */
export interface PanZoomControllerOptions {
  /** 承载滚动与指针事件的视口容器。 */
  viewportElement: HTMLElement;
  /** 被缩放的内容节点（图片或 SVG 画布）。 */
  contentElement: HTMLElement;
  /** 挂载拖拽态与缩放态样式类的宿主节点（如 dialog 或 figure）。 */
  stateHostElement: HTMLElement;
  /** 拖拽平移进行中时附加在宿主节点上的类名。 */
  draggingClassName: string;
  /** 可选：放大超过默认倍率时附加在宿主节点上的类名。 */
  zoomedClassName?: string;
  /** 缩放按钮组与百分比展示节点。 */
  controls: PanZoomControlElements;
  /** 动态获取当前允许的缩放上下界（如图片为固定区间，Mermaid 随内容自适应）。 */
  getZoomBounds: () => PanZoomBounds;
  /** 判断当前是否允许拖拽平移，缺省始终允许。 */
  canDrag?: () => boolean;
  /** 判断当前滚轮事件是否应触发缩放（并被控制器拦截）。 */
  shouldZoomWheel: (event: WheelEvent) => boolean;
  /** 滚轮触发缩放拦截时是否同时阻止事件冒泡到外层滚动容器。 */
  stopWheelPropagation?: boolean;
  /** 判断缩放时是否应采集并恢复视口焦点，缺省始终开启。 */
  shouldPreserveFocalPoint?: () => boolean;
  /** 回到默认倍率（100%）时是否强制清空视口滚动偏移与残留 transform。 */
  resetViewportOnDefaultZoom?: boolean;
  /**
   * 根据归一化后的缩放倍率把展示尺寸写入内容节点样式。
   * @param zoomValue 归一化后的缩放倍率。
   */
  onApplySize: (zoomValue: number) => void;
}

/**
 * 平移缩放控制器外部控制句柄。
 */
export interface PanZoomController {
  /** 读取当前缩放倍率。 */
  getZoom: () => number;
  /**
   * 切换到目标缩放倍率，必要时保持指定客户端锚点下的内容位置不变。
   * @param nextZoom 目标缩放倍率。
   * @param zoomAnchor 可选客户端坐标锚点，缺省以视口中心为锚点。
   */
  setZoom: (nextZoom: number, zoomAnchor?: MarkdownViewerZoomAnchor) => void;
  /** 按当前倍率动态步进放大一级。 */
  zoomIn: () => void;
  /** 按当前倍率动态步进缩小一级。 */
  zoomOut: () => void;
  /** 重置为默认倍率（100%）。 */
  resetZoom: () => void;
  /** 以当前倍率重新计算展示尺寸与按钮禁用态（供窗口/容器 resize 或边界刷新调用）。 */
  refresh: () => void;
  /**
   * 复位临时交互状态（停止拖拽、恢复默认倍率、清空滚动量与状态类），供关闭弹窗时调用。
   */
  resetState: () => void;
  /**
   * 处理查看器通用缩放快捷键（`+` / `=` / `-` / `0`）。
   * @param event 键盘事件。
   * @returns 是否命中并消费了缩放快捷键。
   */
  handleKeyDown: (event: KeyboardEvent) => boolean;
  /** 立即结束当前指针拖拽并释放指针捕获。 */
  stopDrag: () => void;
  /** 停止拖拽并卸载控制器注册的全部事件监听。 */
  destroy: () => void;
}

/**
 * 在指定视口与内容节点间采集缩放前的归一化焦点坐标。
 * @param viewportElement 滚动视口容器。
 * @param contentElement 被缩放的内容节点。
 * @param zoomAnchor 可选客户端坐标锚点，缺省取视口中心。
 * @returns 归一化焦点信息；内容尚未布局完成时返回 `undefined`。
 */
function captureFocalPoint(
  viewportElement: HTMLElement,
  contentElement: HTMLElement,
  zoomAnchor?: MarkdownViewerZoomAnchor
): MarkdownViewerFocalPoint | undefined {
  /** 缩放前内容节点的客户端矩形。 */
  const contentRect = contentElement.getBoundingClientRect();
  if (contentRect.width <= 0 || contentRect.height <= 0) {
    return undefined;
  }

  /** 视口客户端矩形。 */
  const viewportRect = viewportElement.getBoundingClientRect();
  /** 锚点客户端 X 坐标，缺省取视口水平中心。 */
  const anchorClientX = zoomAnchor?.x ?? viewportRect.left + viewportRect.width / 2;
  /** 锚点客户端 Y 坐标，缺省取视口垂直中心。 */
  const anchorClientY = zoomAnchor?.y ?? viewportRect.top + viewportRect.height / 2;
  /** 锚点在内容内部的归一化 X 坐标。 */
  const normalizedX = (anchorClientX - contentRect.left) / contentRect.width;
  /** 锚点在内容内部的归一化 Y 坐标。 */
  const normalizedY = (anchorClientY - contentRect.top) / contentRect.height;

  return {
    anchorClientX,
    anchorClientY,
    normalizedX,
    normalizedY
  };
}

/**
 * 缩放后基于当前滚动量做增量校正，使焦点内容保持在原客户端位置。
 * @param viewportElement 滚动视口容器。
 * @param contentElement 被缩放的内容节点。
 * @param focalPoint 缩放前记录的焦点信息。
 */
function applyFocalPoint(
  viewportElement: HTMLElement,
  contentElement: HTMLElement,
  focalPoint: MarkdownViewerFocalPoint
): void {
  /** 缩放后、滚动校正前的内容客户端矩形。 */
  const contentRect = contentElement.getBoundingClientRect();
  if (contentRect.width <= 0 || contentRect.height <= 0) {
    return;
  }

  // 关键步骤：基于当前滚动量增量修正，避免先清零滚动条造成额外回流或锚点漂移。
  viewportElement.scrollLeft = getMarkdownViewerAnchoredScrollOffset(
    viewportElement.scrollLeft,
    contentRect.left,
    focalPoint.anchorClientX,
    focalPoint.normalizedX,
    contentRect.width
  );
  viewportElement.scrollTop = getMarkdownViewerAnchoredScrollOffset(
    viewportElement.scrollTop,
    contentRect.top,
    focalPoint.anchorClientY,
    focalPoint.normalizedY,
    contentRect.height
  );
}

/**
 * 把缩放倍率夹取到给定的上下界区间。
 * @param zoomValue 待夹取倍率。
 * @param bounds 当前生效的上下界。
 * @returns 合法区间内的缩放倍率。
 */
function clampZoomToBounds(zoomValue: number, bounds: PanZoomBounds): number {
  return Math.min(bounds.max, Math.max(bounds.min, zoomValue));
}

/**
 * 创建通用平移与锚点缩放控制器并自动绑定视口指针、滚轮与缩放按钮事件。
 * @param options 控制器配置选项。
 * @returns 控制器操作句柄。
 */
export function createPanZoomController(options: PanZoomControllerOptions): PanZoomController {
  /** 拆解核心 DOM 引用与回调。 */
  const {
    viewportElement,
    contentElement,
    stateHostElement,
    draggingClassName,
    zoomedClassName,
    controls,
    getZoomBounds,
    canDrag = () => true,
    shouldZoomWheel,
    stopWheelPropagation = false,
    shouldPreserveFocalPoint = () => true,
    resetViewportOnDefaultZoom = false,
    onApplySize
  } = options;

  /** 当前生效缩放倍率。 */
  let zoomValue = VIEWER_DEFAULT_ZOOM;
  /** 当前是否处于指针拖拽平移中。 */
  let isDragging = false;
  /** 当前激活的拖拽指针 ID。 */
  let activePointerId: number | undefined;
  /** 拖拽起始时指针的客户端 X 坐标。 */
  let dragStartClientX = 0;
  /** 拖拽起始时指针的客户端 Y 坐标。 */
  let dragStartClientY = 0;
  /** 拖拽起始时视口的横向滚动量。 */
  let dragStartScrollLeft = 0;
  /** 拖拽起始时视口的纵向滚动量。 */
  let dragStartScrollTop = 0;

  /**
   * 按当前缩放倍率与上下界同步百分比文案、按钮禁用态与缩放状态类。
   * @param nextZoom 归一化后的缩放倍率。
   * @param bounds 当前缩放上下界。
   */
  const syncControlsState = (nextZoom: number, bounds: PanZoomBounds): void => {
    if (zoomedClassName) {
      stateHostElement.classList.toggle(zoomedClassName, nextZoom > VIEWER_DEFAULT_ZOOM);
    }
    controls.zoomValueElement.textContent = `${Math.round(nextZoom * 100)}%`;
    controls.zoomOutButton.disabled = nextZoom <= bounds.min;
    controls.zoomInButton.disabled = nextZoom >= bounds.max;
    controls.resetButton.disabled = nextZoom === VIEWER_DEFAULT_ZOOM;
  };

  /**
   * 结束指针拖拽并释放指针捕获。
   */
  const stopDrag = (): void => {
    /** 暂存指针编号后先清空状态，避免 releasePointerCapture 触发 lostpointercapture 重入。 */
    const pointerId = activePointerId;
    activePointerId = undefined;
    isDragging = false;
    stateHostElement.classList.remove(draggingClassName);
    if (
      pointerId !== undefined &&
      typeof viewportElement.releasePointerCapture === "function" &&
      viewportElement.hasPointerCapture?.(pointerId)
    ) {
      viewportElement.releasePointerCapture(pointerId);
    }
  };

  /**
   * 更新缩放倍率、刷新展示尺寸并在需要时保持焦点不漂移。
   * @param nextZoom 目标缩放倍率。
   * @param zoomAnchor 可选客户端坐标锚点。
   */
  const setZoom = (nextZoom: number, zoomAnchor?: MarkdownViewerZoomAnchor): void => {
    /** 当前生效的缩放上下界。 */
    const bounds = getZoomBounds();
    /** 边界夹取后的目标缩放倍率。 */
    const normalizedZoom = clampZoomToBounds(nextZoom, bounds);

    // 关键步骤：按需在回到默认倍率时恢复规范居中视图，不保留锚点补偿残留偏移。
    if (resetViewportOnDefaultZoom && normalizedZoom === VIEWER_DEFAULT_ZOOM) {
      zoomValue = VIEWER_DEFAULT_ZOOM;
      syncControlsState(VIEWER_DEFAULT_ZOOM, bounds);
      onApplySize(VIEWER_DEFAULT_ZOOM);
      contentElement.style.removeProperty("transform");
      viewportElement.scrollLeft = 0;
      viewportElement.scrollTop = 0;
      return;
    }

    // 关键步骤：到达边界且带锚点（滚轮缩放）时短路，避免重复修正焦点产生像素舍入漂移。
    if (shouldSkipMarkdownViewerAnchoredZoom(zoomValue, normalizedZoom, zoomAnchor)) {
      return;
    }

    /** 缩放前记录的归一化焦点信息。 */
    const focalPoint = shouldPreserveFocalPoint()
      ? captureFocalPoint(viewportElement, contentElement, zoomAnchor)
      : undefined;

    zoomValue = normalizedZoom;
    syncControlsState(normalizedZoom, bounds);
    onApplySize(normalizedZoom);

    if (focalPoint) {
      applyFocalPoint(viewportElement, contentElement, focalPoint);
    }
  };

  /** 放大一级。 */
  const zoomIn = (): void => {
    setZoom(zoomValue + getMarkdownViewerZoomStep(zoomValue));
  };

  /** 缩小一级。 */
  const zoomOut = (): void => {
    setZoom(zoomValue - getMarkdownViewerZoomStep(zoomValue));
  };

  /** 重置到默认倍率（100%）。 */
  const resetZoom = (): void => {
    setZoom(VIEWER_DEFAULT_ZOOM);
  };

  /** 以当前倍率重新计算尺寸与按钮状态。 */
  const refresh = (): void => {
    setZoom(zoomValue);
  };

  /** 复位临时状态（停止拖拽、重置倍率与视口滚动量）。 */
  const resetState = (): void => {
    stopDrag();
    zoomValue = VIEWER_DEFAULT_ZOOM;
    if (zoomedClassName) {
      stateHostElement.classList.remove(zoomedClassName);
    }
    viewportElement.scrollLeft = 0;
    viewportElement.scrollTop = 0;
  };

  /**
   * 处理通用键盘缩放快捷键（`+` / `=` / `-` / `0`）。
   * @param event 键盘事件。
   * @returns 是否已处理该按键。
   */
  const handleKeyDown = (event: KeyboardEvent): boolean => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomIn();
      return true;
    }
    if (event.key === "-") {
      event.preventDefault();
      zoomOut();
      return true;
    }
    if (event.key === "0") {
      event.preventDefault();
      resetZoom();
      return true;
    }
    return false;
  };

  /**
   * 处理视口滚轮缩放事件。
   * @param event 滚轮事件。
   */
  const handleWheel = (event: WheelEvent): void => {
    if (!shouldZoomWheel(event)) {
      return;
    }
    // 关键步骤：确认由控制器接管滚轮后立即拦截默认滚动（必要时阻断冒泡），
    // 即便已到达缩放上下界也不泄漏滚动到外层页面。
    event.preventDefault();
    if (stopWheelPropagation) {
      event.stopPropagation();
    }
    /** 滚轮增量换算后的下一缩放倍率。 */
    const nextZoom = getMarkdownViewerWheelZoom(zoomValue, event.deltaY);
    setZoom(nextZoom, { x: event.clientX, y: event.clientY });
  };

  /**
   * 处理视口指针按下，满足可滚动条件时启动拖拽平移。
   * @param event 指针按下事件。
   */
  const handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || isDragging || !canDrag()) {
      return;
    }
    /** 横向是否存在可滚动空间。 */
    const canScrollHorizontally = viewportElement.scrollWidth > viewportElement.clientWidth;
    /** 纵向是否存在可滚动空间。 */
    const canScrollVertically = viewportElement.scrollHeight > viewportElement.clientHeight;
    if (!canScrollHorizontally && !canScrollVertically) {
      return;
    }

    activePointerId = event.pointerId;
    isDragging = true;
    dragStartClientX = event.clientX;
    dragStartClientY = event.clientY;
    dragStartScrollLeft = viewportElement.scrollLeft;
    dragStartScrollTop = viewportElement.scrollTop;
    stateHostElement.classList.add(draggingClassName);

    if (typeof viewportElement.setPointerCapture === "function") {
      viewportElement.setPointerCapture(event.pointerId);
    }
    event.preventDefault();
  };

  /**
   * 处理视口指针移动，更新滚动偏移完成平移。
   * @param event 指针移动事件。
   */
  const handlePointerMove = (event: PointerEvent): void => {
    if (!isDragging || activePointerId !== event.pointerId) {
      return;
    }
    /** 横向拖拽位移。 */
    const deltaX = event.clientX - dragStartClientX;
    /** 纵向拖拽位移。 */
    const deltaY = event.clientY - dragStartClientY;
    viewportElement.scrollLeft = dragStartScrollLeft - deltaX;
    viewportElement.scrollTop = dragStartScrollTop - deltaY;
  };

  /**
   * 处理指针抬起、取消或捕获丢失，结束本次拖拽。
   * @param event 指针结束事件。
   */
  const handlePointerEnd = (event: PointerEvent): void => {
    if (!isDragging || activePointerId !== event.pointerId) {
      return;
    }
    stopDrag();
  };

  viewportElement.addEventListener("wheel", handleWheel, { passive: false });
  viewportElement.addEventListener("pointerdown", handlePointerDown);
  viewportElement.addEventListener("pointermove", handlePointerMove);
  viewportElement.addEventListener("pointerup", handlePointerEnd);
  viewportElement.addEventListener("pointercancel", handlePointerEnd);
  viewportElement.addEventListener("lostpointercapture", handlePointerEnd);
  controls.zoomOutButton.addEventListener("click", zoomOut);
  controls.zoomInButton.addEventListener("click", zoomIn);
  controls.resetButton.addEventListener("click", resetZoom);

  return {
    getZoom: () => zoomValue,
    setZoom,
    zoomIn,
    zoomOut,
    resetZoom,
    refresh,
    resetState,
    handleKeyDown,
    stopDrag,
    destroy() {
      stopDrag();
      viewportElement.removeEventListener("wheel", handleWheel);
      viewportElement.removeEventListener("pointerdown", handlePointerDown);
      viewportElement.removeEventListener("pointermove", handlePointerMove);
      viewportElement.removeEventListener("pointerup", handlePointerEnd);
      viewportElement.removeEventListener("pointercancel", handlePointerEnd);
      viewportElement.removeEventListener("lostpointercapture", handlePointerEnd);
      controls.zoomOutButton.removeEventListener("click", zoomOut);
      controls.zoomInButton.removeEventListener("click", zoomIn);
      controls.resetButton.removeEventListener("click", resetZoom);
    }
  };
}
