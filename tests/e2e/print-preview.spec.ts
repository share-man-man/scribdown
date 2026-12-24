import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import {
  FALLBACK_ICON_CLASS_NAME,
  MERMAID_FALLBACK_CLASS_NAME,
  MERMAID_FALLBACK_ICON_CLASS_NAME,
  MERMAID_FALLBACK_SOURCE_CLASS_NAME,
  MERMAID_FALLBACK_TEXT_CLASS_NAME,
  MERMAID_FIGURE_FAILED_CLASS_NAME,
  MERMAID_FIGURE_LOADED_CLASS_NAME,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  TABLE_PRINT_GROUPS_CLASS_NAME
} from "../../packages/shared/src/class-names";

/** 使用真实样式入口与代表性的已渲染正文结构，无需开发服务器或外部图片。 */
const fixtureUrl = pathToFileURL(resolve("tests/e2e/fixtures/print-preview.html")).href;

/**
 * 读取正文纸张和可见组件的实际着色与笔触，用于对照屏幕和打印样式。
 * @param page 已加载预览样例的页面。
 */
async function readPreviewStyles(page: Page) {
  return page.locator("article").evaluate((article) => {
    /** 正文纸张。 */
    const paper = getComputedStyle(article);
    /** 密集表格内的行内代码也应保有预览中的底色和阴影。 */
    const inlineCode = getComputedStyle(article.querySelector("tbody td code")!);
    /**
     * 读取实际绘制伪元素的颜色、透明度和遮罩。
     * @param element 承载纹理的正文元素。
     * @param pseudo 绘制纹理的伪元素。
     */
    function readStroke(element: Element, pseudo: "::before" | "::after") {
      /** 组件笔触的最终样式，包含主题 token 解析后的实际颜色。 */
      const style = getComputedStyle(element, pseudo);
      return {
        color: style.backgroundColor,
        backgroundImage: style.backgroundImage,
        mask: style.maskImage,
        maskSize: style.maskSize,
        opacity: style.opacity,
        content: style.content
      };
    }
    /** 横向滚动和分页时外框可以由不同元素承载，只统计真正绘制的那一层。 */
    const tableFrames = Array.from(article.querySelectorAll(".scribdown-table, table"))
      .filter((element) => element.checkVisibility())
      .map((element) => readStroke(element, "::after"))
      .filter((frame) => frame.content !== "none");
    return {
      paperColor: paper.backgroundColor,
      textColor: paper.color,
      paperGrain: readStroke(article, "::after"),
      inlineCodeColor: inlineCode.backgroundColor,
      inlineCodeShadow: inlineCode.boxShadow,
      tableFrames,
      strokes: {
        headingBand: readStroke(article.querySelector("h1")!, "::before"),
        calloutIcon: readStroke(article.querySelector(".scribdown-callout__title")!, "::before"),
        codeTag: readStroke(article.querySelector(".scribdown-code-block__lang")!, "::before"),
        codeFrame: readStroke(article.querySelector(".scribdown-code-block")!, "::after"),
        codeHatching: readStroke(
          article.querySelector(".scribdown-code-block__chrome")!,
          "::before"
        ),
        tableHatching: readStroke(article.querySelector("thead th")!, "::before"),
        tableGrid: readStroke(article.querySelector("tbody td")!, "::after"),
        mermaidFrame: readStroke(article.querySelector(".scribdown-mermaid")!, "::after")
      }
    };
  });
}

/** 按系统选择的主题与预览工具栏显式选择的主题共用同一套配色。 */
const themes = [
  { scheme: "light", opposite: "dark", className: SCRIBDOWN_THEME_LIGHT_CLASS_NAME },
  { scheme: "dark", opposite: "light", className: SCRIBDOWN_THEME_DARK_CLASS_NAME }
] as const;

for (const { scheme, opposite, className } of themes) {
  test(`打印与 ${scheme} 预览共用纸张、边框和纹理，支持跟随系统和显式主题`, async ({ page }) => {
    await page.emulateMedia({ media: "screen", colorScheme: scheme });
    await page.goto(fixtureUrl);
    /** 先验证屏幕笔触已着色，防止预览和打印同时缺失也能通过比较。 */
    const screen = await readPreviewStyles(page);
    expect(screen.paperGrain.mask).toContain("paper-grain.svg");
    expect(screen.paperGrain.content).toBe('""');
    expect(screen.paperGrain.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(screen.tableFrames).toHaveLength(1);
    for (const stroke of [...screen.tableFrames, ...Object.values(screen.strokes)]) {
      expect(stroke.mask).toContain("url(");
      expect(stroke.content).toBe('""');
      expect([stroke.color, stroke.backgroundImage]).not.toEqual(["rgba(0, 0, 0, 0)", "none"]);
    }
    await page.emulateMedia({ media: "print", colorScheme: scheme });
    expect(await readPreviewStyles(page)).toEqual(screen);

    // 系统改用相反颜色后，由宿主显式选择预览主题，导出仍应和最初的屏幕样式一致。
    await page.emulateMedia({ media: "screen", colorScheme: opposite });
    expect((await readPreviewStyles(page)).paperColor).not.toBe(screen.paperColor);
    await page
      .locator("html")
      .evaluate((root, themeClass) => root.classList.add(themeClass), className);
    expect(await readPreviewStyles(page)).toEqual(screen);
    await page.emulateMedia({ media: "print", colorScheme: opposite });
    expect(await readPreviewStyles(page)).toEqual(screen);
  });
}

test("打印隐藏预览控件并让正文正常分页", async ({ page }) => {
  await page.goto(fixtureUrl);
  await expect(page.getByRole("button", { name: "更多" })).toBeVisible();
  /** 预览时占满视口的正文滚动层，打印时需要恢复为普通块流。 */
  const scroll = page.locator(".scribdown-content-scroll");
  await expect(scroll).toHaveCSS("position", "absolute");
  await expect(scroll).toHaveCSS("overflow", "auto");

  await page.emulateMedia({ media: "print" });
  // 只保护手绘边框与纸纹所在的透明层，读者仍可选择白纸或预览纸色。
  await expect(page.locator("article")).toHaveCSS("print-color-adjust", "economy");
  await expect(page.locator("article")).toHaveCSS("print-color-adjust", "exact", {
    pseudo: "before"
  });
  await expect(page.locator("article")).toHaveCSS("print-color-adjust", "exact", {
    pseudo: "after"
  });
  await expect(page.locator(".scribdown-frame").first()).toHaveCSS("print-color-adjust", "exact", {
    pseudo: "after"
  });
  await expect(page.locator(".scribdown-toolbar")).toBeHidden();
  await expect(page.locator(".scribdown-mermaid__label")).toBeVisible();
  await expect(page.getByRole("button", { name: "放大" })).toBeHidden();
  await expect(page.locator("body")).toHaveCSS("overflow", "visible");
  await expect(scroll).toHaveCSS("position", "static");
  await expect(scroll).toHaveCSS("overflow", "visible");
});

/**
 * 测量实际绘制的 SVG 图形，涵盖 viewBox 等比缩放产生的留白。
 * @param page 已挂载带内联像素尺寸画布的预览页。
 */
function readMermaidSize(page: Page) {
  return page.locator(".scribdown-mermaid__canvas rect").evaluate((rect: SVGRectElement) => {
    /** 用图形自身的两个坐标轴计算宽高，去除手绘外框轻微旋转对包围盒的影响。 */
    const matrix = rect.getScreenCTM()!;
    /** 外缘矩形的中心与真正绘制的图形中心一致。 */
    const bounds = rect.getBoundingClientRect();
    /** 图表内容区，扣除左右内边距后即为 SVG 可用纸宽。 */
    const body = rect.closest<HTMLElement>(".scribdown-mermaid__body")!;
    /** 组件当前媒体样式指定的内边距。 */
    const style = getComputedStyle(body);
    /** 内容区中心，相同的左右内边距使其与外框中心重合。 */
    const bodyBounds = body.getBoundingClientRect();
    return {
      width: rect.getBBox().width * Math.hypot(matrix.a, matrix.b),
      height: rect.getBBox().height * Math.hypot(matrix.c, matrix.d),
      availableWidth:
        body.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
      availableHeight:
        body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
      centerOffset: (bounds.left + bounds.right - bodyBounds.left - bodyBounds.right) / 2,
      verticalOffset: (bounds.top + bounds.bottom - bodyBounds.top - bodyBounds.bottom) / 2,
      figureHeight: body.closest("figure")!.offsetHeight
    };
  });
}

/**
 * 使用与图表缩放控件相同的画布宽度，模拟不同 viewBox 的图表。
 * @param page 已加载预览样例的页面。
 * @param width 画布及图形宽度，单位为 CSS 像素。
 * @param height 图形在此宽度下的固有高度。
 */
async function setMermaidSize(page: Page, width: number, height: number) {
  await page.getByRole("img", { name: "流程图" }).evaluate(
    (canvas: HTMLElement, size) => {
      canvas.style.width = `${size.width}px`;
      canvas.querySelector("svg")!.setAttribute("viewBox", `0 0 ${size.width} ${size.height}`);
    },
    { width, height }
  );
}

test("Mermaid 小图和缩放后的画布直接沿用共享样式", async ({ page }) => {
  await page.goto(fixtureUrl);
  for (const size of [346, 173, 519]) {
    await setMermaidSize(page, size, size);
    /** 图形的实际绘制尺寸，包括 viewBox 的等比缩放。 */
    const screen = await readMermaidSize(page);
    expect(screen.width).toBeCloseTo(size);
    await page.emulateMedia({ media: "print" });
    /** 宽高都能放入纸面时，SVG 保留从画布继承的尺寸。 */
    const printed = await readMermaidSize(page);
    expect(printed.width).toBeCloseTo(screen.width);
    expect(printed.height).toBeCloseTo(screen.height);
    expect(Math.abs(printed.centerOffset)).toBeLessThan(1);
    await page.emulateMedia({ media: "screen" });
    expect(await readMermaidSize(page)).toEqual(screen);
  }
});

test("超宽和超高 Mermaid 在纸面完整居中并保持比例", async ({ page }) => {
  await page.goto(fixtureUrl);
  for (const sample of [
    { width: 3600, height: 70, paperWidth: 400, paperHeight: 900 },
    { width: 300, height: 2400, paperWidth: 900, paperHeight: 600 }
  ]) {
    await page.setViewportSize({ width: sample.paperWidth, height: sample.paperHeight });
    await setMermaidSize(page, sample.width, sample.height);
    await page.emulateMedia({ media: "print" });
    /** 图形必须完整落在内容区域中，防止只裁切外框也能通过分页测试。 */
    const printed = await readMermaidSize(page);
    expect(printed.width / printed.height).toBeCloseTo(sample.width / sample.height);
    expect(printed.width).toBeGreaterThan(0);
    expect(printed.height).toBeGreaterThan(0);
    expect(printed.width).toBeLessThanOrEqual(printed.availableWidth + 1);
    expect(printed.availableWidth).toBeLessThan(sample.paperWidth);
    expect(printed.height).toBeLessThanOrEqual(printed.availableHeight + 1);
    expect(printed.figureHeight).toBeLessThanOrEqual(sample.paperHeight);
    expect(Math.abs(printed.centerOffset)).toBeLessThan(1);
    expect(Math.abs(printed.verticalOffset)).toBeLessThan(1);
    await page.emulateMedia({ media: "screen" });
    expect((await readMermaidSize(page)).width).toBeCloseTo(sample.width);
  }
});

test("单张超宽或超高 Mermaid 完整导出为一页 A4 PDF", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.getByRole("img", { name: "流程图" }).evaluate((canvas) => {
    canvas.closest("article")!.replaceChildren(canvas.closest("figure")!);
    // Mermaid 渲染后还会留下直属 body 的提示浮层。
    document.body.appendChild(document.createElement("div")).className = "mermaidTooltip";
  });
  /** 通过 Chromium 的真实分页引擎验证，额外空白页同样会被发现。 */
  const paper = {
    format: "A4",
    margin: { top: "14mm", bottom: "14mm", left: "14mm", right: "14mm" }
  };
  for (const sample of [
    { width: 300, height: 2400 },
    { width: 3600, height: 70 }
  ]) {
    await setMermaidSize(page, sample.width, sample.height);
    /** 首张纸页应载有完整图表，且没有第二页。 */
    const firstPage = await page.pdf({ ...paper, pageRanges: "1" });
    expect(firstPage.subarray(0, 5).toString()).toBe("%PDF-");
    await expect(page.pdf({ ...paper, pageRanges: "2" })).rejects.toThrow(
      /page range exceeds page count/i
    );
  }
});

test("章节标题跟随正文开头，长段落可从当前页续排", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.locator("article").evaluate((article) => {
    /** 用链接注释在导出后精确定位标题、首行和末行。 */
    const heading = article.querySelector("h1")!;
    // 链接标记小于标题行高，避免 PDF 将点击区域的上缘计入上一页。
    heading.querySelector("span")!.innerHTML =
      '章节标题 <a href="https://example.test/title" style="font-size: 12px">参考</a>';
    /** 保留一个足以跨页的普通段落，让浏览器按行选择断点。 */
    const paragraph = document.createElement("p");
    paragraph.innerHTML =
      '<a href="https://example.test/opening">段落首行</a><br>' +
      "正文续行<br>".repeat(50) +
      '<a href="https://example.test/ending">段落末行</a>';
    /** 前文高度决定标题可用的页尾空间。 */
    const spacer = document.createElement("div");
    spacer.textContent = "上文";
    article.replaceChildren(spacer, heading, paragraph);
  });
  for (const remaining of [90, 270]) {
    await page.locator("article > div").evaluate((spacer, height) => {
      spacer.style.height = `calc(100vh - ${height}px)`;
    }, remaining);
    /** 小余量只能容纳标题，大余量可以同时排下前几行。 */
    const pdf = await page.pdf({ format: "A4", pageRanges: "1" });
    expect(pdf.includes("https://example.test/title")).toBe(remaining === 270);
    expect(pdf.includes("https://example.test/opening")).toBe(remaining === 270);
    expect(pdf.includes("https://example.test/ending")).toBe(false);
  }
});

test("Mermaid 错误说明利用当前页余量，长源码接着分页", async ({ page }) => {
  await page.goto(fixtureUrl);
  // 用可定位到实际 PDF 纸页的链接标记图框标题、错误说明和源码末行。
  await page.locator(".scribdown-mermaid").evaluate(
    (figure, { loaded, failed, fallback }) => {
      figure.classList.replace(loaded, failed);
      figure.querySelector(".scribdown-mermaid__label")!.innerHTML =
        '<a href="https://example.test/diagram">Mermaid</a>';
      figure.querySelector(".scribdown-mermaid__body")!.innerHTML = fallback;
      // 页尾只够放标题，检查错误说明是否会和标题分离。
      const spacer = document.createElement("div");
      spacer.style.height = "calc(100vh - 120px)";
      figure.closest("article")!.replaceChildren(spacer, figure);
    },
    {
      loaded: MERMAID_FIGURE_LOADED_CLASS_NAME,
      failed: MERMAID_FIGURE_FAILED_CLASS_NAME,
      fallback: `<div class="${MERMAID_FALLBACK_CLASS_NAME}"><p class="${MERMAID_FALLBACK_TEXT_CLASS_NAME}"><span class="${MERMAID_FALLBACK_ICON_CLASS_NAME} ${FALLBACK_ICON_CLASS_NAME}" aria-hidden="true"></span><a href="https://example.test/summary">图表渲染失败</a></p>
        <p class="${MERMAID_FALLBACK_SOURCE_CLASS_NAME}"><a href="https://example.test/error">Unknown diagram</a></p>
        <pre class="${MERMAID_FALLBACK_SOURCE_CLASS_NAME}"><a href="https://example.test/source">invalid @@@@</a></pre></div>`
    }
  );
  /**
   * 读取实际纸页上输出的外链注释，无需依赖字体编码提取文字。
   * @param pageRanges Chromium 的打印页码范围。
   */
  async function printedMarkers(pageRanges: string) {
    /** 每次只导出指定的纸页，其他页的注释不会出现在文件中。 */
    const pdf = await page.pdf({ format: "A4", printBackground: true, pageRanges });
    return ["diagram", "summary", "error", "first", "source"].filter((mark) =>
      pdf.includes(`https://example.test/${mark}`)
    );
  }
  expect(await printedMarkers("1")).toEqual([]);
  expect(await printedMarkers("2")).toEqual(["diagram", "summary", "error", "source"]);
  // 给错误说明留出足够空间，但剩余空间低于正常图表画布的最小高度。
  await page.locator("article > div").evaluate((spacer: HTMLElement) => {
    spacer.style.height = "calc(100vh - 340px)";
  });
  expect(await printedMarkers("1")).toEqual(["diagram", "summary", "error", "source"]);
  await page.locator(".scribdown-mermaid pre").evaluate((source) => {
    /** 标记长源码真正开始打印的页码。 */
    const first = document.createElement("a");
    first.href = "https://example.test/first";
    first.textContent = "invalid first";
    source.prepend(first, "\n" + "invalid\n".repeat(150));
  });
  // 超长错误块必须分页；旋转的 SVG 遮罩跨页后会把整片正文涂成边框色。
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".scribdown-mermaid")).toHaveCSS("transform", "none");
  expect(await printedMarkers("1")).toEqual(["diagram", "summary", "error", "first"]);
  expect(await printedMarkers("1-2")).not.toContain("source");
  expect(await printedMarkers("3-")).toContain("source");
});

test("超宽表打印后每个列分组单独使用原表的手绘外框", async ({ page }) => {
  await page.goto(fixtureUrl);
  /** 原表在屏幕上的唯一外框，供所有纸面列组对照。 */
  const [frame] = (await readPreviewStyles(page)).tableFrames;
  expect(frame.mask).toContain("url(");
  // 构造打印准备完成后的两个列组，列划分与正文保真由 print-tables 的渲染器测试覆盖。
  await page.getByRole("table", { name: "构建记录" }).evaluate((source, groupClass) => {
    /** 打印准备阶段把带有独立 caption 的分组放在原表后。 */
    const groups = document.createElement("div");
    groups.className = groupClass;
    for (const caption of ["第 2 至 7 列", "第 8 至 12 列"]) {
      /** 复用现有表头与正文，模拟每个分组的相同结构。 */
      const part = source.cloneNode(true) as HTMLTableElement;
      part.createCaption().textContent = caption;
      groups.append(part);
    }
    source.after(groups);
  }, TABLE_PRINT_GROUPS_CLASS_NAME);
  await expect(page.getByRole("table")).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("table")).toHaveCount(2);
  await expect(page.getByText("第 2 至 7 列")).toBeVisible();
  await expect(page.getByText("第 8 至 12 列")).toBeVisible();
  expect((await readPreviewStyles(page)).tableFrames).toEqual([frame, frame]);
});

test("纸张宽度改变时由浏览器分配列宽，首尾列和长文本都在正文内", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.emulateMedia({ media: "print" });
  /** 原生表格在各种纸宽下保留完整的字段。 */
  const table = page.getByRole("table", { name: "构建记录" });
  for (const width of [673, 440]) {
    await page.setViewportSize({ width, height: 900 });
    /** 测量文字的真实行框，检出表格能放下但单元格文字仍出界的情况。 */
    const fitsPaper = await table.evaluate((element) => {
      /** 当前纸面分配给正文的宽度。 */
      const bounds = element.parentElement!.getBoundingClientRect();
      /** 包括末列和哈希值在内的全部文本节点。 */
      const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      /** 复用选区检查换行后每一段文字。 */
      const range = document.createRange();
      while (text.nextNode()) {
        if (!text.currentNode.textContent?.trim()) continue;
        range.selectNodeContents(text.currentNode);
        if (
          Array.from(range.getClientRects()).some(
            (line) => line.left < bounds.left - 1 || line.right > bounds.right + 1
          )
        )
          return false;
      }
      return true;
    });
    expect(fitsPaper).toBe(true);
  }
});

test("宽表在外框内横向滚动，长表随正文纵向滚动", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto(fixtureUrl);
  /** 复用 12 列构建记录，增加足以超过页面高度的行数。 */
  const table = page.getByRole("table", { name: "构建记录" });
  await table.evaluate((element: HTMLTableElement) => {
    /** 原样例含真实表头、长哈希和行内代码。 */
    const body = element.tBodies[0];
    while (body.rows.length < 24) body.append(body.rows[0].cloneNode(true));
  });
  await expect(table).toHaveCSS("overflow-x", "auto");
  await expect(table).toHaveCSS("overflow-y", "hidden");

  /** 测量真实滚动位置，确保描边与外层壳对齐，右下角单元格完整进入可视区域。 */
  const layout = await table.evaluate((element: HTMLTableElement) => {
    /** 外框与正文的可用宽度。 */
    const shell = element.parentElement!;
    /** 正文边距不属于表格可用宽度。 */
    const article = element.closest("article")!;
    /** 滚动前记录外框位置和尺寸。 */
    const frame = shell.getBoundingClientRect();
    /** 末行首列为横向滚动时保留的记录编号。 */
    const cells = element.tBodies[0].rows[element.tBodies[0].rows.length - 1].cells;
    /** 外框与首列在横向滚动时共用固定起点。 */
    const initialLeft = cells[0].getBoundingClientRect().left;
    element.scrollTo(element.scrollWidth, element.scrollHeight);
    /** 最右下角的数据格。 */
    const last = cells[cells.length - 1].getBoundingClientRect();
    /** 可视外框承担真正的笔触，避免内层滚动时描边在中间穿过内容。 */
    const edge = getComputedStyle(shell, "::after");
    return {
      offsetX: element.scrollLeft,
      offsetY: element.scrollTop,
      keyMovement: Math.abs(cells[0].getBoundingClientRect().left - initialLeft),
      frameBefore: frame.toJSON(),
      frameAfter: shell.getBoundingClientRect().toJSON(),
      readingAreaRight: element.closest(".scribdown-content-scroll")!.getBoundingClientRect().right,
      articleWidth:
        article.clientWidth -
        parseFloat(getComputedStyle(article).paddingLeft) -
        parseFloat(getComputedStyle(article).paddingRight),
      frameMask: edge.maskImage,
      scrollContentEdge: getComputedStyle(element, "::after").content,
      lastCellInside:
        last.left >= frame.left &&
        last.top >= frame.top &&
        last.right <= frame.right + 1 &&
        last.bottom <= frame.bottom + 1
    };
  });
  expect(layout.offsetX).toBeGreaterThan(0);
  expect(layout.offsetY).toBe(0);
  expect(layout.keyMovement).toBeLessThan(1);
  expect(layout.frameBefore).toEqual(layout.frameAfter);
  expect(layout.frameBefore.width).toBeLessThanOrEqual(Math.min(600, layout.articleWidth) + 1);
  expect(layout.frameBefore.right).toBeLessThanOrEqual(layout.readingAreaRight + 1);
  expect(layout.frameBefore.height).toBeGreaterThan(900);
  expect(layout.frameMask).toContain("url(");
  expect(layout.scrollContentEdge).toBe("none");
  expect(layout.lastCellInside).toBe(true);

  // 在表格上滚动鼠标滚轮时，正文滚动层接管纵向位移。
  await table.getByRole("columnheader").first().hover();
  /** 阅读视图滚动元素及滚轮操作前的纵向偏移。 */
  const articleScroll = page.locator(".scribdown-content-scroll");
  /** 先完成 hover 自动定位，再读取滚轮的起点。 */
  const beforeWheel = await articleScroll.evaluate((element) => element.scrollTop);
  await page.mouse.wheel(0, 320);
  await expect
    .poll(() => articleScroll.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(beforeWheel);
  expect(await table.evaluate((element) => element.scrollTop)).toBe(0);

  // 打印使用原生完整表格布局。
  await page.emulateMedia({ media: "print" });
  await expect(table).toHaveCSS("overflow-y", "visible");
  expect(
    await table.evaluate((element) => element.scrollHeight - element.clientHeight)
  ).toBeLessThanOrEqual(1);
  expect((await table.boundingBox())!.height).toBeGreaterThan(900);
});

test("正文与各内容块复用手绘滚动条，高对比度下交还系统绘制", async ({ page }) => {
  await page.goto(fixtureUrl);
  /** 正文使用公共滚动条类，内容块通过各自的样式选择器复用。 */
  const scrollRegions = page.locator(
    ".scribdown-content-scroll, .scribdown-code-block__body, .scribdown-table > table, .scribdown-math__scroll, .scribdown-mermaid__body"
  );
  await expect(scrollRegions).toHaveCount(5);
  /** 图表按钮行只开放横向滚动，保留隐藏滚动条的设计。 */
  const controls = page.locator(".scribdown-mermaid__controls");
  for (const forcedColors of ["none", "active"] as const) {
    await page.emulateMedia({ forcedColors });
    await expect(controls).toHaveCSS("scrollbar-width", "none");
    /** 两个方向的尺寸、轨道和滑块均取自浏览器的实际计算样式。 */
    const [content, ...blocks] = await scrollRegions.evaluateAll((elements) =>
      elements.map((element) => ({
        width: getComputedStyle(element, "::-webkit-scrollbar").width,
        height: getComputedStyle(element, "::-webkit-scrollbar").height,
        track: getComputedStyle(element, "::-webkit-scrollbar-track").backgroundImage,
        thumb: getComputedStyle(element, "::-webkit-scrollbar-thumb").backgroundImage
      }))
    );
    for (const style of blocks) expect(style).toEqual(content);
    if (forcedColors === "active") {
      expect(content.track).toBe("none");
      expect(content.thumb).toBe("none");
    } else {
      // 滚动条采用铅笔平铺轨道 + 蜡笔平铺滑块设计。
      expect(content.track).toContain("url(");
      expect(content.thumb).toContain("url(");
    }
  }
});

test("超宽块级公式可以滚动到最后一项", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.evaluate(() => document.fonts.ready);
  /** 横向滚动后，完整展开式的最后一项应从滚动区外进入可视区。 */
  const layout = await page.locator(".scribdown-math__scroll").evaluate((scroll) => {
    /** KaTeX 使用一列 .base 元素排版整个展开式。 */
    const lastTerm = scroll.querySelector(".katex-html > .base:last-child")!;
    /** 公式末端在初始位置和滚动后的坐标。 */
    const initialRight = lastTerm.getBoundingClientRect().right;
    scroll.scrollLeft = scroll.scrollWidth;
    return {
      viewportRight: scroll.getBoundingClientRect().right,
      initialRight,
      finalRight: lastTerm.getBoundingClientRect().right,
      remaining: scroll.scrollWidth - scroll.clientWidth - scroll.scrollLeft
    };
  });
  expect(layout.initialRight).toBeGreaterThan(layout.viewportRight);
  expect(layout.finalRight).toBeLessThanOrEqual(layout.viewportRight + 1);
  expect(layout.remaining).toBeLessThanOrEqual(1);
});

test("普通短表按内容收缩", async ({ page }) => {
  await page.goto(fixtureUrl);
  /** 缩减样例到一行两列，直接验证其外框不会占满正文或预留空白滚动区。 */
  const layout = await page
    .getByRole("table", { name: "构建记录" })
    .evaluate((element: HTMLTableElement) => {
      for (const row of Array.from(element.rows)) {
        while (row.cells.length > 2) row.deleteCell(-1);
      }
      /** 短表的真实外框。 */
      const frame = element.parentElement!.getBoundingClientRect();
      return {
        width: frame.width,
        articleWidth: element.closest("article")!.clientWidth,
        height: frame.height,
        rowsHeight: element.tHead!.offsetHeight + element.tBodies[0].offsetHeight,
        excessWidth: element.scrollWidth - element.clientWidth,
        excessHeight: element.scrollHeight - element.clientHeight
      };
    });
  expect(layout.width).toBeLessThan(layout.articleWidth);
  expect(layout.height).toBeLessThanOrEqual(layout.rowsHeight + 10);
  expect(layout.excessWidth).toBeLessThanOrEqual(1);
  expect(layout.excessHeight).toBeLessThanOrEqual(1);

  await page.emulateMedia({ media: "print" });
  /** 再检查原生纸面表格，短表无需拉伸到正文宽度。 */
  const printed = await page.getByRole("table", { name: "构建记录" }).boundingBox();
  expect(printed!.width).toBeLessThan(layout.articleWidth);
});

test("1–5 级标题展示递进变细的蜡笔下划线与右侧三道短直线装饰，6 级保持素净且打印一致", async ({
  page
}) => {
  await page.goto(fixtureUrl);
  await page.locator("article").evaluate((article) => {
    /** 构造 1–6 级标准标题节点并写入不同随机因子，统一校验屏幕、旋转与打印契约。 */
    const randValues = ["0.12", "0.36", "0.61", "0.78", "0.93", "0.5"];
    const headings = [1, 2, 3, 4, 5, 6].map((level, index) => {
      /** 当前层级标题元素。 */
      const heading = document.createElement(`h${level}`);
      heading.style.setProperty("--scribdown-rand", randValues[index]);
      /** 标题文本包裹节点，与渲染器输出保持一致。 */
      const mark = document.createElement("span");
      mark.className = "scribdown-heading-mark";
      mark.textContent = `第 ${level} 级标题`;
      heading.append(mark);
      return heading;
    });
    article.replaceChildren(...headings);
  });

  /**
   * 读取 1–6 级标题下划线（::before）与右侧三道短直线（::after）的实际样式、尺寸与旋转矩阵。
   */
  const readHeadings = () =>
    page.locator("article").evaluate((article) =>
      [1, 2, 3, 4, 5, 6].map((level) => {
        /** 当前层级标题元素。 */
        const element = article.querySelector(`h${level}`)!;
        /** 标题盒计算样式，用于确认左侧与正文齐平且仅右侧留白。 */
        const box = getComputedStyle(element);
        /** 下划线伪元素计算样式。 */
        const before = getComputedStyle(element, "::before");
        /** 右侧三道短直线伪元素计算样式。 */
        const after = getComputedStyle(element, "::after");
        return {
          level,
          paddingLeft: parseFloat(box.paddingLeft) || 0,
          paddingRight: parseFloat(box.paddingRight) || 0,
          before: {
            content: before.content,
            height: parseFloat(before.height) || 0,
            color: before.backgroundColor,
            mask: before.maskImage,
            printAdjust: before.printColorAdjust
          },
          after: {
            content: after.content,
            sparkWidth: parseFloat(after.width) || 0,
            transform: after.transform,
            color: after.backgroundColor,
            mask: after.maskImage,
            printAdjust: after.printColorAdjust
          }
        };
      })
    );

  /** 屏幕预览下的 1–6 级标题样式快照。 */
  const screenHeadings = await readHeadings();
  /** 带下划线与右侧短直线装饰的 1–5 级标题集合。 */
  const decoratedHeadings = screenHeadings.slice(0, 5);
  /** 不应附加下划线与短直线装饰的 6 级标题。 */
  const sixthHeading = screenHeadings[5];

  for (const heading of decoratedHeadings) {
    expect(heading.paddingLeft).toBe(0);
    expect(heading.paddingRight).toBeGreaterThan(0);
    expect(heading.before.content).toBe('""');
    expect(heading.before.mask).toContain("crayon-band-horizontal.svg");
    expect(heading.before.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(heading.after.content).toBe('""');
    expect(heading.after.mask).toContain("crayon-heading-sparks.svg");
    expect(heading.after.color).not.toBe("rgba(0, 0, 0, 0)");
    expect(heading.after.transform).not.toBe("none");
  }

  // 关键步骤：校验 1–5 级下划线厚度与右侧短直线尺寸严格逐级递减，且每级配色与旋转角互异。
  for (let index = 0; index < decoratedHeadings.length - 1; index += 1) {
    expect(decoratedHeadings[index].before.height).toBeGreaterThan(
      decoratedHeadings[index + 1].before.height
    );
    expect(decoratedHeadings[index].after.sparkWidth).toBeGreaterThan(
      decoratedHeadings[index + 1].after.sparkWidth
    );
  }
  expect(new Set(decoratedHeadings.map((item) => item.before.color)).size).toBe(5);
  expect(new Set(decoratedHeadings.map((item) => item.after.transform)).size).toBe(5);

  expect(sixthHeading.before.content).toBe("none");
  expect(sixthHeading.after.content).toBe("none");

  await page.emulateMedia({ media: "print" });
  /** 打印媒体下的 1–6 级标题样式快照。 */
  const printHeadings = await readHeadings();
  for (const heading of printHeadings.slice(0, 5)) {
    expect(heading.before.printAdjust).toBe("exact");
    expect(heading.after.printAdjust).toBe("exact");
    expect(heading.before.height).toBeCloseTo(screenHeadings[heading.level - 1].before.height);
    expect(heading.before.color).toBe(screenHeadings[heading.level - 1].before.color);
    expect(heading.after.color).toBe(screenHeadings[heading.level - 1].after.color);
  }
});
