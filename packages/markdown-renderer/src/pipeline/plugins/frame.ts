/**
 * rehype 插件：为内容折叠块与原生表格注入手绘边框原语 class，实现样式层的显式 opt-in。
 * 纯 AST 转换，不依赖浏览器 DOM。
 */

import {
  DETAILS_CLASS_NAME,
  DISCLOSURE_SUMMARY_CLASS_NAME,
  FRAME_CLASS_NAME,
  FRAME_CROSS_CLASS_NAME,
  FRAME_CROSS_PENCIL_CLASS_NAME,
  TOC_CLASS_NAME
} from "@scribdown/shared";

import type { Element, Root } from "hast";
import { classnames } from "hast-util-classnames";
import { visit } from "unist-util-visit";

/**
 * rehype 插件：为内容折叠块与原生表格注入手绘边框原语 class，实现样式层的显式 opt-in。
 * 用户手写的原生 `<details>`（非目录用）打上 `scribdown-details` + `scribdown-frame` + 直角铅笔出头框类；
 * `<table>` 打上 `scribdown-frame`，使未包裹态与打印列分组表直接复用 `frame.css` 九宫格钢笔边框。
 * 该插件运行在 `rehype-raw` 之后、`rehype-sanitize` 之前，注入的 class 由 sanitize 白名单放行。
 * @returns hast 转换器。
 */
export function rehypeFrameClass(): (tree: Root) => void {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "table") {
        // 关键步骤：让原生表格与打印列组表格显式 opt-in 钢笔圆角外框。
        classnames(node, FRAME_CLASS_NAME);
        return;
      }

      if (node.tagName !== "details") {
        return;
      }

      /** 当前 details 已有的 class 列表（可能是数组、字符串或缺失）。 */
      const classNames = normalizeClassNames(node.properties.className);

      // 目录根使用自己的命名空间，不当作内容折叠块处理。
      if (!classNames.includes(TOC_CLASS_NAME)) {
        // 关键步骤：hast-util-classnames 追加 class 并去重，使用直角铅笔实线出头框原语。
        classnames(
          node,
          DETAILS_CLASS_NAME,
          FRAME_CLASS_NAME,
          FRAME_CROSS_CLASS_NAME,
          FRAME_CROSS_PENCIL_CLASS_NAME
        );

        /** 直接子级 summary：复用目录的手绘展开 / 收起箭头。 */
        const summary = node.children.find(
          (child): child is Element => child.type === "element" && child.tagName === "summary"
        );
        if (summary) {
          classnames(summary, DISCLOSURE_SUMMARY_CLASS_NAME);
        }
      }
    });
  };
}

/**
 * 将 hast 节点的 `className` 属性标准化为字符串数组。
 * @param className hast 节点上的 `className` 属性原值。
 * @returns 标准化后的 class 名数组。
 */
function normalizeClassNames(className: unknown): string[] {
  if (Array.isArray(className)) {
    return className.filter((item): item is string => typeof item === "string");
  }
  if (typeof className === "string") {
    return className.split(/\s+/u).filter(Boolean);
  }
  return [];
}
