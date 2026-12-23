// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createDocumentDialogHost } from "./dialog-host";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("createDocumentDialogHost", () => {
  it("opens, reattaches when detached, forwards non-Escape keys, and closes cleanly", () => {
    /** 关闭清理回调桩。 */
    const onClose = vi.fn();
    /** 键盘事件转发回调桩。 */
    const onKeyDown = vi.fn();
    /** 文档级 dialog 宿主实例。 */
    const host = createDocumentDialogHost(document, {
      className: "test-viewer-dialog",
      ariaLabel: "测试查看器",
      onKeyDown,
      onClose
    });

    // 首次打开自动挂入 body 并降级写入 open 属性（jsdom 默认无 showModal）。
    host.open();
    expect(host.dialogElement.isConnected).toBe(true);
    expect(host.isOpen()).toBe(true);
    expect(host.dialogElement.getAttribute("aria-modal")).toBe("true");
    expect(host.dialogElement.getAttribute("aria-label")).toBe("测试查看器");

    // 非 Escape 按键转发给 onKeyDown。
    host.dialogElement.dispatchEvent(new KeyboardEvent("keydown", { key: "+", cancelable: true }));
    expect(onKeyDown).toHaveBeenCalledTimes(1);

    // Escape 按键拦截并关闭，仅触发一次 onClose。
    /** 模拟按下 Escape 键。 */
    const escapeEvent = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    host.dialogElement.dispatchEvent(escapeEvent);
    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(host.isOpen()).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);

    // 重复调用 close 或迟到的 close 事件不重复触发 onClose。
    host.close();
    host.dialogElement.dispatchEvent(new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);

    // 宿主整页重渲染移除 dialog 后，再次打开应自动重新挂回 body。
    host.dialogElement.remove();
    expect(host.dialogElement.isConnected).toBe(false);
    host.open();
    expect(host.dialogElement.isConnected).toBe(true);
    expect(host.isOpen()).toBe(true);

    // 打开状态下若迟到派发旧的 close 事件，不应销毁当前新打开实例。
    host.dialogElement.dispatchEvent(new Event("close"));
    expect(onClose).toHaveBeenCalledTimes(1);

    // 点击遮罩空白处（target === dialog）关闭并触发 onClose。
    host.dialogElement.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(host.isOpen()).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
