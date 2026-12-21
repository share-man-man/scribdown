/**
 * 手绘边框增强：
 * 1. rehypeFrameClass：为用户手写的内容折叠块 <details> 打上 scribdown-details + scribdown-frame，
 *    并为其 summary 打上折叠箭头 class；
 * 2. hydrateFrameBorders：在 DOM hydration 阶段，为每个带手绘边框的块级容器按内容稳定哈希
 *    生成确定性平铺相位偏移与轻微周期变化，避免相邻多个卡片边框出现复制粘贴般的同相位纹路。
 */

import {
  CODE_BLOCK_CLASS_NAME,
  DETAILS_CLASS_NAME,
  DISCLOSURE_SUMMARY_CLASS_NAME,
  FRAME_CLASS_NAME,
  FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR,
  FRAME_EDGE_TILE_VERTICAL_CSS_VAR,
  FRAME_OFFSET_BOTTOM_CSS_VAR,
  FRAME_OFFSET_LEFT_CSS_VAR,
  FRAME_OFFSET_RIGHT_CSS_VAR,
  FRAME_OFFSET_TOP_CSS_VAR,
  FRAME_SEED_DATA_ATTRIBUTE,
  IMAGE_FRAME_CLASS_NAME,
  MARKDOWN_SOURCE_DATA_ATTRIBUTE,
  MERMAID_FIGURE_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  TABLE_WRAPPER_CLASS_NAME,
  TOC_CLASS_NAME,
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

// 横竖边条基础厚度（px），必须与 rough-line-horizontal / vertical 的画布厚度一致。
const FRAME_EDGE_THICKNESS_PX = 6;

// 边条平铺相位偏移上限（px，对应 200px 基础周期）。
const FRAME_OFFSET_RANGE_PX = 200;

// 边条平铺长度的微调范围（px）：±14px 内微幅拉伸周期，避免相邻卡片波浪同频锁相。
const FRAME_TILE_LENGTH_MIN_PX = 186;
const FRAME_TILE_LENGTH_SPAN_PX = 29;

// 需要分配确定性手绘边框种子的容器选择器（统一引用 @scribdown/shared 类名常量）。
const FRAME_BORDER_TARGET_SELECTOR = [
  `.${FRAME_CLASS_NAME}`,
  "blockquote",
  `.${CODE_BLOCK_CLASS_NAME}`,
  `.${MERMAID_FIGURE_CLASS_NAME}`,
  `.${IMAGE_FRAME_CLASS_NAME}`,
  `.${VIDEO_FRAME_CLASS_NAME}`,
  `.${TABLE_WRAPPER_CLASS_NAME}`
].join(", ");

/**
 * 单个手绘边框计算出的确定性平铺参数。
 */
interface FrameBorderVariation {
  /** 确定性 32 位无符号种子。 */
  seed: number;
  /** 顶边横移相位（px）。 */
  offsetTopPx: number;
  /** 底边横移相位（px）。 */
  offsetBottomPx: number;
  /** 左边纵移相位（px）。 */
  offsetLeftPx: number;
  /** 右边纵移相位（px）。 */
  offsetRightPx: number;
  /** 横边平铺周期（px）。 */
  tileHorizontalPx: number;
  /** 竖边平铺周期（px）。 */
  tileVerticalPx: number;
}

/**
 * rehype 插件：为内容折叠块注入手绘边框 class，实现样式层的 opt-in。
 * 用户手写的原生 <details>（非目录用）打上 scribdown-details + scribdown-frame；
 * 目录根的 scribdown-frame 已在 mdast 阶段注入，目录根在此跳过（分支已改用 button，无 details）。
 * 该插件运行在 rehype-raw 之后、rehype-sanitize 之前，注入的 class 由 sanitize 白名单放行。
 * @returns hast 转换器。
 */
function rehypeFrameClass(): (tree: Root) => void {
  return (tree: Root) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "details") {
        return;
      }

      // 当前 details 已有的 class 列表（可能是数组、字符串或缺失）。
      const classNames = normalizeClassNames(node.properties.className);

      // 目录根使用自己的命名空间，不当作内容折叠块处理。
      if (!classNames.includes(TOC_CLASS_NAME)) {
        // 关键步骤：hast-util-classnames 追加 class 并去重，保留已有 class。
        classnames(node, DETAILS_CLASS_NAME, FRAME_CLASS_NAME);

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
 * 根据指纹字符串计算确定性的四边平铺相位与轻微周期偏差。
 * @param fingerprint 唯一描述卡片内容与同内容出现序号的指纹字符串。
 * @returns 包含确定性种子、四边偏移与横竖平铺周期的参数对象。
 */
function computeFrameBorderVariation(fingerprint: string): FrameBorderVariation {
  // 由内容指纹哈希得到的稳定 32 位种子。
  const seed = hashStringFnv1a(fingerprint);
  // 绑定当前种子的伪随机序列，依次采样 6 个独立维度。
  const nextRandom = createSeededRandom(seed);
  // 顶边平铺相位偏移（px）。
  const offsetTopPx = Math.floor(nextRandom() * FRAME_OFFSET_RANGE_PX);
  // 底边平铺相位偏移（px）。
  const offsetBottomPx = Math.floor(nextRandom() * FRAME_OFFSET_RANGE_PX);
  // 左边平铺相位偏移（px）。
  const offsetLeftPx = Math.floor(nextRandom() * FRAME_OFFSET_RANGE_PX);
  // 右边平铺相位偏移（px）。
  const offsetRightPx = Math.floor(nextRandom() * FRAME_OFFSET_RANGE_PX);
  // 横边平铺周期（px），轻微变化以打破多卡对齐共振。
  const tileHorizontalPx =
    FRAME_TILE_LENGTH_MIN_PX + Math.floor(nextRandom() * FRAME_TILE_LENGTH_SPAN_PX);
  // 竖边平铺周期（px），轻微变化以打破多卡对齐共振。
  const tileVerticalPx =
    FRAME_TILE_LENGTH_MIN_PX + Math.floor(nextRandom() * FRAME_TILE_LENGTH_SPAN_PX);

  return {
    seed,
    offsetTopPx,
    offsetBottomPx,
    offsetLeftPx,
    offsetRightPx,
    tileHorizontalPx,
    tileVerticalPx
  };
}

/**
 * 提取单个边框容器的稳定内容指纹（不依赖行号或瞬态交互 class，避免重排/加载完成时边框跳动）。
 * @param element 目标边框容器元素。
 * @returns 归一化后的基础指纹文本。
 */
function buildFrameBaseFingerprint(element: HTMLElement): string {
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
 * 为已渲染容器内的所有手绘边框元素注入稳定、确定性的平铺相位偏移与周期微调。
 * 同一内容重复渲染结果完全一致；即使内容完全相同的两张卡片，也会按出现序号错开相位。
 * @param rootElement 包含 Markdown 渲染结果的根节点（通常为 `.scribdown-markdown`）。
 */
function hydrateFrameBorders(rootElement: ParentNode): void {
  // 待注入种子的边框元素列表。
  const targetElements: HTMLElement[] = [];

  // 关键步骤：若根节点自身即为 Markdown 外框容器，也一并纳入种子分配。
  if (
    "classList" in rootElement &&
    "style" in rootElement &&
    (rootElement as HTMLElement).classList.contains(SCRIBDOWN_MARKDOWN_CLASS_NAME)
  ) {
    targetElements.push(rootElement as HTMLElement);
  }

  // 收集正文内所有带九宫格手绘边框的子容器（用 Array.from 兼容未启用 dom.iterable 的 TS 配置）。
  const descendants = Array.from(
    rootElement.querySelectorAll<HTMLElement>(FRAME_BORDER_TARGET_SELECTOR)
  );
  for (const element of descendants) {
    targetElements.push(element);
  }

  // 记录相同基础指纹的出现次数，保证两张内容完全一致的卡片依然错开相位。
  const seenFingerprintCounts = new Map<string, number>();

  for (const element of targetElements) {
    // 当前容器的基础内容指纹。
    const baseFingerprint = buildFrameBaseFingerprint(element);
    // 相同内容卡片的稳定序号（从 0 起算）。
    const occurrenceIndex = seenFingerprintCounts.get(baseFingerprint) ?? 0;
    seenFingerprintCounts.set(baseFingerprint, occurrenceIndex + 1);

    // 结合出现序号的最终指纹与确定性平铺参数。
    const variation = computeFrameBorderVariation(`${baseFingerprint}#${occurrenceIndex}`);

    // 关键步骤：写入可追踪的稳定种子属性与四边平铺变量，交由 frame.css / table.css 消费。
    element.setAttribute(FRAME_SEED_DATA_ATTRIBUTE, String(variation.seed));
    element.style.setProperty(FRAME_OFFSET_TOP_CSS_VAR, `${variation.offsetTopPx}px`);
    element.style.setProperty(FRAME_OFFSET_BOTTOM_CSS_VAR, `${variation.offsetBottomPx}px`);
    element.style.setProperty(FRAME_OFFSET_LEFT_CSS_VAR, `${variation.offsetLeftPx}px`);
    element.style.setProperty(FRAME_OFFSET_RIGHT_CSS_VAR, `${variation.offsetRightPx}px`);

    // 表格外框使用 12px 粗墨独立平铺周期，避免把 6px 细边周期覆写到表格壳层上。
    if (!element.classList.contains(TABLE_WRAPPER_CLASS_NAME)) {
      element.style.setProperty(
        FRAME_EDGE_TILE_HORIZONTAL_CSS_VAR,
        `${variation.tileHorizontalPx}px ${FRAME_EDGE_THICKNESS_PX}px`
      );
      element.style.setProperty(
        FRAME_EDGE_TILE_VERTICAL_CSS_VAR,
        `${FRAME_EDGE_THICKNESS_PX}px ${variation.tileVerticalPx}px`
      );
    }
  }
}

export { computeFrameBorderVariation, hydrateFrameBorders, rehypeFrameClass };
