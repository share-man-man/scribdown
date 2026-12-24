/**
 * 数学公式纯管线阶段：remark-math 解析后的边界校验与清洗后 KaTeX 排版。
 * KaTeX 在 sanitize 之后执行（与 Shiki 高亮相同），输出由 KaTeX 在 `trust: false` 下生成，
 * 不放行 `\href` / `\includegraphics` / `\htmlClass` 等可引入 URL 或任意属性的命令。
 */

import {
  FRAME_CROSS_CLASS_NAME,
  FRAME_CROSS_DASHED_CLASS_NAME,
  MATH_CLASS_NAME,
  MATH_DISPLAY_CLASS_NAME,
  MATH_DISPLAY_DELIMITER,
  MATH_ERROR_CLASS_NAME,
  MATH_INLINE_CLASS_NAME,
  MATH_INLINE_DELIMITER,
  MATH_LANGUAGE_ID,
  MATH_MESSAGE_CLASS_NAME,
  MATH_SCROLL_CLASS_NAME,
  MATH_SOURCE_CLASS_NAME
} from "@scribdown/shared";
import katex from "katex";
import type { Root } from "mdast";
import { SKIP, visit } from "unist-util-visit";

import { decodeHtmlEntities } from "../highlight/code-highlight";

/** 清洗后块级公式（`$$…$$` 与 ```math）的 HTML 形态。 */
const MATH_DISPLAY_PATTERN = new RegExp(
  `<pre([^>]*)><code class="language-${MATH_LANGUAGE_ID}"([^>]*)>([\\s\\S]*?)</code></pre>`,
  "gu"
);

/** 清洗后行内公式的 HTML 形态；块级公式已先行替换，剩余匹配均为行内。 */
const MATH_INLINE_PATTERN = new RegExp(
  `<code class="language-${MATH_LANGUAGE_ID}"[^>]*>([\\s\\S]*?)</code>`,
  "gu"
);

/** 判断字符是否为空白，用于行内公式定界符边界校验。 */
const WHITESPACE_PATTERN = /\s/u;

/** 判断字符是否为数字，`$5 and $10` 中闭合 `$` 后紧跟数字时视为货币。 */
const DIGIT_PATTERN = /\d/u;

/** 需要转义的 HTML 特殊字符。 */
const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

/**
 * remark 插件：按 Pandoc 规则校验单个 `$` 包裹的行内公式，避免把货币金额误判为公式。
 * 开头 `$` 后、结尾 `$` 前不能是空白，结尾 `$` 后不能紧跟数字；不满足时还原为原文。
 * @param markdownText 完整 Markdown 原文，用于读取定界符和闭合符后的字符。
 * @returns Markdown AST 转换器。
 */
export function remarkMathBoundaries(markdownText: string): (tree: Root) => void {
  return (tree) => {
    visit(tree, "inlineMath", (node, index, parent) => {
      /** 节点在原文中的起止偏移。 */
      const startOffset = node.position?.start.offset;
      /** 节点在原文中的结束偏移（不含）。 */
      const endOffset = node.position?.end.offset;
      if (!parent || index === undefined || startOffset === undefined || endOffset === undefined) {
        return;
      }
      /** 含定界符的原文。 */
      const rawText = markdownText.slice(startOffset, endOffset);
      // `$$…$$` 行内写法语义明确，不做货币判断。
      if (rawText.startsWith(MATH_DISPLAY_DELIMITER)) {
        return;
      }
      /** 闭合 `$` 之后的首个字符。 */
      const nextCharacter = markdownText.charAt(endOffset);
      /** 是否违反 Pandoc 行内公式边界规则。 */
      const isInvalidBoundary =
        WHITESPACE_PATTERN.test(rawText.charAt(MATH_INLINE_DELIMITER.length)) ||
        WHITESPACE_PATTERN.test(
          rawText.charAt(rawText.length - MATH_INLINE_DELIMITER.length - 1)
        ) ||
        DIGIT_PATTERN.test(nextCharacter);
      if (!isInvalidBoundary) {
        return;
      }
      // 关键步骤：还原为原文文本，保留美元符号与中间内容。
      parent.children[index] = { type: "text", value: rawText, position: node.position };
      return SKIP;
    });
  };
}

/**
 * 转义 HTML 特殊字符。
 * @param text 原始文本。
 * @returns 可安全插入 HTML 文本或属性值的字符串。
 */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/gu, (character) => HTML_ESCAPE_MAP[character] ?? character);
}

/**
 * 使用 KaTeX 排版单个公式。
 * @param texSource 公式 TeX 原文。
 * @param displayMode 是否为块级公式。
 * @returns 排版后的 HTML，或解析失败时的错误信息。
 */
function typesetMath(
  texSource: string,
  displayMode: boolean
): { html: string; error?: undefined } | { html?: undefined; error: string } {
  try {
    return {
      html: katex.renderToString(texSource, {
        displayMode,
        // 关键步骤：错误时抛出并由调用方回退为原文，避免 KaTeX 的红色半成品替代可读原文。
        throwOnError: true,
        // 不信任文档内容：禁用 \href、\url、\includegraphics、\html* 等命令。
        trust: false,
        // 中文等非 ASCII 字符在数学模式下仅影响字形度量，不输出控制台警告。
        strict: "ignore",
        output: "htmlAndMathml"
      })
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * 把清洗后的块级公式节点替换为 KaTeX 排版结果。
 * @param preAttributes pre / code 标签上保留的属性文本（源码行号、Markdown 原文）。
 * @param encodedSource HTML 转义后的公式原文。
 * @returns 块级公式 HTML。
 */
function renderDisplayMath(preAttributes: string, encodedSource: string): string {
  /** 公式 TeX 原文。 */
  const texSource = decodeHtmlEntities(encodedSource);
  /** KaTeX 排版结果。 */
  const result = typesetMath(texSource, true);
  if (result.html !== undefined) {
    return `<div class="${MATH_CLASS_NAME} ${MATH_DISPLAY_CLASS_NAME}"${preAttributes}><div class="${MATH_SCROLL_CLASS_NAME}">${result.html}</div></div>`;
  }
  // 关键步骤：解析失败时展示原文与局部错误提示，并显式挂直角虚线出头框原语，不影响文档其余部分。
  return (
    `<div class="${MATH_CLASS_NAME} ${MATH_DISPLAY_CLASS_NAME} ${MATH_ERROR_CLASS_NAME} ${FRAME_CROSS_CLASS_NAME} ${FRAME_CROSS_DASHED_CLASS_NAME}" role="note"${preAttributes}>` +
    `<div class="${MATH_SCROLL_CLASS_NAME}"><code class="${MATH_SOURCE_CLASS_NAME}">${encodedSource}</code></div>` +
    `<p class="${MATH_MESSAGE_CLASS_NAME}">${escapeHtml(result.error)}</p></div>`
  );
}

/**
 * 把清洗后的行内公式节点替换为 KaTeX 排版结果。
 * @param encodedSource HTML 转义后的公式原文。
 * @returns 行内公式 HTML。
 */
function renderInlineMath(encodedSource: string): string {
  /** KaTeX 排版结果。 */
  const result = typesetMath(decodeHtmlEntities(encodedSource), false);
  if (result.html !== undefined) {
    return `<span class="${MATH_CLASS_NAME} ${MATH_INLINE_CLASS_NAME}">${result.html}</span>`;
  }
  // 行内错误以带定界符的原文展示，悬停 title 查看错误原因。
  return `<span class="${MATH_CLASS_NAME} ${MATH_INLINE_CLASS_NAME} ${MATH_ERROR_CLASS_NAME}" title="${escapeHtml(result.error)}">${MATH_INLINE_DELIMITER}${encodedSource}${MATH_INLINE_DELIMITER}</span>`;
}

/**
 * 把渲染 HTML 中的公式节点替换为 KaTeX 排版结果，须在 sanitize 之后、Shiki 高亮之前调用。
 * @param html 已清洗的 HTML 文本。
 * @returns 含公式排版的 HTML 文本。
 */
export function typesetMarkdownMath(html: string): string {
  if (!html.includes(`language-${MATH_LANGUAGE_ID}`)) {
    return html;
  }
  return html
    .replace(
      MATH_DISPLAY_PATTERN,
      (_matched, preAttributes: string, codeAttributes: string, encodedSource: string) =>
        renderDisplayMath(`${preAttributes}${codeAttributes}`, encodedSource)
    )
    .replace(MATH_INLINE_PATTERN, (_matched, encodedSource: string) =>
      renderInlineMath(encodedSource)
    );
}
