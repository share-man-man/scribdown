import { describe, expect, it } from "vitest";

import {
  IMAGE_VIEWER_MAX_FIT_UPSCALE,
  VIEWER_FIT_RATIO,
  VIEWER_FULLSCREEN_FIT_RATIO,
  getMarkdownViewerAnchoredScrollOffset,
  getMarkdownViewerFitScale,
  getMarkdownViewerWheelZoom,
  getMarkdownViewerZoomStep,
  readMarkdownViewerContentSize,
  readMarkdownViewerViewportSize,
  shouldZoomMarkdownViewerWheel,
  shouldSkipMarkdownViewerAnchoredZoom
} from "./viewer-shared";

describe("viewer zoom geometry", () => {
  it("scales button steps with the current zoom value", () => {
    expect(getMarkdownViewerZoomStep(1)).toBe(0.25);
    expect(getMarkdownViewerZoomStep(4)).toBe(1);
  });

  it("scales wheel deltas with the current zoom value", () => {
    expect(getMarkdownViewerWheelZoom(1, -5)).toBe(1.05);
    expect(getMarkdownViewerWheelZoom(4, -5)).toBe(4.2);
    expect(getMarkdownViewerWheelZoom(4, -100)).toBe(4.4);
  });

  it("always zooms wheel events in drag mode", () => {
    /** 拖拽模式下的滚轮事件。 */
    const dragWheelIntent = {
      isDragMode: true,
      ctrlKey: false,
      metaKey: false
    };

    expect(shouldZoomMarkdownViewerWheel(dragWheelIntent)).toBe(true);
  });

  it("keeps unmodified selection-mode scrolling and supports explicit modifier zoom", () => {
    /** 选择模式下未按修饰键的滚轮事件。 */
    const selectionWheelIntent = {
      isDragMode: false,
      ctrlKey: false,
      metaKey: false
    };

    expect(shouldZoomMarkdownViewerWheel(selectionWheelIntent)).toBe(false);
    expect(shouldZoomMarkdownViewerWheel({ ...selectionWheelIntent, ctrlKey: true })).toBe(true);
    expect(shouldZoomMarkdownViewerWheel({ ...selectionWheelIntent, metaKey: true })).toBe(true);
  });

  it("keeps the content coordinate under the pointer stable after zoom", () => {
    // 缩放后内容实际左边界为 40，指针下 50% 内容要求左边界为 -80。
    expect(getMarkdownViewerAnchoredScrollOffset(200, 40, 320, 0.5, 800)).toBe(320);
    // 应用新增的 120 滚动量后，内容左边界恰好移动到目标 -80。
    expect(40 - (320 - 200)).toBe(-80);
  });

  it("skips anchored focal-point updates after zoom reaches a boundary", () => {
    /** 模拟触控板缩放时的光标锚点。 */
    const zoomAnchor = { x: 320, y: 240 };

    expect(shouldSkipMarkdownViewerAnchoredZoom(4, 4, zoomAnchor)).toBe(true);
    expect(shouldSkipMarkdownViewerAnchoredZoom(3.9, 4, zoomAnchor)).toBe(false);
    expect(shouldSkipMarkdownViewerAnchoredZoom(4, 4)).toBe(false);
  });
});

describe("readMarkdownViewerViewportSize", () => {
  it("uses the layout box instead of the scrollbar-sensitive client box", () => {
    /** 模拟滚动条已占用 15px 内容区的查看器视口。 */
    const viewportElement = {
      offsetWidth: 800,
      offsetHeight: 600,
      clientWidth: 785,
      clientHeight: 585,
      getBoundingClientRect: () => ({ width: 800, height: 600 })
    } as HTMLElement;

    expect(readMarkdownViewerViewportSize(viewportElement)).toEqual({
      width: 800,
      height: 600
    });
  });

  it("falls back to the client rectangle before layout offsets are available", () => {
    /** 模拟 offset 尺寸尚不可用但客户端矩形已经可测量的宿主。 */
    const viewportElement = {
      offsetWidth: 0,
      offsetHeight: 0,
      clientWidth: 585,
      clientHeight: 385,
      getBoundingClientRect: () => ({ width: 600, height: 400 })
    } as HTMLElement;

    expect(readMarkdownViewerViewportSize(viewportElement)).toEqual({
      width: 600,
      height: 400
    });
  });

  it("deducts computed viewport padding in readMarkdownViewerContentSize", () => {
    /** 模拟带有 8px 内边距的全屏视口元素。 */
    const viewportElement = {
      offsetWidth: 1200,
      offsetHeight: 800,
      clientWidth: 1200,
      clientHeight: 800,
      getBoundingClientRect: () => ({ width: 1200, height: 800 }),
      ownerDocument: {
        defaultView: {
          getComputedStyle: () => ({
            paddingLeft: "8px",
            paddingRight: "8px",
            paddingTop: "8px",
            paddingBottom: "8px"
          })
        }
      }
    } as unknown as HTMLElement;

    expect(readMarkdownViewerContentSize(viewportElement)).toEqual({
      width: 1184,
      height: 784
    });
  });
});

describe("getMarkdownViewerFitScale", () => {
  it("upscales small vector diagrams without an upper cap to fill the fullscreen viewport", () => {
    /** 纯矢量 Mermaid 小图（240x120）在全屏 1200x720 内无损放大至宽贴满（5x）。 */
    const scale = getMarkdownViewerFitScale({
      naturalWidth: 240,
      naturalHeight: 120,
      viewportWidth: 1200,
      viewportHeight: 720,
      fitRatio: VIEWER_FULLSCREEN_FIT_RATIO
    });

    expect(scale).toBe(5);
  });

  it("fits large images flush to 1.0 viewport and caps tiny raster images at 2x upscale", () => {
    /** 大尺寸图片按 1.0 等比缩小到高度贴满视口。 */
    const largeImageScale = getMarkdownViewerFitScale({
      naturalWidth: 2400,
      naturalHeight: 1600,
      viewportWidth: 1200,
      viewportHeight: 800,
      fitRatio: VIEWER_FULLSCREEN_FIT_RATIO,
      maxScale: IMAGE_VIEWER_MAX_FIT_UPSCALE
    });
    /** 极小图标（64x64）受 2x 上限约束，避免过度放大糊成马赛克。 */
    const tinyIconScale = getMarkdownViewerFitScale({
      naturalWidth: 64,
      naturalHeight: 64,
      viewportWidth: 1200,
      viewportHeight: 800,
      fitRatio: VIEWER_FULLSCREEN_FIT_RATIO,
      maxScale: IMAGE_VIEWER_MAX_FIT_UPSCALE
    });

    expect(largeImageScale).toBe(0.5);
    expect(tinyIconScale).toBe(IMAGE_VIEWER_MAX_FIT_UPSCALE);
  });

  it("keeps inline diagrams within 0.92 safety margin and never upscales above 1x", () => {
    /** 正文内联小图不主动放大，维持 1x 原比例。 */
    const inlineSmallScale = getMarkdownViewerFitScale({
      naturalWidth: 300,
      naturalHeight: 180,
      viewportWidth: 680,
      viewportHeight: 360,
      fitRatio: VIEWER_FIT_RATIO,
      maxScale: 1
    });

    expect(inlineSmallScale).toBe(1);
  });
});
