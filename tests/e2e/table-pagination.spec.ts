import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

test("长表逐页重印表头，普通行完整，超过一页的行可以续排", async ({ page }) => {
  await page.goto(pathToFileURL(resolve("tests/e2e/fixtures/print-preview.html")).href);
  await page.getByRole("table", { name: "构建记录" }).evaluate((table: HTMLTableElement) => {
    /** 页尾能放下表头与第一条记录，只能放下第二条记录的一部分。 */
    const spacer = document.createElement("p");
    spacer.style.height = "calc(100vh - 260px)";
    spacer.textContent = "上文";
    table.closest("article")!.replaceChildren(spacer, table.parentElement!);
    table.tHead!.innerHTML = '<tr><th><a href="https://example.test/head">说明</a></th></tr>';
    table.tBodies[0].innerHTML = `
      <tr><td>短记录</td></tr>
      <tr><td><a href="https://example.test/start">记录开头</a><br>${"同一条记录<br>".repeat(8)}<a href="https://example.test/end">记录末尾</a></td></tr>
      <tr><td><a href="https://example.test/tall">超高记录</a><br>${"续行<br>".repeat(140)}<a href="https://example.test/last">最后一行</a></td></tr>`;
  });
  /**
   * 用 PDF 外链注释定位指定纸页上的表头和数据行。
   * @param pageRanges 由 Chromium 导出的实际页码范围。
   */
  async function markers(pageRanges: string) {
    /** 本次导出只包含指定纸页的注释。 */
    const pdf = await page.pdf({ format: "A4", pageRanges });
    return ["head", "start", "end", "tall", "last"].filter((id) =>
      pdf.includes(`https://example.test/${id}`)
    );
  }
  expect(await markers("1")).toEqual(["head"]);
  expect(await markers("2")).toEqual(expect.arrayContaining(["head", "start", "end"]));
  expect(await markers("3")).toContain("head");
  /** 超高记录已开始，但其末行需在后续纸页打印。 */
  const firstPages = await markers("1-3");
  expect(firstPages).toContain("tall");
  expect(firstPages).not.toContain("last");
  expect(await markers("4-")).toEqual(expect.arrayContaining(["head", "last"]));
});
