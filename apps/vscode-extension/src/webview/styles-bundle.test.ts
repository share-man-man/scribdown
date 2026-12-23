import { createRequire } from "node:module";
import { build as buildEsbuildBundle } from "esbuild";
import { SCRIBDOWN_MARKDOWN_CLASS_NAME } from "@scribdown/shared";
import { describe, expect, it } from "vitest";

/** 用于按包名解析 workspace 样式入口的 require。 */
const requireFromTest = createRequire(import.meta.url);

/** ui-handdrawn 样式入口文件路径。 */
const UI_HANDDRAWN_STYLES_ENTRY_PATH = requireFromTest.resolve(
  "@scribdown/ui-handdrawn/styles.css"
);

/** 匹配 CSS 数学函数起始位置（calc / min / max / clamp）。 */
const CSS_MATH_FUNCTION_START_PATTERN = /\b(?:calc|min|max|clamp)\(/gi;

/** 匹配 CSS 数学函数内非法除以带单位量的写法（如 `/2px`、`/.4px`、`/2deg`）。 */
const INVALID_DIMENSION_DIVISION_PATTERN =
  /\/\s*(?:\d*\.\d+|\d+)(?:px|em|rem|deg|rad|grad|turn|%|vw|vh|cqi|cqw|s|ms)\b/i;

/**
 * 提取 CSS 文本中所有数学函数调用（按括号配对），跳过 data URI 内部文本。
 * @param cssText 已编译的 CSS 字符串。
 * @returns 数学函数表达式数组。
 */
function extractCssMathExpressions(cssText: string): string[] {
  /** 提取到的全部数学表达式。 */
  const expressions: string[] = [];
  /** 每次正则扫描的匹配结果。 */
  let match: RegExpExecArray | null = null;

  CSS_MATH_FUNCTION_START_PATTERN.lastIndex = 0;

  while ((match = CSS_MATH_FUNCTION_START_PATTERN.exec(cssText)) !== null) {
    /** 命中位置前的一小段上下文，用于排除 base64 data URI。 */
    const leadingContext = cssText.slice(Math.max(0, match.index - 40), match.index);
    if (leadingContext.includes("base64")) {
      continue;
    }

    /** 向后扫描的游标索引。 */
    let cursor = match.index;
    /** 当前括号嵌套深度。 */
    let depth = 0;

    while (cursor < cssText.length) {
      /** 当前字符。 */
      const char = cssText[cursor];
      if (char === "(") {
        depth += 1;
      } else if (char === ")") {
        depth -= 1;
        if (depth === 0) {
          cursor += 1;
          break;
        }
      }
      cursor += 1;
    }

    expressions.push(cssText.slice(match.index, cursor));
  }

  return expressions;
}

/**
 * 用与生产构建一致的 esbuild 配置打包并压缩 ui-handdrawn 样式。
 * @returns 压缩后的单文件 CSS 字符串。
 */
async function buildMinifiedWebviewCss(): Promise<string> {
  /** esbuild 内存打包结果。 */
  const result = await buildEsbuildBundle({
    entryPoints: [UI_HANDDRAWN_STYLES_ENTRY_PATH],
    bundle: true,
    write: false,
    minify: true,
    loader: { ".svg": "dataurl", ".woff2": "dataurl", ".woff": "dataurl", ".ttf": "dataurl" },
    legalComments: "none"
  });

  return result.outputFiles[0]?.text ?? "";
}

describe("webview styles esbuild bundle", () => {
  it("never emits invalid division by CSS dimensions inside math functions when minified", async () => {
    /** 生产压缩后的 Webview 样式文本。 */
    const minifiedCss = await buildMinifiedWebviewCss();
    /** 提取出的全部 CSS 数学表达式。 */
    const mathExpressions = extractCssMathExpressions(minifiedCss);
    /** 触发 esbuild 误将 `* <dim>` 折叠为 `/ <dim>` 的非法表达式列表。 */
    const invalidExpressions = mathExpressions.filter((expression) =>
      INVALID_DIMENSION_DIVISION_PATTERN.test(expression)
    );

    expect(mathExpressions.length).toBeGreaterThan(0);
    expect(invalidExpressions).toEqual([]);
  });

  it("explicitly resets blockquote background and border to isolate VS Code webview defaults", async () => {
    /** 生产压缩后的 Webview 样式文本。 */
    const minifiedCss = await buildMinifiedWebviewCss();
    /** 匹配 `.scribdown-markdown blockquote{...}` 声明块的正则。 */
    const blockquoteRulePattern = new RegExp(
      `\\.${SCRIBDOWN_MARKDOWN_CLASS_NAME}\\s+blockquote\\{([^}]*)\\}`
    );
    /** 命中的 blockquote 规则声明体。 */
    const blockquoteRuleBody = blockquoteRulePattern.exec(minifiedCss)?.[1] ?? "";

    expect(blockquoteRuleBody).toContain("background:transparent");
    expect(blockquoteRuleBody).toContain("border:0");
  });
});
