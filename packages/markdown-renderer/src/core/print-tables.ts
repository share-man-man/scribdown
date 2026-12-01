import {
  MARKDOWN_SOURCE_DATA_ATTRIBUTE,
  PRINT_TABLE_LAYOUT,
  TABLE_PRINT_GROUPS_CLASS_NAME,
  TABLE_WRAPPER_CLASS_NAME,
  t
} from "@scribdown/shared";

/** 中文、日文、韩文、全角标点和常见 emoji 按两个半角字符估算。 */
const wideCharacter =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}\u3000-\u303f\uff01-\uff60]/u;

/**
 * 估算一列为维持可读性所需的宽度，不依赖屏幕视口或打印前的滚动位置。
 * @param cell 已渲染的单元格。
 * @param isKey 是否是每组重复的标识列，常规编号应在一行内读完。
 * @returns 含左右留白的宽度，单位为半角字符。
 */
function readableCellWidth(cell: HTMLTableCellElement, isKey: boolean): number {
  /** 标识列优先整行显示，普通表头和内容分别允许折成两行和三行。 */
  const lines = isKey
    ? 1
    : cell.tagName === "TH"
      ? PRINT_TABLE_LAYOUT.headerLines
      : PRINT_TABLE_LAYOUT.bodyLines;
  /** 超长文本达到单列预算后就停止计数。 */
  const limit = PRINT_TABLE_LAYOUT.maximumColumnWidth * lines;
  /** 单元格正文的半角字符等效长度。 */
  let length = 0;
  for (const char of (cell.textContent ?? "").trim()) {
    length += wideCharacter.test(char) ? 2 : 1;
    if (length >= limit) break;
  }
  return (
    Math.max(PRINT_TABLE_LAYOUT.minimumColumnWidth, Math.ceil(Math.min(length, limit) / lines)) +
    PRINT_TABLE_LAYOUT.columnPadding
  );
}

/**
 * 为连续数据列分组；每组单独预留首列宽度，保留原始列序。
 * @param widths 包含首列在内的各列可读宽度。
 * @returns 每组数据列的起始下标（从 1 开始，0 留给首列）。
 */
function groupStarts(widths: number[]): number[] {
  /** 每组可供数据列使用的宽度。 */
  const capacity = PRINT_TABLE_LAYOUT.readableWidth - widths[0];
  /** 从右向左装满，求出放下剩余列所需的最少组数，以及每组最早起点。 */
  const starts: number[] = [];
  /** 当前反向分组已占的列宽。 */
  let used = 0;
  /** 所有尚待分配的数据列的合计宽度。 */
  let remaining = 0;
  for (let index = widths.length - 1; index >= 1; index--) {
    if (used + widths[index] > capacity) {
      starts.push(index + 1);
      used = 0;
    }
    used += widths[index];
    remaining += widths[index];
  }
  starts.push(1);
  starts.reverse();
  // 将各界线向右调整到最接近本组平均宽度的位置，兼顾两端分组的可读性。
  for (let group = 0; group < starts.length - 1; group++) {
    /** 尚待分配的分组数，包含当前组。 */
    const groupsLeft = starts.length - group;
    /** 各剩余组的理想平均宽度。 */
    const target = remaining / groupsLeft;
    /** 下一组不能早于从右贪心求出的起点；本组至少留一列。 */
    let end = Math.max(starts[group] + 1, starts[group + 1]);
    /** 当前选定区间的宽度。 */
    let width = widths.slice(starts[group], end).reduce((sum, column) => sum + column, 0);
    while (
      end < widths.length - groupsLeft + 1 &&
      width + widths[end] <= capacity &&
      Math.abs(width + widths[end] - target) < Math.abs(width - target)
    ) {
      width += widths[end];
      end++;
    }
    starts[group + 1] = end;
    remaining -= width;
  }
  return starts;
}

/**
 * 根据原表的行分区生成独立表格，只复制本组需要的单元格。
 * @param source 已渲染且通过矩形结构检查的原始表格。
 * @param first 第一项数据列的原始下标（含）。
 * @param end 末项数据列的原始下标之后的位置（不含）。
 */
function makeGroup(source: HTMLTableElement, first: number, end: number): HTMLTableElement {
  /** 浅复制保留表格级的语言、方向与无障碍属性。 */
  const group = source.cloneNode(false) as HTMLTableElement;
  group.removeAttribute("id");
  group.removeAttribute(MARKDOWN_SOURCE_DATA_ATTRIBUTE);
  /** 保留原表标题中的行内格式，并注明当前分组覆盖的源列。 */
  const caption = source.caption?.cloneNode(true) as HTMLTableCaptionElement | undefined;
  if (caption) group.append(caption);
  group
    .createCaption()
    .append(
      caption?.textContent ? " · " : "",
      t("table.printColumns", { first: first + 1, last: end, total: source.rows[0].cells.length })
    );
  /** 只遍历原表直接行分区，维持多段 tbody 和 tfoot 顺序。 */
  const sections = source.querySelectorAll<HTMLTableSectionElement>(
    ":scope > :is(thead, tbody, tfoot)"
  );
  for (const section of Array.from(sections)) {
    /** 保留 thead 以便浏览器在下一纸页再次输出表头。 */
    const groupSection = section.cloneNode(false) as HTMLTableSectionElement;
    for (const row of Array.from(section.rows)) {
      /** 保留行属性、首列标识及此组的原始单元格。 */
      const groupRow = row.cloneNode(false) as HTMLTableRowElement;
      groupRow.append(row.cells[0].cloneNode(true));
      for (let index = first; index < end; index++) {
        groupRow.append(row.cells[index].cloneNode(true));
      }
      groupSection.append(groupRow);
    }
    group.append(groupSection);
  }
  return group;
}

/**
 * 为可安全拆分的超宽矩形表生成纸面列分组。
 * @param table 阅读视图中的原始表格。
 * @returns 有多个分组时返回尚未挂载的容器。
 */
function makePrintGroups(table: HTMLTableElement): HTMLDivElement | undefined {
  /** 从首行取得二维表的列数。 */
  const count = table.rows[0]?.cells.length ?? 0;
  // 即使每列都很长也能排下的小表不需要扫描正文。
  if (
    count * (PRINT_TABLE_LAYOUT.maximumColumnWidth + PRINT_TABLE_LAYOUT.columnPadding) <=
    PRINT_TABLE_LAYOUT.readableWidth
  ) {
    return;
  }
  // 嵌套表、显式列定义、文内锚点与按 ID 关联的表头保留原生结构，避免破坏引用。
  if (
    table.parentElement?.closest("table") ||
    table.querySelector("table, colgroup, [id], [headers]")
  ) {
    return;
  }
  /** 每一列在所有行中需要的最大可读宽度。 */
  const widths = Array<number>(count).fill(0);
  for (const row of Array.from(table.rows)) {
    if (row.cells.length !== count) return;
    for (const [index, cell] of Array.from(row.cells).entries()) {
      if (cell.colSpan !== 1 || cell.rowSpan !== 1) return;
      widths[index] = Math.max(widths[index], readableCellWidth(cell, index === 0));
    }
  }
  /** 第一个分组之后仍有数据才需要创建打印副本。 */
  const starts = groupStarts(widths);
  if (starts.length === 1) return;
  /** 所有分组先在离屏节点完成，避免部分表格显示在浏览器打印预览中。 */
  const groups = table.ownerDocument.createElement("div");
  groups.className = TABLE_PRINT_GROUPS_CLASS_NAME;
  starts.forEach((start, index) =>
    groups.append(makeGroup(table, start, starts[index + 1] ?? count))
  );
  return groups;
}

/**
 * 在原始表格旁准备本轮打印需要的列分组；屏幕始终保留原表和复制按钮。
 * @param root 包含已增强 Markdown 表格的正文或文档。
 * @returns 只移除本次创建节点的清理函数，可重复调用。
 */
export function prepareWideTablesForPrint(root: ParentNode): () => void {
  /** 待挂载的独立打印分组，所有表格准备成功后一次提交。 */
  const additions = new Map<HTMLTableElement, HTMLDivElement>();
  /** 仅处理已挂载复制和阅读控件的原表。 */
  const tables = root.querySelectorAll<HTMLTableElement>(`.${TABLE_WRAPPER_CLASS_NAME} > table`);
  for (const table of Array.from(tables)) {
    if (table.parentElement?.querySelector(`:scope > .${TABLE_PRINT_GROUPS_CLASS_NAME}`)) continue;
    /** 普通表格不产生打印副本。 */
    const groups = makePrintGroups(table);
    if (groups) additions.set(table, groups);
  }
  additions.forEach((groups, table) => table.after(groups));
  return () => additions.forEach((groups) => groups.remove());
}

/** 同一文档更新正文时复用打印事件。 */
const boundDocuments = new WeakSet<Document>();

/**
 * 原生打印入口也需要在分页之前展开超宽表格，关闭对话框后移除分组。
 * @param document 已挂载表格的预览文档。
 */
export function bindTablePrintEvents(document: Document): void {
  /** 本次预览所属的浏览器窗口。 */
  const view = document.defaultView;
  if (!view || boundDocuments.has(document)) return;
  boundDocuments.add(document);
  /** 只清理本轮打印生成的临时表格。 */
  let restore: (() => void) | undefined;
  view.addEventListener("beforeprint", () => {
    restore ??= prepareWideTablesForPrint(document);
  });
  view.addEventListener("afterprint", () => {
    restore?.();
    restore = undefined;
  });
}
