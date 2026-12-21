// @vitest-environment jsdom
import {
  FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR,
  FRAME_EDGE_TILE_VERTICAL_CSS_VAR,
  FRAME_OFFSET_BOTTOM_CSS_VAR,
  FRAME_OFFSET_LEFT_CSS_VAR,
  FRAME_OFFSET_RIGHT_CSS_VAR,
  FRAME_OFFSET_TOP_CSS_VAR,
  FRAME_SEED_DATA_ATTRIBUTE
} from "@scribdown/shared";
import { describe, expect, it } from "vitest";

import { hydrateMarkdown, renderMarkdown } from "../index";
import { computeFrameBorderVariation, hydrateFrameBorders } from "./frame";

describe("frame border deterministic repeat seed", () => {
  it("computes identical offsets for the same fingerprint", () => {
    // 同一指纹第一次计算结果。
    const first = computeFrameBorderVariation("div|scribdown-callout||Note#0");
    // 同一指纹第二次计算结果，用于断言确定性一致。
    const second = computeFrameBorderVariation("div|scribdown-callout||Note#0");

    expect(first).toEqual(second);
    expect(first.offsetTopPx).toBeGreaterThanOrEqual(0);
    expect(first.offsetTopPx).toBeLessThan(200);
    expect(first.tileHorizontalPx).toBeGreaterThanOrEqual(186);
    expect(first.tileHorizontalPx).toBeLessThanOrEqual(214);
  });

  it("assigns distinct stable seeds across multiple cards and duplicate content", async () => {
    // 构造多张同类卡片（含两张完全相同内容）验证错位与重复渲染稳定性。
    const markdown = [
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
      "```"
    ].join("\n");

    // 渲染后的安全 HTML 文本。
    const renderedHtml = await renderMarkdown(markdown);
    // 第一次渲染的正文根节点。
    const rootFirst = document.createElement("article");
    rootFirst.className = "scribdown-markdown";
    rootFirst.innerHTML = renderedHtml;
    // 第二次渲染的正文根节点，验证跨次确定性。
    const rootSecond = document.createElement("article");
    rootSecond.className = "scribdown-markdown";
    rootSecond.innerHTML = renderedHtml;

    hydrateMarkdown(rootFirst);
    hydrateMarkdown(rootSecond);

    // 第一次渲染中的全部引用块。
    const quotesFirst = Array.from(rootFirst.querySelectorAll<HTMLElement>("blockquote"));
    // 第二次渲染中的全部引用块。
    const quotesSecond = Array.from(rootSecond.querySelectorAll<HTMLElement>("blockquote"));
    // 第一次渲染中的全部代码块。
    const codeBlocksFirst = Array.from(
      rootFirst.querySelectorAll<HTMLElement>(".scribdown-code-block")
    );

    expect(quotesFirst).toHaveLength(3);
    expect(codeBlocksFirst).toHaveLength(2);

    // 同一卡片两次渲染得到完全一致的种子与偏移。
    expect(quotesFirst[0].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)).toBe(
      quotesSecond[0].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)
    );
    expect(quotesFirst[0].style.getPropertyValue(FRAME_OFFSET_TOP_CSS_VAR)).toBe(
      quotesSecond[0].style.getPropertyValue(FRAME_OFFSET_TOP_CSS_VAR)
    );

    // 不同内容与重复内容的三张引用卡各自得到不同种子，避免同相位克隆。
    const quoteSeeds = new Set(
      quotesFirst.map((quote) => quote.getAttribute(FRAME_SEED_DATA_ATTRIBUTE))
    );
    expect(quoteSeeds.size).toBe(3);

    // 两个代码块也得到不同的平铺偏差，并同时写入四边偏移和周期变量。
    expect(codeBlocksFirst[0].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)).not.toBe(
      codeBlocksFirst[1].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)
    );
    expect(codeBlocksFirst[0].style.getPropertyValue(FRAME_OFFSET_BOTTOM_CSS_VAR)).toMatch(
      /^\d+px$/u
    );
    expect(codeBlocksFirst[0].style.getPropertyValue(FRAME_OFFSET_LEFT_CSS_VAR)).toMatch(
      /^\d+px$/u
    );
    expect(codeBlocksFirst[0].style.getPropertyValue(FRAME_OFFSET_RIGHT_CSS_VAR)).toMatch(
      /^\d+px$/u
    );
    expect(codeBlocksFirst[0].style.getPropertyValue(FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR)).toMatch(
      /^\d+px 6px$/u
    );
    expect(codeBlocksFirst[0].style.getPropertyValue(FRAME_EDGE_TILE_VERTICAL_CSS_VAR)).toMatch(
      /^6px \d+px$/u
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
  });

  it("seeds table wrappers with offsets without overriding 12px shadow tile sizes", async () => {
    // 含两个表格的 Markdown，验证表格壳层获取独立种子且不写入 6px 细边周期变量。
    const markdown = [
      "| 列 A | 列 B |",
      "| --- | --- |",
      "| 1 | 2 |",
      "",
      "| 列 C | 列 D |",
      "| --- | --- |",
      "| 3 | 4 |"
    ].join("\n");

    // 渲染后的 HTML 文本。
    const renderedHtml = await renderMarkdown(markdown);
    // 测试用正文容器。
    const rootElement = document.createElement("article");
    rootElement.className = "scribdown-markdown";
    rootElement.innerHTML = renderedHtml;

    hydrateMarkdown(rootElement);

    // 全部表格壳层节点。
    const tableWrappers = Array.from(rootElement.querySelectorAll<HTMLElement>(".scribdown-table"));
    expect(tableWrappers).toHaveLength(2);
    expect(tableWrappers[0].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)).not.toBe(
      tableWrappers[1].getAttribute(FRAME_SEED_DATA_ATTRIBUTE)
    );
    expect(tableWrappers[0].style.getPropertyValue(FRAME_OFFSET_TOP_CSS_VAR)).toMatch(/^\d+px$/u);
    expect(tableWrappers[0].style.getPropertyValue(FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR)).toBe("");
    expect(tableWrappers[0].style.getPropertyValue(FRAME_EDGE_TILE_VERTICAL_CSS_VAR)).toBe("");
  });
});
