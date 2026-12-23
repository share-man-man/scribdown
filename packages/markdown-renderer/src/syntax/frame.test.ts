// @vitest-environment jsdom
import { FRAME_SEED_DATA_ATTRIBUTE, SYNTAX_RAND_CSS_VAR } from "@scribdown/shared";
import { describe, expect, it } from "vitest";

import { hydrateMarkdown, renderMarkdown } from "../index";
import { computeSyntaxRandomFactor, hydrateFrameBorders } from "./frame";

describe("unified syntax deterministic random factor", () => {
  it("computes identical seed and normalized rand factor for the same fingerprint", () => {
    // 同一指纹第一次计算结果。
    const first = computeSyntaxRandomFactor("div|scribdown-callout||Note#0");
    // 同一指纹第二次计算结果，用于断言确定性一致。
    const second = computeSyntaxRandomFactor("div|scribdown-callout||Note#0");

    expect(first).toEqual(second);
    expect(first.rand).toBeGreaterThanOrEqual(0);
    expect(first.rand).toBeLessThan(1);
  });

  it("seeds all syntax nodes deterministically while keeping outermost article unshifted", async () => {
    // 构造覆盖标题、列表、任务项、引用、代码块、表格、图片与行内元素的完整 Markdown。
    const markdown = [
      "# 主标题",
      "",
      "## 副标题",
      "",
      "包含 `行内代码`、==高亮==、~~删除线~~ 与 <u>下划线</u>。",
      "",
      "- 无序一",
      "- 无序二",
      "- [x] 已完成任务",
      "",
      "> 第一段引用",
      "",
      "> 第二段引用",
      "",
      "> 第二段引用",
      "",
      "```ts",
      "const alpha = 1;",
      "```",
      "",
      "```ts",
      "const beta = 2;",
      "```",
      "",
      "| 列 A | 列 B |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "![山谷](/valley.png)",
      "",
      "![森林](/forest.png)"
    ].join("\n");

    // 渲染后的安全 HTML 文本。
    const renderedHtml = await renderMarkdown(markdown);
    // 第一次渲染的正文根节点（整页纸 article）。
    const rootFirst = document.createElement("article");
    rootFirst.className = "scribdown-markdown";
    rootFirst.innerHTML = renderedHtml;
    // 第二次渲染的正文根节点，验证跨次确定性。
    const rootSecond = document.createElement("article");
    rootSecond.className = "scribdown-markdown";
    rootSecond.innerHTML = renderedHtml;

    hydrateMarkdown(rootFirst);
    hydrateMarkdown(rootSecond);

    // 最外层整页纸 article 保持端正稳定，不写入随机因子或种子。
    expect(rootFirst.getAttribute(FRAME_SEED_DATA_ATTRIBUTE)).toBeNull();
    expect(rootFirst.style.getPropertyValue(SYNTAX_RAND_CSS_VAR)).toBe("");

    // 各类语法节点均写入 [0, 1) 归一化随机因子，且跨次渲染完全一致。
    const selectors = [
      "h1",
      "h2",
      "code:not(pre code)",
      "mark",
      "del",
      "u",
      "li",
      "blockquote",
      ".scribdown-code-block",
      ".scribdown-table",
      ".scribdown-image-frame"
    ];
    for (const selector of selectors) {
      // 第一次渲染命中的首个节点。
      const nodeFirst = rootFirst.querySelector<HTMLElement>(selector);
      // 第二次渲染命中的首个节点。
      const nodeSecond = rootSecond.querySelector<HTMLElement>(selector);
      expect(nodeFirst, `missing ${selector}`).not.toBeNull();
      // 节点上的随机因子文本。
      const randText = nodeFirst!.style.getPropertyValue(SYNTAX_RAND_CSS_VAR);
      expect(randText).toMatch(/^0(?:\.\d{1,4})?$/u);
      expect(randText).toBe(nodeSecond!.style.getPropertyValue(SYNTAX_RAND_CSS_VAR));
    }

    // 不同内容与重复内容的三张引用卡各自得到不同种子，避免同相位克隆。
    const quotes = Array.from(rootFirst.querySelectorAll<HTMLElement>("blockquote"));
    expect(quotes).toHaveLength(3);
    expect(new Set(quotes.map((el) => el.getAttribute(FRAME_SEED_DATA_ATTRIBUTE))).size).toBe(3);

    // 两个代码块和两张图片各自得到不同的随机因子。
    const codeBlocks = Array.from(rootFirst.querySelectorAll<HTMLElement>(".scribdown-code-block"));
    expect(codeBlocks).toHaveLength(2);
    expect(codeBlocks[0].style.getPropertyValue(SYNTAX_RAND_CSS_VAR)).not.toBe(
      codeBlocks[1].style.getPropertyValue(SYNTAX_RAND_CSS_VAR)
    );

    const imageFrames = Array.from(
      rootFirst.querySelectorAll<HTMLElement>(".scribdown-image-frame")
    );
    expect(imageFrames).toHaveLength(2);
    expect(imageFrames[0].style.getPropertyValue(SYNTAX_RAND_CSS_VAR)).not.toBe(
      imageFrames[1].style.getPropertyValue(SYNTAX_RAND_CSS_VAR)
    );
  });

  it("ignores transient loading/loaded state classes so async cards do not jump", () => {
    // 加载态 Mermaid 外层容器。
    const rootLoading = document.createElement("article");
    rootLoading.className = "scribdown-markdown";
    rootLoading.innerHTML =
      '<figure class="scribdown-mermaid scribdown-mermaid--loading" data-scribdown-markdown-source="graph TD; A-->B"></figure>';
    // 完成态 Mermaid 外层容器。
    const rootLoaded = document.createElement("article");
    rootLoaded.className = "scribdown-markdown";
    rootLoaded.innerHTML =
      '<figure class="scribdown-mermaid scribdown-mermaid--loaded" data-scribdown-markdown-source="graph TD; A-->B"></figure>';

    // 加载态 Mermaid 卡片节点。
    const loadingFigure = rootLoading.querySelector<HTMLElement>(".scribdown-mermaid")!;
    // 完成态 Mermaid 卡片节点。
    const loadedFigure = rootLoaded.querySelector<HTMLElement>(".scribdown-mermaid")!;

    hydrateFrameBorders(rootLoading);
    hydrateFrameBorders(rootLoaded);

    expect(loadingFigure.getAttribute(FRAME_SEED_DATA_ATTRIBUTE)).toBe(
      loadedFigure.getAttribute(FRAME_SEED_DATA_ATTRIBUTE)
    );
    expect(loadingFigure.style.getPropertyValue(SYNTAX_RAND_CSS_VAR)).toBe(
      loadedFigure.style.getPropertyValue(SYNTAX_RAND_CSS_VAR)
    );
  });

  it("mounts animation-paper peg holes and four corner trim marks idempotently", () => {
    /** 正文纸张容器。 */
    const article = document.createElement("article");
    article.className = "scribdown-markdown";
    article.innerHTML = "<p>正文段落</p>";

    hydrateMarkdown(article);
    hydrateMarkdown(article);

    /** 纸张壳层装饰节点，应仅挂载一次且对无障碍树隐藏。 */
    const decors = article.querySelectorAll(":scope > .scribdown-sheet-decor");
    expect(decors).toHaveLength(1);
    expect(decors[0].getAttribute("aria-hidden")).toBe("true");
    expect(decors[0].querySelectorAll(".scribdown-sheet-peg-hole")).toHaveLength(2);
    expect(decors[0].querySelectorAll(".scribdown-sheet-peg-slot")).toHaveLength(1);
    expect(decors[0].querySelectorAll(".scribdown-sheet-trim")).toHaveLength(4);
  });
});
