/**
 * 视频纯管线插件：rehype 插件把 `<video>` 包装为与图片一致的 figure 结构（含失败态占位）。
 */

import {
  FALLBACK_ICON_CLASS_NAME,
  FRAME_CLASS_NAME,
  VIDEO_ELEMENT_CLASS_NAME,
  VIDEO_FALLBACK_CLASS_NAME,
  VIDEO_FALLBACK_ICON_CLASS_NAME,
  VIDEO_FALLBACK_SOURCE_CLASS_NAME,
  VIDEO_FALLBACK_TEXT_CLASS_NAME,
  VIDEO_FIGURE_CLASS_NAME,
  VIDEO_FRAME_CLASS_NAME,
  t
} from "@scribdown/shared";

import type { Element, ElementContent, Root } from "hast";
import { classnames } from "hast-util-classnames";
import { SKIP, visit } from "unist-util-visit";

/**
 * rehype 插件：把渲染后的 `<video>` 元素包装为 figure 结构，
 * 与图片 figure 保持视觉与失败回退状态机一致。
 * 该插件运行在 `rehype-raw` 之后、`rehype-sanitize` 之前，结构清洗在后兜底。
 * @returns hast 转换器。
 */
export function rehypeVideoFigures(): (tree: Root) => void {
  return (tree: Root) => {
    visit(tree, "element", (node, index, parent) => {
      if (parent === undefined || index === undefined) {
        return;
      }

      if (isHastVideoElement(node)) {
        parent.children[index] = createVideoFigureHast(node);
        // 关键步骤：figure 内部无需再遍历，跳过并从替换节点之后继续。
        return SKIP;
      }

      // <p><video/></p> 形式（行内 HTML 解析的常见结果）：把整段替换为 figure。
      /** 仅包含单个 video 的段落剥离结果。 */
      const standaloneVideo = extractStandaloneParagraphVideo(node);
      if (standaloneVideo) {
        parent.children[index] = createVideoFigureHast(standaloneVideo);
        return SKIP;
      }
    });
  };
}

/**
 * 判断 hast 节点是否为 `<video>` 元素。
 * @param node 待判断的 hast 节点。
 * @returns 是否为 video 元素。
 */
function isHastVideoElement(node: ElementContent): node is Element {
  return node.type === "element" && node.tagName === "video";
}

/**
 * 尝试从只包含单个 `<video>` 的 `<p>` 段落中剥离出该 video 节点。
 * @param node 待检查的 hast 元素。
 * @returns 剥离出的 video 节点；不匹配则返回 undefined。
 */
function extractStandaloneParagraphVideo(node: Element): Element | undefined {
  if (node.tagName !== "p") {
    return undefined;
  }

  /** 段落内忽略纯空白文本节点后的有效子节点列表。 */
  const significantChildren = node.children.filter((childNode) => {
    if (childNode.type === "text") {
      return childNode.value.trim().length > 0;
    }
    return true;
  });

  if (significantChildren.length === 1 && isHastVideoElement(significantChildren[0])) {
    return significantChildren[0];
  }

  return undefined;
}

/**
 * 把 video 节点装饰类名后包装为 figure + frame + fallback 的 hast 结构。
 * @param videoNode 原始 video 节点。
 * @returns 新的 figure hast 节点。
 */
function createVideoFigureHast(videoNode: Element): Element {
  decorateHastVideoElement(videoNode);

  /** 用于失败态展示的源 URL。 */
  const sourceUrl = readHastVideoSourceUrl(videoNode);

  return {
    type: "element",
    tagName: "figure",
    properties: { className: [VIDEO_FIGURE_CLASS_NAME] },
    children: [
      {
        type: "element",
        tagName: "span",
        properties: { className: [VIDEO_FRAME_CLASS_NAME, FRAME_CLASS_NAME] },
        children: [videoNode, createVideoFallbackHast(sourceUrl)]
      }
    ]
  };
}

/**
 * 给 video 节点追加统一类名（`hast-util-classnames` 保留原有 class 并去重）。
 * @param videoNode 待装饰的 video 节点。
 */
function decorateHastVideoElement(videoNode: Element): void {
  classnames(videoNode, VIDEO_ELEMENT_CLASS_NAME);
}

/**
 * 读取 video 节点的源 URL，优先使用 `src` 属性，其次回退到首个 `<source>` 子节点。
 * @param videoNode video 节点。
 * @returns 源 URL，未找到时返回空串。
 */
function readHastVideoSourceUrl(videoNode: Element): string {
  if (typeof videoNode.properties.src === "string") {
    return videoNode.properties.src;
  }

  for (const childNode of videoNode.children) {
    if (
      childNode.type === "element" &&
      childNode.tagName === "source" &&
      typeof childNode.properties.src === "string"
    ) {
      return childNode.properties.src;
    }
  }

  return "";
}

/**
 * 构造视频失败态占位 hast 节点。
 * @param sourceUrl 视频源 URL，用于失败态尾部展示。
 * @returns 失败态占位 hast 节点。
 */
function createVideoFallbackHast(sourceUrl: string): Element {
  return {
    type: "element",
    tagName: "span",
    properties: { className: [VIDEO_FALLBACK_CLASS_NAME] },
    children: [
      {
        type: "element",
        tagName: "span",
        properties: { className: [VIDEO_FALLBACK_ICON_CLASS_NAME, FALLBACK_ICON_CLASS_NAME] },
        children: []
      },
      {
        type: "element",
        tagName: "span",
        properties: { className: [VIDEO_FALLBACK_TEXT_CLASS_NAME] },
        children: [{ type: "text", value: t("video.loadFailed") }]
      },
      {
        type: "element",
        tagName: "span",
        properties: { className: [VIDEO_FALLBACK_SOURCE_CLASS_NAME] },
        children: [{ type: "text", value: sourceUrl }]
      }
    ]
  };
}
