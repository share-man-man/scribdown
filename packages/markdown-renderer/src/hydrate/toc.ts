/**
 * 目录（TOC）DOM hydration 与侧栏目录 DOM 构建：
 * 从已渲染 DOM 采集标题、生成与行内 `[TOC]` 同构的目录树 DOM，并绑定分支折叠与锚点滚动交互。
 */

import {
  CRAYON_DOT_CLASS_NAME,
  CRAYON_STROKE_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  TOC_ITEM_CLASS_PREFIX,
  TOC_ITEM_COLLAPSED_CLASS_NAME,
  TOC_LINK_CLASS_NAME,
  TOC_LIST_CLASS_NAME,
  TOC_LIST_NESTED_CLASS_NAME,
  TOC_NAV_CLASS_NAME,
  TOC_TOGGLE_CLASS_NAME,
  t
} from "@scribdown/shared";

import {
  createHeadingIndex,
  createTocItemClassNames,
  createTocTree,
  type TocHeading,
  type TocTreeItem
} from "../pipeline/plugins/toc";
import { findAnchorTargetElement } from "../shared/anchor";

/** 目录折叠按钮已绑定交互的标记 dataset 键，保证 hydrate 幂等。 */
const TOC_TOGGLE_HYDRATED_DATA_KEY = "scribdownTocToggleHydrated";

/** 目录标题链接已绑定平滑滚动的标记 dataset 键，保证 hydrate 幂等。 */
const TOC_LINK_HYDRATED_DATA_KEY = "scribdownTocLinkHydrated";

/**
 * 从已渲染的 DOM 中收集带 id 的标题，转换为目录条目。
 * 与行内 TOC 共用 {@link createHeadingIndex} 生成层级编号。
 * @param rootElement 含 Markdown 渲染结果的根节点。
 * @returns 扁平目录标题条目。
 */
export function collectTocHeadingsFromDom(rootElement: ParentNode): TocHeading[] {
  /** Markdown 渲染容器；rootElement 自身或其后代命中 .scribdown-markdown 时即视为容器。 */
  const markdownContainer =
    rootElement instanceof Element && rootElement.matches(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`)
      ? rootElement
      : rootElement.querySelector<HTMLElement>(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`);
  if (!markdownContainer) {
    return [];
  }

  /** 渲染区域内所有带 id 的标题元素。 */
  const headingElements = Array.from(
    markdownContainer.querySelectorAll<HTMLHeadingElement>(
      "h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]"
    )
  );
  /** 收集结果。 */
  const tocHeadings: TocHeading[] = [];
  /** 各标题层级的计数器。 */
  const headingIndexCounts = Array.from({ length: 7 }, () => 0);
  /** 文档内首个标题的层级，作为目录序号根层级。 */
  let rootHeadingDepth: number | undefined;

  for (const headingElement of headingElements) {
    /** 从标签名解析出的当前标题层级（h1..h6）。 */
    const headingDepth = parseInt(headingElement.tagName.slice(1), 10);
    if (!Number.isFinite(headingDepth)) {
      continue;
    }

    /** 标题可见文本。 */
    const headingText = headingElement.textContent?.trim() ?? "";
    /** 标题锚点 id。 */
    const headingId = headingElement.id;
    /** 与行内 TOC 共用的层级编号。 */
    const headingIndex = createHeadingIndex(
      headingDepth,
      headingIndexCounts,
      rootHeadingDepth ?? headingDepth
    );
    rootHeadingDepth = rootHeadingDepth ?? headingDepth;

    tocHeadings.push({
      depth: headingDepth,
      id: headingId,
      index: headingIndex,
      text: headingText || headingId
    });
  }

  return tocHeadings;
}

/**
 * 用与行内 TOC 完全一致的结构构建目录 `nav` 节点（工具栏侧栏复用）。
 * @param ownerDocument 目标 document。
 * @param tocTreeItems 目录树根节点集合。
 * @returns 含完整目录列表的 nav 元素。
 */
export function createTocNavElement(
  ownerDocument: Document,
  tocTreeItems: TocTreeItem[]
): HTMLElement {
  /** 目录导航容器节点。 */
  const navElement = ownerDocument.createElement("nav");
  navElement.setAttribute("aria-label", t("toc.label"));
  navElement.className = TOC_NAV_CLASS_NAME;
  navElement.appendChild(createTocListElement(ownerDocument, tocTreeItems, false));
  return navElement;
}

/**
 * 构造目录列表元素，与行内 TOC 的 `ol` 结构保持一致。
 * @param ownerDocument 目标 document。
 * @param tocItems 当前层级的目录条目。
 * @param isNested 是否为嵌套列表。
 * @returns `ol` 列表元素。
 */
function createTocListElement(
  ownerDocument: Document,
  tocItems: TocTreeItem[],
  isNested: boolean
): HTMLOListElement {
  /** 目录有序列表节点。 */
  const listElement = ownerDocument.createElement("ol");
  listElement.className = isNested
    ? `${TOC_LIST_CLASS_NAME} ${TOC_LIST_NESTED_CLASS_NAME}`
    : TOC_LIST_CLASS_NAME;

  for (const tocItem of tocItems) {
    listElement.appendChild(createTocListItemElement(ownerDocument, tocItem));
  }

  return listElement;
}

/**
 * 构造目录列表项（`li`）：叶子与分支共用同一个标题链接 `<a href="#id">`。
 * @param ownerDocument 目标 document。
 * @param tocItem 当前目录条目。
 * @returns `li` 元素。
 */
function createTocListItemElement(ownerDocument: Document, tocItem: TocTreeItem): HTMLLIElement {
  /** 当前条目是否拥有可折叠的子层级。 */
  const hasChildren = tocItem.children.length > 0;
  /** 目录列表项节点。 */
  const itemElement = ownerDocument.createElement("li");
  itemElement.className = createTocItemClassNames(tocItem.depth, hasChildren).join(" ");
  itemElement.dataset.tocIndex = tocItem.index;

  // 分支：标题前插入独立折叠按钮。
  if (hasChildren) {
    /** 分支折叠按钮。 */
    const toggleElement = ownerDocument.createElement("button");
    toggleElement.type = "button";
    toggleElement.className = `${TOC_TOGGLE_CLASS_NAME} ${CRAYON_DOT_CLASS_NAME}`;
    toggleElement.setAttribute("aria-expanded", "true");
    toggleElement.setAttribute("aria-label", t("toc.toggle"));
    itemElement.appendChild(toggleElement);
  }

  /** 标题跳转链接。 */
  const linkElement = ownerDocument.createElement("a");
  linkElement.className = `${TOC_LINK_CLASS_NAME} ${CRAYON_STROKE_CLASS_NAME}`;
  linkElement.href = `#${tocItem.id}`;
  linkElement.textContent = tocItem.text;
  itemElement.appendChild(linkElement);

  // 分支：标题后插入嵌套子列表。
  if (hasChildren) {
    itemElement.appendChild(createTocListElement(ownerDocument, tocItem.children, true));
  }

  return itemElement;
}

/**
 * 为目录绑定运行时交互（行内 TOC 与工具栏侧栏共用）：分支折叠按钮与锚点跳转。
 * 幂等：已绑定过的元素跳过，可安全在每次 hydrate / 挂载时重复调用。
 * @param rootElement 含目录结构的根节点。
 * @param scrollToHeading 跳转到目标标题的滚动实现（由宿主注入）。
 */
export function hydrateToc(
  rootElement: ParentNode,
  scrollToHeading: (targetElement: HTMLElement) => void
): void {
  /** 根节点内所有目录折叠按钮。 */
  const toggleElements = rootElement.querySelectorAll<HTMLButtonElement>(
    `button.${TOC_TOGGLE_CLASS_NAME}`
  );

  toggleElements.forEach((toggleElement) => {
    if (toggleElement.dataset[TOC_TOGGLE_HYDRATED_DATA_KEY] === "true") {
      return;
    }
    toggleElement.dataset[TOC_TOGGLE_HYDRATED_DATA_KEY] = "true";

    toggleElement.addEventListener("click", () => {
      /** 按钮所属的目录条目。 */
      const itemElement = toggleElement.closest<HTMLLIElement>(`.${TOC_ITEM_CLASS_PREFIX}`);
      if (!itemElement) {
        return;
      }
      /** 切换后是否处于折叠态。 */
      const nextCollapsed = !itemElement.classList.contains(TOC_ITEM_COLLAPSED_CLASS_NAME);
      itemElement.classList.toggle(TOC_ITEM_COLLAPSED_CLASS_NAME, nextCollapsed);
      // 关键步骤：aria-expanded 与折叠态保持同步，供无障碍读屏与 CSS 箭头朝向使用。
      toggleElement.setAttribute("aria-expanded", String(!nextCollapsed));
    });
  });

  /** 根节点内所有目录标题跳转链接。 */
  const linkElements = rootElement.querySelectorAll<HTMLAnchorElement>(`a.${TOC_LINK_CLASS_NAME}`);

  linkElements.forEach((linkElement) => {
    if (linkElement.dataset[TOC_LINK_HYDRATED_DATA_KEY] === "true") {
      return;
    }
    linkElement.dataset[TOC_LINK_HYDRATED_DATA_KEY] = "true";

    linkElement.addEventListener("click", (event) => {
      // 关键步骤：拦截原生 hash 跳转，改由宿主注入的 scrollToHeading 滚动定位。
      event.preventDefault();
      /** 链接所属 document。 */
      const ownerDocument = linkElement.ownerDocument;
      /** 目标标题 id（去掉前导 #）。 */
      const rawTargetId = (linkElement.getAttribute("href") ?? "").slice(1);
      if (!rawTargetId) {
        return;
      }
      /** 目标标题元素：统一由 findAnchorTargetElement 执行原文匹配与解码兜底。 */
      const targetElement = findAnchorTargetElement(ownerDocument, rawTargetId);
      if (targetElement) {
        scrollToHeading(targetElement);
      }
    });
  });
}

export { createTocTree, type TocHeading, type TocTreeItem };
