// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createPanZoomController } from "./pan-zoom-controller";

afterEach(() => {
  document.body.innerHTML = "";
});

/**
 * 构建测试用平移缩放控件与容器夹具。
 * @returns 视口、内容、宿主与按钮 DOM 集合。
 */
function createPanZoomFixture() {
  /** 宿主外层容器。 */
  const hostElement = document.createElement("div");
  /** 可滚动视口。 */
  const viewportElement = document.createElement("div");
  /** 内容节点。 */
  const contentElement = document.createElement("div");
  /** 缩小按钮。 */
  const zoomOutButton = document.createElement("button");
  /** 放大按钮。 */
  const zoomInButton = document.createElement("button");
  /** 重置按钮。 */
  const resetButton = document.createElement("button");
  /** 百分比展示节点。 */
  const zoomValueElement = document.createElement("span");

  viewportElement.appendChild(contentElement);
  hostElement.append(viewportElement, zoomOutButton, zoomValueElement, zoomInButton, resetButton);
  document.body.appendChild(hostElement);

  Object.defineProperties(viewportElement, {
    scrollWidth: { value: 1200, configurable: true },
    clientWidth: { value: 600, configurable: true },
    scrollHeight: { value: 900, configurable: true },
    clientHeight: { value: 400, configurable: true }
  });

  return {
    hostElement,
    viewportElement,
    contentElement,
    zoomOutButton,
    zoomInButton,
    resetButton,
    zoomValueElement
  };
}

describe("createPanZoomController", () => {
  it("handles button zoom, keyboard shortcuts, bounds clamping, and control disabled states", () => {
    /** 测试用 DOM 夹具。 */
    const fixture = createPanZoomFixture();
    /** 尺寸同步回调桩。 */
    const onApplySize = vi.fn();

    /** 平移缩放控制器实例。 */
    const controller = createPanZoomController({
      viewportElement: fixture.viewportElement,
      contentElement: fixture.contentElement,
      stateHostElement: fixture.hostElement,
      draggingClassName: "is-dragging",
      zoomedClassName: "is-zoomed",
      controls: {
        zoomOutButton: fixture.zoomOutButton,
        zoomInButton: fixture.zoomInButton,
        resetButton: fixture.resetButton,
        zoomValueElement: fixture.zoomValueElement
      },
      getZoomBounds: () => ({ min: 0.5, max: 2 }),
      shouldZoomWheel: (event) => event.ctrlKey,
      onApplySize
    });

    controller.refresh();
    expect(controller.getZoom()).toBe(1);
    expect(fixture.zoomValueElement.textContent).toBe("100%");
    expect(fixture.resetButton.disabled).toBe(true);
    expect(fixture.hostElement.classList.contains("is-zoomed")).toBe(false);

    // 点击放大按钮。
    fixture.zoomInButton.click();
    expect(controller.getZoom()).toBe(1.25);
    expect(fixture.zoomValueElement.textContent).toBe("125%");
    expect(fixture.resetButton.disabled).toBe(false);
    expect(fixture.hostElement.classList.contains("is-zoomed")).toBe(true);

    // 越界夹取到最大倍率并禁用放大按钮。
    controller.setZoom(10);
    expect(controller.getZoom()).toBe(2);
    expect(fixture.zoomInButton.disabled).toBe(true);

    // 键盘 0 复位到 100%。
    /** 模拟按下 0 键复位缩放。 */
    const resetKeyEvent = new KeyboardEvent("keydown", { key: "0", cancelable: true });
    expect(controller.handleKeyDown(resetKeyEvent)).toBe(true);
    expect(resetKeyEvent.defaultPrevented).toBe(true);
    expect(controller.getZoom()).toBe(1);
    expect(fixture.resetButton.disabled).toBe(true);

    controller.destroy();
  });

  it("handles drag panning with canDrag guard and intercepts wheel zoom at boundaries", () => {
    /** 测试用 DOM 夹具。 */
    const fixture = createPanZoomFixture();
    /** 是否处于可拖拽模式。 */
    let dragEnabled = false;
    /** 模拟外层容器的滚轮监听器。 */
    const outerWheelSpy = vi.fn();
    fixture.hostElement.addEventListener("wheel", outerWheelSpy);

    /** 平移缩放控制器实例（模拟 Mermaid 拖拽模式行为）。 */
    const controller = createPanZoomController({
      viewportElement: fixture.viewportElement,
      contentElement: fixture.contentElement,
      stateHostElement: fixture.hostElement,
      draggingClassName: "is-dragging",
      controls: {
        zoomOutButton: fixture.zoomOutButton,
        zoomInButton: fixture.zoomInButton,
        resetButton: fixture.resetButton,
        zoomValueElement: fixture.zoomValueElement
      },
      getZoomBounds: () => ({ min: 1, max: 1 }),
      canDrag: () => dragEnabled,
      shouldZoomWheel: () => dragEnabled,
      stopWheelPropagation: true,
      onApplySize: vi.fn()
    });

    // 非拖拽模式下不启动拖拽。
    fixture.viewportElement.dispatchEvent(
      new MouseEvent("pointerdown", { button: 0, clientX: 100, clientY: 100, cancelable: true })
    );
    expect(fixture.hostElement.classList.contains("is-dragging")).toBe(false);

    // 开启拖拽模式后，滚轮即便已达边界也被拦截且不向外冒泡。
    dragEnabled = true;
    /** 模拟滚轮事件。 */
    const wheelEvent = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      deltaY: 10
    });
    fixture.viewportElement.dispatchEvent(wheelEvent);
    expect(wheelEvent.defaultPrevented).toBe(true);
    expect(outerWheelSpy).not.toHaveBeenCalled();

    // 拖拽模式下平移更新 scrollLeft / scrollTop。
    fixture.viewportElement.scrollLeft = 200;
    fixture.viewportElement.scrollTop = 150;
    /** 指针按下事件。 */
    const pointerDownEvent = new MouseEvent("pointerdown", {
      button: 0,
      clientX: 100,
      clientY: 100,
      cancelable: true
    });
    fixture.viewportElement.dispatchEvent(pointerDownEvent);
    expect(fixture.hostElement.classList.contains("is-dragging")).toBe(true);

    fixture.viewportElement.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 60, clientY: 130 })
    );
    expect(fixture.viewportElement.scrollLeft).toBe(240);
    expect(fixture.viewportElement.scrollTop).toBe(120);

    fixture.viewportElement.dispatchEvent(new MouseEvent("pointerup"));
    expect(fixture.hostElement.classList.contains("is-dragging")).toBe(false);

    controller.destroy();
  });
});
