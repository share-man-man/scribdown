/**
 * 工具栏侧向手绘浮层选择器工厂：
 * 统一「页面宽度」「主题」「语言」三组侧向弹出选择器的 DOM 结构、互斥展开状态与无障碍属性。
 */

import {
  CRAYON_STROKE_CLASS_NAME,
  FRAME_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME,
  type UiIconVariant
} from "@scribdown/shared";

import { createUiIconMarkup } from "../shared/ui-icon";

/**
 * 侧向弹出选择器的单个选项定义。
 */
export interface PopoverSelectOption<T> {
  /** 选项业务值。 */
  value: T;
  /** 选项展示文案。 */
  label: string;
}

/**
 * 创建侧向弹出选择器的配置入参。
 */
export interface PopoverSelectConfig<T> {
  /** 分组语义修饰类名（如宽度、主题、语言分组类）。 */
  groupModifierClassName: string;
  /** 触发行左侧手绘图标变体。 */
  iconVariant: UiIconVariant;
  /** 触发行标题文案。 */
  label: string;
  /** 可选列表。 */
  options: readonly PopoverSelectOption<T>[];
  /** 初始选中值。 */
  selectedValue: T;
  /** 初始触发行展示值；缺省时自动取选中项文案。 */
  selectedLabel?: string;
  /**
   * 选中某个选项后触发的回调（回调前已收起浮层并同步选中态）。
   * @param option 被点击的选项。
   * @param isChanged 是否切换到了与此前不同的值。
   */
  onSelect: (option: PopoverSelectOption<T>, isChanged: boolean) => void;
}

/**
 * 单个侧向弹出选择器的外部控制句柄。
 */
export interface PopoverSelectController<T> {
  /** 完整分组根元素（包含触发行与侧向浮层）。 */
  element: HTMLDivElement;
  /** 触发行按钮元素。 */
  triggerElement: HTMLButtonElement;
  /** 返回当前浮层是否处于展开态。 */
  isOpen: () => boolean;
  /** 收起当前浮层并同步 `aria-expanded`。 */
  close: () => void;
  /** 以代码方式更新当前选中值与触发行文本。 */
  setSelectedValue: (value: T) => void;
}

/**
 * 多个侧向弹出选择器的互斥协调器：确保同一菜单内最多只有一个浮层处于展开态。
 */
export interface PopoverSelectCoordinator {
  /**
   * 记录指定选择器已展开，并自动关闭之前处于展开态的其他选择器。
   * @param controller 新展开的选择器句柄。
   */
  activate: (controller: PopoverSelectController<unknown>) => void;
  /**
   * 通知指定选择器已收起，若其正处于激活槽位则清空记录。
   * @param controller 已收起的选择器句柄。
   */
  deactivate: (controller: PopoverSelectController<unknown>) => void;
  /** 收起当前激活的侧向浮层（若有）。 */
  closeAll: () => void;
}

/**
 * 创建侧向弹出选择器互斥协调器。
 * @returns 协调器实例。
 */
export function createPopoverSelectCoordinator(): PopoverSelectCoordinator {
  /** 当前唯一处于展开态的侧向选择器，未展开任何浮层时为 null。 */
  let activeController: PopoverSelectController<unknown> | null = null;

  return {
    activate(controller) {
      if (activeController && activeController !== controller) {
        activeController.close();
      }
      activeController = controller;
    },
    deactivate(controller) {
      if (activeController === controller) {
        activeController = null;
      }
    },
    closeAll() {
      /** 暂存当前激活选择器引用，避免 close 内部回调改写状态。 */
      const current = activeController;
      activeController = null;
      current?.close();
    }
  };
}

/**
 * 创建一组带手绘边框浮层的侧向弹出选择器（触发行 + 非滚动九宫格外壳 + 可滚动 listbox）。
 * @param ownerDocument 目标文档对象。
 * @param config 选择器配置。
 * @param coordinator 可选的互斥协调器；传入后打开本浮层会自动关闭同组其他浮层。
 * @returns 选择器控制句柄。
 */
export function createPopoverSelect<T>(
  ownerDocument: Document,
  config: PopoverSelectConfig<T>,
  coordinator?: PopoverSelectCoordinator
): PopoverSelectController<T> {
  /** 当前选中的值。 */
  let currentValue: T = config.selectedValue;
  /** 选中项左侧对勾手绘图标 HTML。 */
  const checkIconMarkup = createUiIconMarkup("check");

  /** 分组根容器（包裹触发行与侧向浮层）。 */
  const groupElement = ownerDocument.createElement("div");
  groupElement.className = [
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CLASS_NAME,
    SCRIBDOWN_TOOLBAR_MENU_GROUP_POPOVER_CLASS_NAME,
    config.groupModifierClassName
  ].join(" ");

  /** 下拉触发行按钮：左侧 icon + 标题，右侧当前值 + chevron。 */
  const triggerElement = ownerDocument.createElement("button");
  triggerElement.type = "button";
  triggerElement.className = `${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME} ${SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME}--select ${CRAYON_STROKE_CLASS_NAME}`;
  triggerElement.setAttribute("role", "menuitem");
  triggerElement.setAttribute("aria-haspopup", "listbox");
  triggerElement.setAttribute("aria-expanded", "false");

  /** 触发行标题文本节点。 */
  const labelElement = ownerDocument.createElement("span");
  labelElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_LABEL_CLASS_NAME;
  labelElement.textContent = config.label;

  /** 初始匹配到的选中项。 */
  const initialOption = config.options.find((option) => option.value === currentValue);
  /** 触发行右侧当前值展示节点。 */
  const valueElement = ownerDocument.createElement("span");
  valueElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_VALUE_CLASS_NAME;
  valueElement.textContent = config.selectedLabel ?? initialOption?.label ?? "";

  /** 触发行右侧展开指示箭头。 */
  const chevronElement = ownerDocument.createElement("span");
  chevronElement.className = SCRIBDOWN_TOOLBAR_MENU_SELECT_CHEVRON_CLASS_NAME;
  chevronElement.setAttribute("aria-hidden", "true");

  triggerElement.innerHTML = createUiIconMarkup(config.iconVariant);
  triggerElement.append(labelElement, valueElement, chevronElement);
  groupElement.appendChild(triggerElement);

  /** 可滚动选项列表容器（role=listbox）。 */
  const choicesElement = ownerDocument.createElement("div");
  choicesElement.classList.add(
    SCRIBDOWN_TOOLBAR_MENU_GROUP_CHOICES_CLASS_NAME,
    SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME
  );
  choicesElement.setAttribute("role", "listbox");

  /** 选项按钮与业务值的对应表，用于快速刷新 aria-selected。 */
  const optionEntries: Array<{ option: PopoverSelectOption<T>; button: HTMLButtonElement }> = [];

  /**
   * 同步当前选中值对应的触发行文本与所有子项的 `aria-selected`。
   * @param nextValue 目标选中值。
   */
  const syncSelectedState = (nextValue: T): void => {
    currentValue = nextValue;
    optionEntries.forEach(({ option, button }) => {
      /** 该选项是否命中当前值。 */
      const isSelected = option.value === nextValue;
      button.setAttribute("aria-selected", String(isSelected));
      if (isSelected) {
        valueElement.textContent = option.label;
      }
    });
  };

  /**
   * 收起浮层并同步 `aria-expanded` 与协调器状态。
   */
  const close = (): void => {
    groupElement.classList.remove("is-open");
    triggerElement.setAttribute("aria-expanded", "false");
    coordinator?.deactivate(controller as PopoverSelectController<unknown>);
  };

  /** 对外暴露的控制句柄。 */
  const controller: PopoverSelectController<T> = {
    element: groupElement,
    triggerElement,
    isOpen: () => groupElement.classList.contains("is-open"),
    close,
    setSelectedValue: syncSelectedState
  };

  // 关键步骤：渲染全部选项按钮，左侧预留固定勾选占位，避免切换选中态时文案左右抖动。
  config.options.forEach((option) => {
    /** 单个选项按钮。 */
    const subItem = ownerDocument.createElement("button");
    subItem.type = "button";
    subItem.className = `${SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
    subItem.setAttribute("role", "option");
    subItem.setAttribute("aria-selected", String(option.value === currentValue));

    /** 左侧勾选图标占位容器。 */
    const markElement = ownerDocument.createElement("span");
    markElement.className = SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_MARK_CLASS_NAME;
    markElement.setAttribute("aria-hidden", "true");
    markElement.innerHTML = checkIconMarkup;

    /** 选项文案节点。 */
    const itemLabelElement = ownerDocument.createElement("span");
    itemLabelElement.className = SCRIBDOWN_TOOLBAR_MENU_SUB_ITEM_LABEL_CLASS_NAME;
    itemLabelElement.textContent = option.label;

    subItem.append(markElement, itemLabelElement);
    subItem.addEventListener("click", () => {
      /** 本次点击是否改变了选中值。 */
      const isChanged = option.value !== currentValue;
      syncSelectedState(option.value);
      // 关键步骤：选完后先收起当前浮层，更多菜单整体保持开启便于继续调整其他项。
      close();
      config.onSelect(option, isChanged);
    });

    choicesElement.appendChild(subItem);
    optionEntries.push({ option, button: subItem });
  });

  /** 非滚动九宫格手绘外框外壳，包裹内部可滚动 listbox。 */
  const popoverElement = ownerDocument.createElement("div");
  popoverElement.classList.add(SCRIBDOWN_TOOLBAR_MENU_POPOVER_CLASS_NAME, FRAME_CLASS_NAME);
  popoverElement.appendChild(choicesElement);
  groupElement.appendChild(popoverElement);

  // 关键步骤：点击触发行切换本浮层开合，并借助协调器自动收起其他已展开浮层。
  triggerElement.addEventListener("click", () => {
    /** 切换后浮层是否处于展开态。 */
    const opened = groupElement.classList.toggle("is-open");
    triggerElement.setAttribute("aria-expanded", String(opened));
    if (opened) {
      coordinator?.activate(controller as PopoverSelectController<unknown>);
    } else {
      coordinator?.deactivate(controller as PopoverSelectController<unknown>);
    }
  });

  return controller;
}
