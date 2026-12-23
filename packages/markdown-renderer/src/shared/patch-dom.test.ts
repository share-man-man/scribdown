// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { patchMarkdownHtmlWithHydrator } from "./patch-dom";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("patchMarkdownHtmlWithHydrator", () => {
  it("preserves unchanged DOM nodes, runs beforeHydrate first, and hydrates both passes", () => {
    /** 模拟已挂载在文档中的正文容器。 */
    const targetArticle = document.createElement("article");
    targetArticle.className = "scribdown-markdown";
    targetArticle.innerHTML = '<h1 id="intro">标题</h1><p>旧段落</p>';
    document.body.appendChild(targetArticle);

    /** 首次渲染的标题节点引用，内容未变时应被 morphdom 原地保留。 */
    const originalHeading = targetArticle.querySelector("h1");
    /** 记录调用顺序的轨迹数组。 */
    const callOrder: string[] = [];

    /** 模拟幂等 hydration 回调。 */
    const hydrateSpy = vi.fn((rootElement: ParentNode) => {
      /** 当前传入节点是否已在文档中。 */
      const isLive = rootElement === targetArticle;
      callOrder.push(isLive ? "hydrate:live" : "hydrate:detached");
    });

    /** 模拟相对 URL 改写等预处理钩子。 */
    const beforeHydrateSpy = vi.fn((incomingRoot: HTMLElement) => {
      callOrder.push("beforeHydrate");
      /** 游离容器内的测试链接。 */
      const linkElement = incomingRoot.querySelector("a");
      if (linkElement) {
        linkElement.setAttribute("href", "https://example.com/docs/a.md");
      }
    });

    patchMarkdownHtmlWithHydrator(
      targetArticle,
      '<h1 id="intro">标题</h1><p>新段落 <a href="./a.md">链接</a></p>',
      hydrateSpy,
      { beforeHydrate: beforeHydrateSpy }
    );

    expect(callOrder).toEqual(["beforeHydrate", "hydrate:detached", "hydrate:live"]);
    expect(targetArticle.querySelector("h1")).toBe(originalHeading);
    expect(targetArticle.querySelector("p")?.textContent).toContain("新段落");
    expect(targetArticle.querySelector("a")?.getAttribute("href")).toBe(
      "https://example.com/docs/a.md"
    );
  });
});
