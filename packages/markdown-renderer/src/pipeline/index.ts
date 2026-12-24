/**
 * `@scribdown/markdown-renderer/pipeline` 纯渲染管线入口：
 * 仅包含 Markdown → 安全 HTML 转换（remark / rehype / sanitize / KaTeX / Shiki），
 * 不包含任何浏览器 DOM hydration、工具栏或查看器代码，供 Node 宿主（如 VS Code 扩展主进程）按需引入。
 */

import { MARKDOWN_URL_ATTRIBUTES, type MarkdownUrlAttribute } from "@scribdown/shared";
import type { Root } from "hast";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import { highlightMarkdownCodeBlocks } from "./highlight/code-highlight";
import { remarkCallouts } from "./plugins/callouts";
import { remarkDefinitionLists } from "./plugins/definition-lists";
import { rehypeFrameClass } from "./plugins/frame";
import { remarkFrontmatterMetadata } from "./plugins/frontmatter";
import { remarkHighlightMark } from "./plugins/highlight-mark";
import { remarkImageFigures } from "./plugins/images";
import { remarkMarkdownSource } from "./plugins/markdown-source";
import { remarkMathBoundaries, typesetMarkdownMath } from "./plugins/math";
import { remarkSourceLine } from "./plugins/source-line";
import { remarkTableOfContents } from "./plugins/toc";
import { rehypeVideoFigures } from "./plugins/videos";
import { createScribdownSanitizeSchema, sanitizeHtmlWithDomPurify } from "./sanitize";

/**
 * 将 Markdown 文本渲染为安全 HTML。
 * 渲染链路固定开启代码高亮与 HTML sanitize（rehype 结构清洗 + DOMPurify），
 * 库不再对外暴露这些细节开关，保证所有宿主拿到一致的预览输出。
 * @param markdownText 输入的 Markdown 文本。
 * @param resolveUrl 宿主移动正文时，按属性用途解析已清洗的媒体和链接地址。
 * @returns 可挂载到 DOM 容器的 HTML 字符串。
 */
export async function renderMarkdown(
  markdownText: string,
  resolveUrl?: (url: string, attribute: MarkdownUrlAttribute) => string
): Promise<string> {
  // 渲染流水线：先解析 Markdown 与 GFM 行内标记，再转换为 HTML AST。
  // allowDangerousHtml + rehypeRaw 让 fixture 中的 <u> / <sub> / <sup> / <kbd> 等行内 HTML 保留下来。
  // 关键步骤：rehypeSanitize 在 stringify 前对结构做白名单清洗。
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkMathBoundaries, markdownText)
    .use(remarkFrontmatter)
    .use(remarkCallouts, markdownText)
    .use(remarkMarkdownSource, markdownText)
    .use(remarkFrontmatterMetadata)
    .use(remarkHighlightMark)
    .use(remarkDefinitionLists)
    .use(remarkTableOfContents)
    .use(remarkImageFigures)
    .use(remarkSourceLine)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeFrameClass)
    .use(rehypeVideoFigures)
    .use(rehypeSanitize, createScribdownSanitizeSchema());

  if (resolveUrl) {
    processor.use(() => (tree: Root) => {
      visit(tree, "element", (node) => {
        if (!["a", "img", "source", "video"].includes(node.tagName)) return;
        for (const attribute of MARKDOWN_URL_ATTRIBUTES) {
          /** 只处理真实 DOM 属性，代码示例和用于复制的 Markdown 原文保留原样。 */
          const value = node.properties[attribute];
          if (typeof value === "string") node.properties[attribute] = resolveUrl(value, attribute);
        }
      });
    });
  }

  /** unified 渲染输出的 HTML 文本（已经过 rehype 结构清洗）。 */
  const renderedHtml = String(await processor.use(rehypeStringify).process(markdownText));

  // 关键步骤：rehype 清洗后再用 DOMPurify 做一次字符串级 sanitize，双重保险。
  const sanitizedHtml = sanitizeHtmlWithDomPurify(renderedHtml);

  // 关键步骤：sanitize 之后用 KaTeX 排版公式，须先于 Shiki，避免公式块被当作代码高亮。
  const typesetHtml = typesetMarkdownMath(sanitizedHtml);

  // 关键步骤：sanitize 之后再做 Shiki 高亮，把 token span 添加到信任过滤后的代码体内。
  return highlightMarkdownCodeBlocks(typesetHtml);
}
