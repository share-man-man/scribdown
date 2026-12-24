/**
 * 目录侧栏拖拽调宽控制器：负责手柄 DOM 构建、指针拖拽、双击重置、
 * 键盘微调、窗口缩放自适应夹取与本地存储持久化。
 */

import {
  SCRIBDOWN_TOC_RESIZER_CLASS_NAME,
  SCRIBDOWN_TOC_RESIZING_CLASS_NAME,
  TOC_WIDTH_DEFAULT_PX,
  TOC_WIDTH_MAX_PX,
  TOC_WIDTH_MIN_PX,
  t
} from "@scribdown/shared";

import { applyTocWidth, clampTocWidth, loadTocWidth, saveTocWidth } from "./preferences";

/** 键盘调整目录宽度时单次方向键的步进（px）。 */
const TOC_RESIZE_KEYBOARD_STEP_PX = 16;

/**
 * 目录调宽手柄控制句柄。
 */
export interface TocResizerController {
  /** 位于目录侧栏与正文之间的拖拽手柄节点。 */
  element: HTMLDivElement;
  /**
   * 同步手柄显隐状态（仅在目录侧栏展开时占位并允许交互）。
   * @param open 目录侧栏是否展开。
   */
  setOpen: (open: boolean) => void;
  /**
   * 按当前宿主宽度重新夹取并应用目录宽度。
   * @returns 实际生效的宽度（px）。
   */
  syncWidth: () => number;
  /** 卸载窗口 resize 监听。 */
  teardown: () => void;
}

/**
 * 创建目录侧栏拖拽调宽手柄并绑定指针/键盘/缩放交互。
 * 宽度写入 toc-host 的 CSS 自定义属性，窗口缩窄时按宿主占比自动夹取但保留用户意图宽度，
 * 待窗口重新变宽后可自动恢复。
 * @param ownerDocument 目标文档对象。
 * @param hostElement 目录宿主容器（已挂上 `.scribdown-toc-host`）。
 * @returns 目录调宽手柄控制句柄。
 */
export function createTocResizer(
  ownerDocument: Document,
  hostElement: HTMLElement
): TocResizerController {
  /** 目录与正文之间的拖拽调宽手柄（flex 流中的独立 item，随侧栏一起展开 / 收起）。 */
  const resizerElement = ownerDocument.createElement("div");
  resizerElement.className = SCRIBDOWN_TOC_RESIZER_CLASS_NAME;
  // 关键步骤：以 separator 语义暴露给辅助技术，并支持键盘左右方向键微调宽度。
  resizerElement.setAttribute("role", "separator");
  resizerElement.setAttribute("aria-orientation", "vertical");
  resizerElement.setAttribute("aria-label", t("toolbar.tocResize"));
  resizerElement.setAttribute("aria-valuemin", String(TOC_WIDTH_MIN_PX));
  resizerElement.setAttribute("aria-valuemax", String(TOC_WIDTH_MAX_PX));
  resizerElement.tabIndex = 0;

  /** 用户意图宽度（px），未经宿主占比上限夹取，作为窗口缩放后的恢复基准。 */
  let preferredTocWidth = clampTocWidth(loadTocWidth(ownerDocument), 0);

  /**
   * 按当前宿主宽度夹取并应用目录宽度，同时同步无障碍取值。
   * @returns 实际生效的宽度（px）。
   */
  const syncWidth = (): number => {
    /** 本次实际生效的宽度（px）。 */
    const appliedWidth = clampTocWidth(preferredTocWidth, hostElement.clientWidth);
    applyTocWidth(hostElement, appliedWidth);
    resizerElement.setAttribute("aria-valuenow", String(appliedWidth));
    return appliedWidth;
  };

  /**
   * 更新用户意图宽度并立即生效。
   * @param nextWidth 期望宽度（px）。
   * @param persist 是否写入 localStorage（拖拽过程中传 false，结束时统一持久化）。
   * @returns 实际生效的宽度（px）。
   */
  const setTocWidth = (nextWidth: number, persist: boolean): number => {
    preferredTocWidth = clampTocWidth(nextWidth, hostElement.clientWidth);
    if (persist) {
      saveTocWidth(ownerDocument, preferredTocWidth);
    }
    return syncWidth();
  };

  syncWidth();

  /** 当前拖拽的 pointerId；-1 表示未处于拖拽中。 */
  let dragPointerId = -1;
  /** 拖拽起始点的视口横坐标（px）。 */
  let dragStartX = 0;
  /** 拖拽起始时的目录实际宽度（px）。 */
  let dragStartWidth = 0;

  /** 结束拖拽：清除拖拽态并持久化最终宽度。 */
  const endTocDrag = (): void => {
    if (dragPointerId === -1) {
      return;
    }
    dragPointerId = -1;
    resizerElement.classList.remove("is-dragging");
    hostElement.classList.remove(SCRIBDOWN_TOC_RESIZING_CLASS_NAME);
    saveTocWidth(ownerDocument, preferredTocWidth);
  };

  resizerElement.addEventListener("pointerdown", (event) => {
    // 仅响应主键（鼠标左键 / 触摸 / 笔）拖拽。
    if (event.button !== 0) {
      return;
    }
    dragPointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartWidth = syncWidth();
    resizerElement.classList.add("is-dragging");
    // 关键步骤：拖拽期间给宿主加类屏蔽正文文本选中，避免拖动时误选内容。
    hostElement.classList.add(SCRIBDOWN_TOC_RESIZING_CLASS_NAME);
    // 关键步骤：捕获指针，后续 move / up 即便移出手柄也仍派发到本元素，无需挂 document 监听。
    resizerElement.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  resizerElement.addEventListener("pointermove", (event) => {
    if (event.pointerId !== dragPointerId) {
      return;
    }
    event.preventDefault();
    // 目录在左侧，指针右移即变宽，直接按位移增量计算。
    setTocWidth(dragStartWidth + (event.clientX - dragStartX), false);
  });

  resizerElement.addEventListener("pointerup", endTocDrag);
  resizerElement.addEventListener("pointercancel", endTocDrag);
  resizerElement.addEventListener("lostpointercapture", endTocDrag);

  // 双击手柄恢复默认宽度。
  resizerElement.addEventListener("dblclick", () => {
    setTocWidth(TOC_WIDTH_DEFAULT_PX, true);
  });

  resizerElement.addEventListener("keydown", (event) => {
    // 关键步骤：可聚焦的 separator 需自行处理方向键调节；Home 恢复默认宽度。
    if (event.key === "ArrowLeft") {
      setTocWidth(preferredTocWidth - TOC_RESIZE_KEYBOARD_STEP_PX, true);
    } else if (event.key === "ArrowRight") {
      setTocWidth(preferredTocWidth + TOC_RESIZE_KEYBOARD_STEP_PX, true);
    } else if (event.key === "Home") {
      setTocWidth(TOC_WIDTH_DEFAULT_PX, true);
    } else {
      return;
    }
    event.preventDefault();
  });

  /** 当前文档所属窗口，用于监听视口尺寸变化。 */
  const ownerWindow = ownerDocument.defaultView;
  /** 窗口尺寸变化时按新的宿主宽度重新夹取（用户意图宽度保持不变）。 */
  const handleHostResize = (): void => {
    syncWidth();
  };
  ownerWindow?.addEventListener("resize", handleHostResize, { passive: true });

  return {
    element: resizerElement,
    setOpen(open) {
      // 关键步骤：手柄只在展开态占位 / 可交互，收起时同步塌陷，避免正文左侧留下空条。
      resizerElement.classList.toggle("is-open", open);
    },
    syncWidth,
    teardown() {
      ownerWindow?.removeEventListener("resize", handleHostResize);
    }
  };
}
