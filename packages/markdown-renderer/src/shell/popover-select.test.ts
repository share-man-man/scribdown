// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FRAME_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME
} from "@scribdown/shared";

import { createPopoverSelect, createPopoverSelectCoordinator } from "./popover-select";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("createPopoverSelect", () => {
  it("keeps only one popover open via shared coordinator and updates selection state", () => {
    /** 侧向浮层互斥协调器。 */
    const coordinator = createPopoverSelectCoordinator();
    /** 宽度选择回调桩。 */
    const onWidthSelect = vi.fn();
    /** 主题选择回调桩。 */
    const onThemeSelect = vi.fn();

    /** 宽度侧向选择器实例。 */
    const widthSelect = createPopoverSelect(
      document,
      {
        groupModifierClassName: SCRIBDOWN_TOOLBAR_MENU_GROUP_WIDTH_CLASS_NAME,
        iconVariant: "width",
        label: "页面宽度",
        options: [
          { value: "680px", label: "680" },
          { value: "840px", label: "840" }
        ],
        selectedValue: "840px",
        onSelect: onWidthSelect
      },
      coordinator
    );

    /** 主题侧向选择器实例。 */
    const themeSelect = createPopoverSelect(
      document,
      {
        groupModifierClassName: SCRIBDOWN_TOOLBAR_MENU_GROUP_THEME_CLASS_NAME,
        iconVariant: "theme",
        label: "主题",
        options: [
          { value: "light", label: "浅色" },
          { value: "dark", label: "深色" }
        ],
        selectedValue: "light",
        onSelect: onThemeSelect
      },
      coordinator
    );

    document.body.append(widthSelect.element, themeSelect.element);

    // 浮层外壳应挂载手绘九宫格边框基类并包裹 listbox。
    expect(
      widthSelect.element.querySelector(
        `.${SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME}.${FRAME_CLASS_NAME} > [role="listbox"]`
      )
    ).not.toBeNull();

    // 展开宽度后展开主题，宽度浮层自动收起。
    widthSelect.triggerElement.click();
    expect(widthSelect.isOpen()).toBe(true);
    expect(widthSelect.triggerElement.getAttribute("aria-expanded")).toBe("true");

    themeSelect.triggerElement.click();
    expect(widthSelect.isOpen()).toBe(false);
    expect(widthSelect.triggerElement.getAttribute("aria-expanded")).toBe("false");
    expect(themeSelect.isOpen()).toBe(true);

    // 选中深色主题：触发回调、更新显示文案与 aria-selected，并自动关闭浮层。
    /** 深色主题选项按钮。 */
    const darkOptionButton =
      themeSelect.element.querySelectorAll<HTMLButtonElement>('[role="option"]')[1];
    darkOptionButton?.click();
    expect(onThemeSelect).toHaveBeenCalledWith({ value: "dark", label: "深色" }, true);
    expect(themeSelect.isOpen()).toBe(false);
    expect(themeSelect.triggerElement.textContent).toContain("深色");
    expect(darkOptionButton?.getAttribute("aria-selected")).toBe("true");

    // 再次点击当前已选中的深色主题，isChanged 应为 false。
    themeSelect.triggerElement.click();
    darkOptionButton?.click();
    expect(onThemeSelect).toHaveBeenLastCalledWith({ value: "dark", label: "深色" }, false);

    // coordinator.closeAll 统一收起当前展开浮层。
    widthSelect.triggerElement.click();
    expect(widthSelect.isOpen()).toBe(true);
    coordinator.closeAll();
    expect(widthSelect.isOpen()).toBe(false);
  });
});
