/**
 * 手绘质感增强：
 * 1. rehypeFrameClass：为用户手写的内容折叠块 <details> 打上 scribdown-details + scribdown-frame，
 *    并为其 summary 打上折叠箭头 class；
 * 2. hydrateFrameBorders：在 DOM hydration 阶段，为正文内每个语法节点按内容稳定哈希写入
 *    统一的确定性随机因子 `--scribdown-rand`（[0, 1)），由 CSS 按该单一因子派生边框相位、
 *    标题下划线偏移、列表 / 任务图标微旋、图片与胶带微倾等全部手绘扰动；
 *    最外层 `.scribdown-markdown` 整页纸保持稳定，不写入随机因子或偏移。
 */

import {
  CALLOUT_CLASS_NAME,
  CODE_BLOCK_CLASS_NAME,
  DETAILS_CLASS_NAME,
  DISCLOSURE_SUMMARY_CLASS_NAME,
  FRAME_CLASS_NAME,
  FRAME_CROSS_CLASS_NAME,
  FRAME_CROSS_PENCIL_CLASS_NAME,
  FRAME_SEED_DATA_ATTRIBUTE,
  FRONTMATTER_CLASS_NAME,
  IMAGE_FRAME_CLASS_NAME,
  MARKDOWN_SOURCE_DATA_ATTRIBUTE,
  MATH_DISPLAY_CLASS_NAME,
  MATH_ERROR_CLASS_NAME,
  MATH_INLINE_CLASS_NAME,
  MERMAID_FIGURE_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SHEET_DECOR_CLASS_NAME,
  SHEET_PEGS_CLASS_NAME,
  SHEET_PEG_HOLE_CLASS_NAME,
  SHEET_PEG_SLOT_CLASS_NAME,
  SHEET_TRIM_CLASS_NAME,
  SHEET_TRIM_CORNER_CLASS_NAMES,
  SYNTAX_RAND_CSS_VAR,
  TABLE_WRAPPER_CLASS_NAME,
  TOC_CLASS_NAME,
  TOC_ITEM_CLASS_PREFIX,
  VIDEO_FRAME_CLASS_NAME
} from "@scribdown/shared";

import type { Element, Root } from "hast";
import { classnames } from "hast-util-classnames";
import { visit } from "unist-util-visit";

// FNV-1a 32 位哈希初始偏移基数。
const FNV1A_OFFSET_BASIS = 0x811c9dc5;

// FNV-1a 32 位哈希素数乘子。
const FNV1A_PRIME = 0x01000193;

// 内容指纹参与哈希的最大字符数，防止超大代码块或长引用反复扫描全文。
const FRAME_FINGERPRINT_MAX_LENGTH = 256;

// 需要分配统一确定性随机因子 `--scribdown-rand` 的语法节点选择器（不包含最外层整页纸容器）。
const SYNTAX_RANDOM_TARGET_SELECTOR = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  `li:not(.${TOC_ITEM_CLASS_PREFIX})`,
  `.${FRAME_CLASS_NAME}`,
  `.${FRONTMATTER_CLASS_NAME}`,
  `.${TOC_CLASS_NAME}`,
  `.${DETAILS_CLASS_NAME}`,
  "blockquote",
  `.${CALLOUT_CLASS_NAME}`,
  `.${CODE_BLOCK_CLASS_NAME}`,
  `.${MERMAID_FIGURE_CLASS_NAME}`,
  `.${IMAGE_FRAME_CLASS_NAME}`,
  `.${VIDEO_FRAME_CLASS_NAME}`,
  `.${TABLE_WRAPPER_CLASS_NAME}`,
  `.${MATH_DISPLAY_CLASS_NAME}`,
  `.${MATH_ERROR_CLASS_NAME}.${MATH_INLINE_CLASS_NAME}`,
  "hr",
  "mark",
  "del",
  "s",
  "u",
  "code:not(pre code)",
  "kbd"
].join(", ");

/**
 * 单个语法节点计算出的确定性随机种子与归一化随机因子。
 */
interface SyntaxRandomFactor {
  /** 确定性 32 位无符号种子。 */
  seed: number;
  /** 归一化确定性随机因子，范围 `[0, 1)`，保留 4 位小数。 */
  rand: number;
}

/**
 * rehype 插件：为内容折叠块与原生表格注入手绘边框原语 class，实现样式层的显式 opt-in。
 * 用户手写的原生 <details>（非目录用）打上 scribdown-details + scribdown-frame + 直角铅笔出头框类；
 * <table> 打上 scribdown-frame，使未包裹态与打印列分组表直接复用 frame.css 九宫格钢笔边框。
 * 该插件运行在 rehype-raw 之后、rehype-sanitize 之前，注入的 class 由 sanitize 白名单放行。
 * @returns hast 转换器。
 */
function rehypeFrameClass(): (tree: Root) => void {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName === "table") {
        // 关键步骤：让原生表格与打印列组表格显式 opt-in 钢笔圆角外框。
        classnames(node, FRAME_CLASS_NAME);
        return;
      }

      if (node.tagName !== "details") {
        return;
      }

      // 当前 details 已有的 class 列表（可能是数组、字符串或缺失）。
      const classNames = normalizeClassNames(node.properties.className);

      // 目录根使用自己的命名空间，不当作内容折叠块处理。
      if (!classNames.includes(TOC_CLASS_NAME)) {
        // 关键步骤：hast-util-classnames 追加 class 并去重，使用直角铅笔实线出头框原语。
        classnames(
          node,
          DETAILS_CLASS_NAME,
          FRAME_CLASS_NAME,
          FRAME_CROSS_CLASS_NAME,
          FRAME_CROSS_PENCIL_CLASS_NAME
        );

        // 直接子级 summary：复用目录的手绘展开 / 收起箭头。
        const summary = node.children.find(
          (child): child is Element => child.type === "element" && child.tagName === "summary"
        );
        if (summary) {
          classnames(summary, DISCLOSURE_SUMMARY_CLASS_NAME);
        }
      }
    });
  };
}

/**
 * 将 hast 节点的 className 属性标准化为字符串数组。
 * @param className hast 节点上的 className 属性原值。
 * @returns 标准化后的 class 名数组。
 */
function normalizeClassNames(className: unknown): string[] {
  if (Array.isArray(className)) {
    return className.filter((item): item is string => typeof item === "string");
  }
  if (typeof className === "string") {
    return className.split(/\s+/u).filter(Boolean);
  }
  return [];
}

/**
 * 计算字符串的 FNV-1a 32 位无符号确定性哈希值。
 * @param input 待哈希的指纹字符串。
 * @returns 32 位无符号整数哈希值。
 */
function hashStringFnv1a(input: string): number {
  // 累积哈希状态，初始化为 FNV-1a 偏移基数。
  let hash = FNV1A_OFFSET_BASIS;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, FNV1A_PRIME);
  }

  return hash >>> 0;
}

/**
 * 创建基于 Mulberry32 的确定性伪随机数生成器。
 * @param seed 32 位无符号整数种子。
 * @returns 每次调用返回 `[0, 1)` 区间浮点数的生成器函数。
 */
function createSeededRandom(seed: number): () => number {
  // 内部滚动状态，保证每次取值互不相关且可重现。
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    // 中间混淆值，提升低位分布均匀度。
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 根据节点指纹计算统一的确定性种子与归一化随机因子 `[0, 1)`。
 * @param fingerprint 唯一描述节点类型、内容与同内容出现序号的指纹字符串。
 * @returns 包含 32 位无符号种子与 4 位小数随机因子的对象。
 */
function computeSyntaxRandomFactor(fingerprint: string): SyntaxRandomFactor {
  // 由内容指纹哈希得到的稳定 32 位种子。
  const seed = hashStringFnv1a(fingerprint);
  // 归一化随机因子（0 <= rand < 1），供 CSS 各处用三角函数与 calc 派生多维度扰动。
  const rand = Number(createSeededRandom(seed)().toFixed(4));

  return {
    seed,
    rand
  };
}

/**
 * 提取单个语法节点的稳定内容指纹（不依赖行号或瞬态交互 class，避免重排/加载完成时跳动）。
 * @param element 目标语法元素。
 * @returns 归一化后的基础指纹文本。
 */
function buildSyntaxBaseFingerprint(element: HTMLElement): string {
  // 标签名，用于区分同类文本但语义不同的元素。
  const tagName = element.tagName.toLowerCase();
  // 仅保留稳定的语义类名，过滤加载/交互瞬态修饰类。
  const stableClasses = Array.from(element.classList)
    .filter(
      (name) =>
        !name.endsWith("--loading") &&
        !name.endsWith("--loaded") &&
        !name.endsWith("--failed") &&
        !name.endsWith("--dragging") &&
        !name.endsWith("--drag-mode")
    )
    .sort()
    .join(".");
  // 优先读取原始 Markdown 属性（Mermaid / 表格等在加载前即稳定存在）。
  const markdownSource = element.getAttribute(MARKDOWN_SOURCE_DATA_ATTRIBUTE);
  // 图片/视频框优先读取媒体地址，避免空文本卡片撞指纹。
  const mediaSource =
    element.querySelector("img, video, source")?.getAttribute("src") ??
    element.querySelector("img")?.getAttribute("alt") ??
    "";
  // 折叠空白并截断后的正文摘要。
  const normalizedText = (markdownSource ?? element.textContent ?? "")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, FRAME_FINGERPRINT_MAX_LENGTH);

  return `${tagName}|${stableClasses}|${mediaSource}|${normalizedText}`;
}

/**
 * 为已渲染容器内的所有语法节点注入统一的确定性随机因子 `--scribdown-rand`（[0, 1)）。
 * 同一内容重复渲染结果完全一致；内容相同的同类节点会按出现序号错开随机因子；
 * 最外层整页纸容器（`.scribdown-markdown` / `<article>`）保持端正稳定，不写入随机因子。
 * @param rootElement 包含 Markdown 渲染结果的根节点（通常为 `.scribdown-markdown`）。
 */
function hydrateFrameBorders(rootElement: ParentNode): void {
  // 关键步骤：仅收集正文内部的语法子节点，显式排除最外层整页纸容器本身。
  const targetElements = Array.from(
    rootElement.querySelectorAll<HTMLElement>(SYNTAX_RANDOM_TARGET_SELECTOR)
  );

  // 记录相同基础指纹的出现次数，保证内容完全一致的两个节点依然错开随机因子。
  const seenFingerprintCounts = new Map<string, number>();

  for (const element of targetElements) {
    // 当前语法节点的基础内容指纹。
    const baseFingerprint = buildSyntaxBaseFingerprint(element);
    // 相同内容节点的稳定序号（从 0 起算）。
    const occurrenceIndex = seenFingerprintCounts.get(baseFingerprint) ?? 0;
    seenFingerprintCounts.set(baseFingerprint, occurrenceIndex + 1);

    // 结合出现序号的最终指纹与确定性随机因子。
    const factor = computeSyntaxRandomFactor(`${baseFingerprint}#${occurrenceIndex}`);

    // 关键步骤：仅写入单一可追踪种子与归一化随机因子，边框相位/倾角/下划线偏移均由 CSS 派生。
    element.setAttribute(FRAME_SEED_DATA_ATTRIBUTE, String(factor.seed));
    element.style.setProperty(SYNTAX_RAND_CSS_VAR, String(factor.rand));
  }
}

/**
 * 为正文纸张容器（`.scribdown-markdown`）挂载动画用纸定位孔与四角水色铅笔构图角线。
 * 装饰层设为 `aria-hidden="true"` 且置于末尾，避免干扰 `:first-child` 与无障碍朗读，重复调用幂等。
 * @param rootElement 包含 Markdown 渲染结果的根节点（可以是纸张容器自身或其祖先）。
 */
function hydrateSheetDecor(rootElement: ParentNode): void {
  /** 需要挂载壳层装饰的正文纸张节点列表。 */
  const sheetElements: HTMLElement[] = [];
  if (
    "classList" in rootElement &&
    rootElement instanceof Element &&
    rootElement.classList.contains(SCRIBDOWN_MARKDOWN_CLASS_NAME)
  ) {
    sheetElements.push(rootElement as HTMLElement);
  } else {
    sheetElements.push(
      ...Array.from(rootElement.querySelectorAll<HTMLElement>(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`))
    );
  }

  for (const sheetElement of sheetElements) {
    // 关键步骤：幂等检查，避免重复 hydrate 叠加多套定位孔或构图角线。
    if (sheetElement.querySelector(`:scope > .${SHEET_DECOR_CLASS_NAME}`)) {
      continue;
    }

    /** 所属 document，用于创建纸张壳层装饰节点。 */
    const ownerDocument = sheetElement.ownerDocument;
    if (!ownerDocument) {
      continue;
    }

    /** 纸张壳层装饰外容器。 */
    const decorElement = ownerDocument.createElement("div");
    decorElement.className = SHEET_DECOR_CLASS_NAME;
    decorElement.setAttribute("aria-hidden", "true");

    /** 顶部居中动画用纸定位孔组（左圆孔 + 中长槽 + 右圆孔）。 */
    const pegsElement = ownerDocument.createElement("div");
    pegsElement.className = SHEET_PEGS_CLASS_NAME;
    /** 左侧圆形定位孔。 */
    const leftHoleElement = ownerDocument.createElement("i");
    leftHoleElement.className = SHEET_PEG_HOLE_CLASS_NAME;
    /** 中央长条定位槽。 */
    const centerSlotElement = ownerDocument.createElement("i");
    centerSlotElement.className = SHEET_PEG_SLOT_CLASS_NAME;
    /** 右侧圆形定位孔。 */
    const rightHoleElement = ownerDocument.createElement("i");
    rightHoleElement.className = SHEET_PEG_HOLE_CLASS_NAME;
    pegsElement.append(leftHoleElement, centerSlotElement, rightHoleElement);
    decorElement.appendChild(pegsElement);

    /** 四角构图角线方位修饰类列表。 */
    const cornerClassNames = Object.values(SHEET_TRIM_CORNER_CLASS_NAMES);
    for (const cornerClassName of cornerClassNames) {
      /** 单枚构图角线装饰元素。 */
      const trimElement = ownerDocument.createElement("i");
      trimElement.className = `${SHEET_TRIM_CLASS_NAME} ${cornerClassName}`;
      decorElement.appendChild(trimElement);
    }

    sheetElement.appendChild(decorElement);
  }
}

export {
  computeSyntaxRandomFactor,
  createSeededRandom,
  hashStringFnv1a,
  hydrateFrameBorders,
  hydrateSheetDecor,
  rehypeFrameClass
};
