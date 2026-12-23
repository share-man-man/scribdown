// @vitest-environment jsdom
import {
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  TABLE_PRINT_GROUPS_CLASS_NAME,
  TABLE_WRAPPER_CLASS_NAME
} from "@scribdown/shared";
import { afterEach, describe, expect, it } from "vitest";
import { hydrateMarkdown, renderMarkdown } from "../index";
import { prepareWideTablesForPrint } from "./print-tables";

/** 原表与打印分组均为同一个壳层的直接子元素。 */
const groupsSelector = `.${TABLE_WRAPPER_CLASS_NAME} > .${TABLE_PRINT_GROUPS_CLASS_NAME}`;

/**
 * 生成并挂载矩形 GFM 表格，包含短数值、长文案及带格式的可点击字段。
 * @param columns 包含记录编号在内的总列数。
 */
async function mountTable(columns: number): Promise<HTMLTableElement> {
  /** 每项代表一个可以横向对照的数据字段。 */
  const fields = Array.from({ length: columns - 1 }, (_, index) => index + 1);
  /** 首行的末列包含两个行内元素，可检查分组过程是否保留格式。 */
  const lines = [
    ["记录编号", ...fields.map((number) => `字段 ${number}`)],
    Array<string>(columns).fill("---"),
    [
      "MTR-A",
      ...fields.slice(0, -1).map((number) => String(number)),
      "**批次** [详情](https://example.org/archive)"
    ],
    [
      "MTR-B",
      ...fields.slice(0, -1).map((number) => String(number * 2)),
      "本周期已复核的完整计量记录"
    ]
  ];
  /** 挂载到正文以覆盖浏览器打印以及常规导出的共用渲染链路。 */
  const article = document.body.appendChild(document.createElement("article"));
  article.className = SCRIBDOWN_MARKDOWN_CLASS_NAME;
  article.innerHTML = await renderMarkdown(
    lines.map((cells) => `| ${cells.join(" | ")} |`).join("\n")
  );
  hydrateMarkdown(article);
  return article.querySelector("table")!;
}

afterEach(() => {
  window.dispatchEvent(new Event("afterprint"));
  document.body.replaceChildren();
});

describe("宽表打印分组", () => {
  it.each([50, 93])("将 %i 列按原序分组，每组的行都能按相同的首列对应", async (columns) => {
    /** 记录原表内容与节点，用于检查打印和恢复都没有改写原始表格。 */
    const source = await mountTable(columns);
    /** 保存原表内容以比较表头及行内格式。 */
    const originalRows = source.innerHTML;
    /** 完成打印后撤下本轮的分组。 */
    const restore = prepareWideTablesForPrint(document);
    /** 按阅读顺序取得本轮生成的表格。 */
    const tables = Array.from(
      document.querySelectorAll<HTMLTableElement>(`${groupsSelector} > table`)
    );
    expect(tables.length).toBeGreaterThan(1);
    // 每组都有标题并包含所有数据行。
    for (const table of tables) {
      expect(table.caption?.textContent?.trim()).toBeTruthy();
      expect(table.rows).toHaveLength(source.rows.length);
    }
    // 原表中的每一行（含表头）都应能从各个分组复原。
    for (const row of Array.from(source.rows)) {
      /** 按组拼回本行，首列只参与记录对应，不重复计入数据字段。 */
      const values = tables.flatMap((table) => {
        /** 同一记录在当前分组中的首列应仍为原始行标识。 */
        const [key, ...data] = Array.from(table.rows[row.rowIndex].cells);
        expect(key.textContent).toBe(row.cells[0].textContent);
        return data.map((cell) => cell.textContent);
      });
      expect(values).toEqual(
        Array.from(row.cells)
          .slice(1)
          .map((cell) => cell.textContent)
      );
    }
    /** 行内加粗和链接都在最后一组的首条记录中。 */
    const lastField = tables.at(-1)!.tBodies[0].rows[0].lastElementChild!;
    expect(lastField.querySelector("strong")?.textContent).toBe("批次");
    expect(lastField.querySelector("a")?.getAttribute("href")).toBe("https://example.org/archive");
    expect(source.innerHTML).toBe(originalRows);
    restore();
    expect(document.querySelector(groupsSelector)).toBeNull();
    expect(document.querySelector("table")).toBe(source);
    expect(source.innerHTML).toBe(originalRows);
  });

  it("取消原生打印后移除分组，重新挂载后下轮读取最新值", async () => {
    /** 两次打印复用正在阅读的表格。 */
    const source = await mountTable(50);
    window.dispatchEvent(new Event("beforeprint"));
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.querySelectorAll(groupsSelector)).toHaveLength(1);
    window.dispatchEvent(new Event("afterprint"));
    expect(document.querySelector(groupsSelector)).toBeNull();

    // 模拟文档更新后的第二次 hydration，再使用浏览器的打印快捷键。
    source.tBodies[0].rows[1].cells[49].textContent = "本次更新后的末值";
    hydrateMarkdown(source.closest("article")!);
    window.dispatchEvent(new Event("beforeprint"));
    expect(document.querySelectorAll(groupsSelector)).toHaveLength(1);
    expect(document.querySelector(groupsSelector)?.textContent).toContain("本次更新后的末值");
    window.dispatchEvent(new Event("afterprint"));
    expect(document.querySelectorAll("table")).toHaveLength(1);
  });

  it("同样是 12 列，短数值能排在一组，长文本按可读宽度分组", async () => {
    /** 两张表仅字段内容的长度不同。 */
    const compact = await mountTable(12);
    /** 将这张表的数据列替换为完整的长标识符。 */
    const longValues = await mountTable(12);
    Array.from(longValues.tBodies[0].rows[0].cells)
      .slice(1)
      .forEach((cell, index) => {
        cell.textContent = `release-build-manifest-${index}-ddba281dee38e57240f89cf6b718ef43`;
      });
    /** 同一次原生打印处理两张表。 */
    const restore = prepareWideTablesForPrint(document);
    expect(compact.parentElement!.querySelector(groupsSelector)).toBeNull();
    expect(longValues.parentElement!.querySelector(groupsSelector)).not.toBeNull();
    restore();
  });

  it("常规 12 列表和带合并单元格的宽表保持原有结构", async () => {
    await mountTable(12);
    /** 两行中的第一列合并，第二行移除已被占用的位置。 */
    const rowSpanTable = await mountTable(50);
    rowSpanTable.tBodies[0].rows[0].cells[0].rowSpan = 2;
    rowSpanTable.tBodies[0].rows[1].deleteCell(0);
    /** 表头合并两个相邻的字段。 */
    const colSpanTable = await mountTable(50);
    colSpanTable.tHead!.rows[0].cells[1].colSpan = 2;
    colSpanTable.tHead!.rows[0].deleteCell(2);
    /** 为三个输入在同一个打印周期准备布局。 */
    const restore = prepareWideTablesForPrint(document);
    expect(document.querySelector(groupsSelector)).toBeNull();
    expect(document.querySelectorAll("table")).toHaveLength(3);
    restore();
  });
});
