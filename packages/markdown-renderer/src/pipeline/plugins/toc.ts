/**
 * 目录（TOC）纯管线插件：收集标题、生成锚点、构造目录树并把独占段落的 `[TOC]` 替换为目录。
 */

import {
  CRAYON_DOT_CLASS_NAME,
  CRAYON_STROKE_CLASS_NAME,
  DISCLOSURE_SUMMARY_CLASS_NAME,
  FRAME_CLASS_NAME,
  FRAME_PENCIL_CLASS_NAME,
  HEADING_MARK_CLASS_NAME,
  TOC_CLASS_NAME,
  TOC_ITEM_BRANCH_CLASS_NAME,
  TOC_ITEM_CLASS_PREFIX,
  TOC_LINK_CLASS_NAME,
  TOC_LIST_CLASS_NAME,
  TOC_LIST_NESTED_CLASS_NAME,
  TOC_NAV_CLASS_NAME,
  TOC_SUMMARY_CLASS_NAME,
  TOC_TOGGLE_CLASS_NAME,
  t
} from "@scribdown/shared";

import GithubSlugger from "github-slugger";
import type { Link, Paragraph, Root } from "mdast";
import { visit } from "unist-util-visit";

import { extractNodeText, type Toc, type TocItem, type TocList, type TocToggle } from "./ast";

/**
 * 目录中的单个标题条目。
 */
export interface TocHeading {
  depth: number;
  id: string;
  index: string;
  text: string;
}

/**
 * 目录树中的单个标题条目。
 */
export interface TocTreeItem extends TocHeading {
  children: TocTreeItem[];
}

/** `[TOC]` 占位符匹配规则：仅处理独占一段的目录标记。 */
const TOC_MARKER_PATTERN = /^\s*\[toc]\s*$/i;

/** 空标题生成锚点时使用的前缀。 */
const EMPTY_HEADING_SLUG_PREFIX = "section";

/**
 * remark 插件：收集标题、生成标题锚点，并把独占一段的 `[TOC]` 替换为目录。
 * @returns Markdown AST 转换器。
 */
export function remarkTableOfContents(): (tree: Root) => void {
  return (tree: Root) => {
    /** 标题条目，同时会在收集时写入 heading id。 */
    const tocHeadings = collectTocHeadings(tree);
    // 关键步骤：用目录节点替换所有独占一段的 [TOC]。
    replaceTocMarkers(tree, tocHeadings);
  };
}

/**
 * 收集文档标题并给标题节点写入稳定 id。
 * @param tree Markdown 根节点。
 * @returns 可用于渲染目录的标题列表。
 */
function collectTocHeadings(tree: Root): TocHeading[] {
  /** 标题锚点生成器：与 GitHub / VS Code 内置预览同源。 */
  const headingSlugger = new GithubSlugger();
  /** 收集到的目录标题条目。 */
  const tocHeadings: TocHeading[] = [];
  /** 各标题层级的计数器，用于生成 `1` / `1.1` / `1.1.1` 目录序号。 */
  const headingIndexCounts = Array.from({ length: 7 }, () => 0);
  /** 文档内最浅标题层级，用作目录序号的根层级。 */
  let rootHeadingDepth: number | undefined;

  visit(tree, "heading", (node) => {
    /** 当前标题层级。 */
    const headingDepth = node.depth;
    /** 从标题行内节点提取的纯文本。 */
    const headingText = extractNodeText(node).trim();
    /** 去重后的标题锚点。 */
    const headingId = createHeadingId(headingSlugger, headingText, tocHeadings.length + 1);
    /** 层级化目录编号。 */
    const headingIndex = createHeadingIndex(
      headingDepth,
      headingIndexCounts,
      rootHeadingDepth ?? headingDepth
    );

    rootHeadingDepth = rootHeadingDepth ?? headingDepth;

    node.data = {
      ...node.data,
      hProperties: {
        ...node.data?.hProperties,
        id: headingId
      }
    };

    // 关键步骤：把标题行内内容包进一个 inline 元素，让样式可借助 box-decoration-break 复制多行高亮。
    node.children = [
      {
        type: "headingMark",
        data: {
          hName: "span",
          hProperties: {
            className: [HEADING_MARK_CLASS_NAME]
          }
        },
        children: node.children
      }
    ];

    tocHeadings.push({
      depth: headingDepth,
      id: headingId,
      index: headingIndex,
      text: headingText || headingId
    });
  });

  return tocHeadings;
}

/**
 * 将 `[TOC]` 段落替换为目录节点。
 * @param tree Markdown 根节点。
 * @param tocHeadings 目录标题条目。
 */
function replaceTocMarkers(tree: Root, tocHeadings: TocHeading[]): void {
  visit(tree, "paragraph", (node, index, parent) => {
    if (parent === undefined || index === undefined || !isTocMarkerParagraph(node)) {
      return;
    }

    parent.children[index] = createTocNode(tocHeadings, node);
  });
}

/**
 * 判断段落是否是独占的 `[TOC]` 标记。
 * @param node 待判断段落节点。
 * @returns 当前节点是否为目录占位段落。
 */
function isTocMarkerParagraph(node: Paragraph): boolean {
  if (node.children.length !== 1) {
    return false;
  }

  /** 段落内唯一的行内节点。 */
  const onlyChild = node.children[0];
  return onlyChild.type === "text" && TOC_MARKER_PATTERN.test(onlyChild.value);
}

/**
 * 创建目录容器节点。
 * @param tocHeadings 目录标题条目。
 * @param markerNode `[TOC]` 标记段落节点，用于保留源码位置。
 * @returns 可被 `remark-rehype` 转换为 `details` 的 Markdown 节点。
 */
function createTocNode(tocHeadings: TocHeading[], markerNode: Paragraph): Toc {
  /** 层级化后的目录条目，用于生成可折叠分支。 */
  const tocTree = createTocTree(tocHeadings);

  return {
    type: "toc",
    // 关键步骤：保留 [TOC] 标记段落的源码位置，使 remarkSourceLine 能为目录标注 data-source-line。
    position: markerNode.position,
    data: {
      hName: "details",
      hProperties: {
        // 关键步骤：目录根显式 opt-in 8px 铅笔圆角边框，再由 toc.css 叠加目录自身样式。
        className: [TOC_CLASS_NAME, FRAME_CLASS_NAME, FRAME_PENCIL_CLASS_NAME]
      }
    },
    children: [
      {
        type: "tocSummary",
        data: {
          hName: "summary",
          hProperties: {
            className: [TOC_SUMMARY_CLASS_NAME, DISCLOSURE_SUMMARY_CLASS_NAME]
          }
        },
        children: [
          {
            type: "text",
            value: t("toc.label")
          }
        ]
      },
      {
        type: "tocNav",
        data: {
          hName: "nav",
          hProperties: {
            ariaLabel: t("toc.label"),
            className: [TOC_NAV_CLASS_NAME]
          }
        },
        children: [createTocListNode(tocTree, false)]
      }
    ]
  };
}

/**
 * 将扁平标题列表转换为目录树。
 * @param tocHeadings 扁平目录标题条目。
 * @returns 可生成嵌套目录的树形条目。
 */
export function createTocTree(tocHeadings: TocHeading[]): TocTreeItem[] {
  /** 目录根节点集合。 */
  const rootItems: TocTreeItem[] = [];
  /** 当前遍历路径上的分支栈。 */
  const itemStack: TocTreeItem[] = [];

  for (let headingIndex = 0; headingIndex < tocHeadings.length; headingIndex += 1) {
    /** 当前遍历到的标题条目。 */
    const tocHeading = tocHeadings[headingIndex];
    /** 当前标题转换后的树节点。 */
    const tocTreeItem: TocTreeItem = {
      ...tocHeading,
      children: []
    };

    // 关键步骤：回退到比当前标题更浅的父级。
    while (itemStack.length > 0 && itemStack[itemStack.length - 1].depth >= tocTreeItem.depth) {
      itemStack.pop();
    }

    if (itemStack.length === 0) {
      rootItems.push(tocTreeItem);
    } else {
      itemStack[itemStack.length - 1].children.push(tocTreeItem);
    }

    itemStack.push(tocTreeItem);
  }

  return rootItems;
}

/**
 * 创建目录列表节点。
 * @param tocItems 当前层级的目录条目。
 * @param isNested 是否为嵌套列表。
 * @returns Markdown 列表节点。
 */
function createTocListNode(tocItems: TocTreeItem[], isNested: boolean): TocList {
  /** 当前目录列表需要输出的类名。 */
  const tocListClassNames = isNested
    ? [TOC_LIST_CLASS_NAME, TOC_LIST_NESTED_CLASS_NAME]
    : [TOC_LIST_CLASS_NAME];

  return {
    type: "tocList",
    data: {
      hName: "ol",
      hProperties: {
        className: tocListClassNames
      }
    },
    children: tocItems.map(createTocListItem)
  };
}

/**
 * 创建目录列表项。
 * @param tocItem 目录树条目。
 * @returns Markdown 列表项节点。
 */
function createTocListItem(tocItem: TocTreeItem): TocItem {
  /** 当前条目是否拥有可折叠的子层级。 */
  const hasChildren = tocItem.children.length > 0;
  /** 当前目录条目的 class 列表。 */
  const tocItemClassNames = createTocItemClassNames(tocItem.depth, hasChildren);

  /** 列表项子节点：分支额外包含折叠按钮与嵌套列表。 */
  const itemChildren: TocItem["children"] = hasChildren
    ? [createTocToggleNode(), createTocLinkNode(tocItem), createTocListNode(tocItem.children, true)]
    : [createTocLinkNode(tocItem)];

  return {
    type: "tocItem",
    data: {
      hName: "li",
      hProperties: {
        dataTocIndex: tocItem.index,
        className: tocItemClassNames
      }
    },
    children: itemChildren
  };
}

/**
 * 生成目录条目所需的 class 列表，行内 TOC 与工具栏抽屉共用。
 * @param depth 标题原始层级。
 * @param hasChildren 是否拥有可折叠子层级。
 * @returns class 列表。
 */
export function createTocItemClassNames(depth: number, hasChildren: boolean): string[] {
  return [
    TOC_ITEM_CLASS_PREFIX,
    `${TOC_ITEM_CLASS_PREFIX}--depth-${depth}`,
    ...(hasChildren ? [TOC_ITEM_BRANCH_CLASS_NAME] : [])
  ];
}

/**
 * 创建目录分支的折叠按钮节点（与标题链接分离，专职展开/折叠）。
 * @returns 可被 `remark-rehype` 转换为 `button` 的 Markdown 节点。
 */
function createTocToggleNode(): TocToggle {
  return {
    type: "tocToggle",
    data: {
      hName: "button",
      hProperties: {
        type: "button",
        className: [TOC_TOGGLE_CLASS_NAME, CRAYON_DOT_CLASS_NAME],
        ariaExpanded: "true",
        ariaLabel: t("toc.toggle")
      }
    },
    children: []
  };
}

/**
 * 创建目录条目的标题跳转链接（叶子与分支共用）。
 * @param tocItem 目录树条目。
 * @returns Markdown 链接节点。
 */
function createTocLinkNode(tocItem: TocTreeItem): Link {
  return {
    type: "link",
    url: `#${tocItem.id}`,
    data: {
      hProperties: {
        className: [TOC_LINK_CLASS_NAME, CRAYON_STROKE_CLASS_NAME]
      }
    },
    children: [
      {
        type: "text",
        value: tocItem.text
      }
    ]
  };
}

/**
 * 生成去重后的标题锚点 id。
 * @param headingSlugger 当前文档的 slugger 实例。
 * @param headingText 标题文本。
 * @param fallbackIndex 空标题回退序号。
 * @returns 唯一标题锚点。
 */
function createHeadingId(
  headingSlugger: GithubSlugger,
  headingText: string,
  fallbackIndex: number
): string {
  /** github-slugger 生成的基础 slug。 */
  const baseSlug = headingSlugger.slug(headingText);
  if (baseSlug) {
    return baseSlug;
  }

  // 关键步骤：空 slug 走回退命名，也经 slugger 登记，与后续同名标题保持互斥。
  return headingSlugger.slug(`${EMPTY_HEADING_SLUG_PREFIX}-${fallbackIndex}`);
}

/**
 * 根据标题层级生成目录编号，行内 TOC 与工具栏抽屉共用。
 * @param headingDepth 当前标题层级。
 * @param headingIndexCounts 各标题层级已出现次数。
 * @param rootHeadingDepth 目录根标题层级。
 * @returns 层级化目录编号。
 */
export function createHeadingIndex(
  headingDepth: number,
  headingIndexCounts: number[],
  rootHeadingDepth: number
): string {
  /** 起始层级不能超过当前标题层级。 */
  const startDepth = Math.min(rootHeadingDepth, headingDepth);

  headingIndexCounts[headingDepth] += 1;

  // 关键步骤：当前层级之后的子层级计数失效。
  for (let depthIndex = headingDepth + 1; depthIndex < headingIndexCounts.length; depthIndex += 1) {
    headingIndexCounts[depthIndex] = 0;
  }

  // 补齐被跳过的父级，避免出现 1.0.1 这种编号。
  for (let depthIndex = startDepth; depthIndex < headingDepth; depthIndex += 1) {
    if (headingIndexCounts[depthIndex] === 0) {
      headingIndexCounts[depthIndex] = 1;
    }
  }

  return headingIndexCounts.slice(startDepth, headingDepth + 1).join(".");
}
