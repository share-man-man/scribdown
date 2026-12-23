/**
 * 图片 / Mermaid 全屏查看器共用的缩放常量、焦点类型与缩放限制工具。
 */

/**
 * 缩放前记录的视口焦点信息，用于保持光标/视口中心在缩放后位置不变。
 */
interface MarkdownViewerFocalPoint {
  /** 焦点在客户端坐标系的 X。 */
  anchorClientX: number;
  /** 焦点在客户端坐标系的 Y。 */
  anchorClientY: number;
  /** 焦点在内容（图片 / 画布）内的归一化 X (0..1)。 */
  normalizedX: number;
  /** 焦点在内容（图片 / 画布）内的归一化 Y (0..1)。 */
  normalizedY: number;
}

/**
 * 触发缩放时的可选锚点（鼠标客户端坐标）。
 */
interface MarkdownViewerZoomAnchor {
  x: number;
  y: number;
}

/**
 * 全屏查看器按钮配置。
 */
interface MarkdownViewerButtonOptions {
  ariaLabel: string;
  className?: string;
  text: string;
}

/**
 * 不受内部滚动条占位影响的查看器视口尺寸。
 */
interface MarkdownViewerViewportSize {
  /** 视口布局宽度。 */
  width: number;
  /** 视口布局高度。 */
  height: number;
}

/**
 * 内容适配视口缩放比例的计算参数。
 */
interface MarkdownViewerFitScaleOptions {
  /** 内容固有宽度。 */
  naturalWidth: number;
  /** 内容固有高度。 */
  naturalHeight: number;
  /** 扣除内边距后的可用视口宽度。 */
  viewportWidth: number;
  /** 扣除内边距后的可用视口高度。 */
  viewportHeight: number;
  /** 相对可用视口的缩放占满比例（正文内联预留 0.92，全屏态取 1.0）。 */
  fitRatio: number;
  /** 可选最大适配放大倍率（未传时不封顶，供纯矢量全屏无损撑满视口）。 */
  maxScale?: number;
}

/**
 * 判断滚轮是否应触发缩放所需的事件信息。
 */
interface MarkdownViewerWheelIntent {
  /** 是否处于拖拽模式。 */
  isDragMode: boolean;
  /** Ctrl 修饰键状态，浏览器也会用它表示触控板捏合。 */
  ctrlKey: boolean;
  /** Command 修饰键状态。 */
  metaKey: boolean;
}

// 查看器默认缩放倍数。
const VIEWER_DEFAULT_ZOOM = 1;

// 查看器最小缩放倍数。
const VIEWER_MIN_ZOOM = 0.25;

// 查看器最大缩放倍数。
const VIEWER_MAX_ZOOM = 4;

// 查看器按钮 / 键盘每次缩放相对当前值的步进比例。
const VIEWER_ZOOM_STEP_RATIO = 0.25;

// 滚轮 deltaY 转换为缩放增量的比例系数：触控板单次事件 deltaY 通常较小（个位数），
// 选 0.01 让一次轻微滑动只产生 ~1%-9% 的缩放变化，避免触控板上跳变过大。
const VIEWER_WHEEL_ZOOM_FACTOR = 0.01;

// 单次滚轮事件允许的最大缩放变化比例，防止鼠标滚轮一格 deltaY=100 时跳得过远。
const VIEWER_WHEEL_ZOOM_MAX_RATIO = 0.1;

// 正文内联查看器适配视口时预留的安全比例。
const VIEWER_FIT_RATIO = 0.92;

// 全屏查看器适配视口时的占满比例（按 1.0 贴满扣除极窄 padding 后的可用视口）。
const VIEWER_FULLSCREEN_FIT_RATIO = 1;

// 图片全屏查看器对小尺寸位图的默认最大自动放大倍率，避免极小图标过度放大糊成马赛克。
const IMAGE_VIEWER_MAX_FIT_UPSCALE = 2;

// 查看器关闭按钮文本。
const VIEWER_CLOSE_TEXT = "x";

// 查看器放大按钮文本。
const VIEWER_ZOOM_IN_TEXT = "+";

// 查看器缩小按钮文本。
const VIEWER_ZOOM_OUT_TEXT = "-";

// 查看器重置按钮文本。
const VIEWER_RESET_TEXT = "1:1";

/**
 * 限制查看器缩放倍数。
 * @param zoomValue 待限制的缩放倍数。
 * @returns 限制后的缩放倍数。
 */
function clampMarkdownViewerZoom(zoomValue: number): number {
  return Math.min(VIEWER_MAX_ZOOM, Math.max(VIEWER_MIN_ZOOM, zoomValue));
}

/**
 * 根据当前缩放倍数计算按钮 / 键盘缩放步进。
 * @param zoomValue 当前缩放倍数。
 * @returns 当前缩放倍数对应的动态步进。
 */
function getMarkdownViewerZoomStep(zoomValue: number): number {
  return Math.max(zoomValue, Number.EPSILON) * VIEWER_ZOOM_STEP_RATIO;
}

/**
 * 根据当前缩放倍数与滚轮位移计算下一缩放倍数。
 * @param zoomValue 当前缩放倍数。
 * @param deltaY 滚轮纵向位移。
 * @returns 按当前缩放比例变化后的目标缩放倍数。
 */
function getMarkdownViewerWheelZoom(zoomValue: number, deltaY: number): number {
  /** 滚轮位移转换后的原始缩放变化比例。 */
  const rawZoomRatio = -deltaY * VIEWER_WHEEL_ZOOM_FACTOR;
  /** 限制单次变化后的缩放比例。 */
  const zoomRatio = Math.max(
    -VIEWER_WHEEL_ZOOM_MAX_RATIO,
    Math.min(VIEWER_WHEEL_ZOOM_MAX_RATIO, rawZoomRatio)
  );

  return zoomValue * (1 + zoomRatio);
}

/**
 * 根据交互模式和修饰键判断当前滚轮事件是否应缩放。
 * 拖拽模式始终由查看器接管滚轮；选择模式仅在 Ctrl/Command 明确表达缩放意图时接管。
 *
 * @param wheelIntent 当前模式与滚轮事件特征。
 * @returns 是否拦截滚动并执行缩放。
 */
function shouldZoomMarkdownViewerWheel(wheelIntent: MarkdownViewerWheelIntent): boolean {
  return wheelIntent.isDragMode || wheelIntent.ctrlKey || wheelIntent.metaKey;
}

/**
 * 判断带锚点的缩放是否已被边界截断为无变化。
 * @param currentZoom 当前缩放倍数。
 * @param normalizedZoom 应用边界限制后的目标缩放倍数。
 * @param zoomAnchor 可选的缩放锚点。
 * @returns 是否应跳过焦点和滚动位置修正。
 */
function shouldSkipMarkdownViewerAnchoredZoom(
  currentZoom: number,
  normalizedZoom: number,
  zoomAnchor?: MarkdownViewerZoomAnchor
): boolean {
  return zoomAnchor !== undefined && normalizedZoom === currentZoom;
}

/**
 * 计算缩放后保持指针下内容坐标不变所需的滚动位置。
 * @param currentScrollOffset 当前视口滚动量。
 * @param currentContentClientStart 缩放后内容在客户端坐标系中的起点。
 * @param anchorClientPosition 指针在客户端坐标系中的位置。
 * @param normalizedContentPosition 缩放前指针对应的内容归一化坐标。
 * @param contentSize 缩放后的内容尺寸。
 * @returns 应设置的新滚动量。
 */
function getMarkdownViewerAnchoredScrollOffset(
  currentScrollOffset: number,
  currentContentClientStart: number,
  anchorClientPosition: number,
  normalizedContentPosition: number,
  contentSize: number
): number {
  // 指针锚点要求内容在缩放后落到的客户端起点。
  const targetContentClientStart = anchorClientPosition - normalizedContentPosition * contentSize;
  // 只校正实际起点与目标起点的差值，保留当前已有的平移位置。
  return currentScrollOffset + currentContentClientStart - targetContentClientStart;
}

/**
 * 读取稳定的查看器视口尺寸。
 *
 * `clientWidth/clientHeight` 会在经典滚动条出现时扣除滚动条宽度，
 * 若它们参与 fitScale 计算，会形成“出现滚动条 → 内容缩小 → 滚动条消失”的布局反馈循环。
 * `offsetWidth/offsetHeight` 表示元素布局外框，不随内部滚动条显隐变化。
 *
 * @param viewportElement 图片或 Mermaid 的滚动视口。
 * @returns 不受内部滚动条占位影响的视口宽高。
 */
function readMarkdownViewerViewportSize(viewportElement: HTMLElement): MarkdownViewerViewportSize {
  /** 视口当前的客户端矩形，供尚未生成 offset 尺寸的宿主环境兜底。 */
  const viewportRect = viewportElement.getBoundingClientRect();
  /** 优先使用稳定的布局宽度，再依次回退到矩形和内容区宽度。 */
  const viewportWidth =
    viewportElement.offsetWidth || viewportRect.width || viewportElement.clientWidth;
  /** 优先使用稳定的布局高度，再依次回退到矩形和内容区高度。 */
  const viewportHeight =
    viewportElement.offsetHeight || viewportRect.height || viewportElement.clientHeight;

  return {
    width: Math.max(viewportWidth, 1),
    height: Math.max(viewportHeight, 1)
  };
}

/**
 * 读取扣除 CSS padding 后的查看器可用内容区尺寸（供全屏 1.0 贴边撑满计算）。
 * @param viewportElement 图片或 Mermaid 的滚动视口。
 * @returns 扣除左右/上下内边距后的可用宽高。
 */
function readMarkdownViewerContentSize(viewportElement: HTMLElement): MarkdownViewerViewportSize {
  /** 不受滚动条占位影响的布局外框尺寸。 */
  const viewportSize = readMarkdownViewerViewportSize(viewportElement);
  /** 当前视口的计算样式，用于扣除 CSS 声明的内边距。 */
  const computedStyle =
    viewportElement.ownerDocument.defaultView?.getComputedStyle(viewportElement);
  /** 水平内边距总和。 */
  const paddingX =
    (parseFloat(computedStyle?.paddingLeft ?? "") || 0) +
    (parseFloat(computedStyle?.paddingRight ?? "") || 0);
  /** 垂直内边距总和。 */
  const paddingY =
    (parseFloat(computedStyle?.paddingTop ?? "") || 0) +
    (parseFloat(computedStyle?.paddingBottom ?? "") || 0);

  return {
    width: Math.max(viewportSize.width - paddingX, 1),
    height: Math.max(viewportSize.height - paddingY, 1)
  };
}

/**
 * 计算内容等比适配可用视口所需的缩放比例。
 * @param options 固有尺寸、可用视口尺寸、占满比例与可选放大上限。
 * @returns 等比适配缩放比例。
 */
function getMarkdownViewerFitScale(options: MarkdownViewerFitScaleOptions): number {
  /** 乘以占满比例后的目标可用宽度。 */
  const targetWidth = Math.max(options.viewportWidth * options.fitRatio, 1);
  /** 乘以占满比例后的目标可用高度。 */
  const targetHeight = Math.max(options.viewportHeight * options.fitRatio, 1);
  /** 固有宽度的安全正值。 */
  const naturalWidth = Math.max(options.naturalWidth, 1);
  /** 固有高度的安全正值。 */
  const naturalHeight = Math.max(options.naturalHeight, 1);
  /** 按宽/高较紧轴等比贴满视口的原始缩放比例。 */
  const rawFitScale = Math.min(targetWidth / naturalWidth, targetHeight / naturalHeight);

  if (options.maxScale !== undefined) {
    return Math.min(options.maxScale, rawFitScale);
  }

  return rawFitScale;
}

export type {
  MarkdownViewerFitScaleOptions,
  MarkdownViewerFocalPoint,
  MarkdownViewerZoomAnchor,
  MarkdownViewerButtonOptions,
  MarkdownViewerViewportSize,
  MarkdownViewerWheelIntent
};
export {
  IMAGE_VIEWER_MAX_FIT_UPSCALE,
  VIEWER_DEFAULT_ZOOM,
  VIEWER_MIN_ZOOM,
  VIEWER_MAX_ZOOM,
  VIEWER_FIT_RATIO,
  VIEWER_FULLSCREEN_FIT_RATIO,
  VIEWER_CLOSE_TEXT,
  VIEWER_ZOOM_IN_TEXT,
  VIEWER_ZOOM_OUT_TEXT,
  VIEWER_RESET_TEXT,
  clampMarkdownViewerZoom,
  getMarkdownViewerAnchoredScrollOffset,
  getMarkdownViewerFitScale,
  getMarkdownViewerWheelZoom,
  getMarkdownViewerZoomStep,
  readMarkdownViewerContentSize,
  readMarkdownViewerViewportSize,
  shouldZoomMarkdownViewerWheel,
  shouldSkipMarkdownViewerAnchoredZoom
};
