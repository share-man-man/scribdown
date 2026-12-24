import { SOURCE_LINE_DATA_ATTRIBUTE } from "@scribdown/shared";

import { getOffsetTopInScroller, resolvePreviewScroller } from "./scroller";

/**
 * 预览中一个源码行锚点：记录块级元素的源码行号与滚动容器内容坐标系偏移。
 */
export interface SourceLineAnchor {
  /** 源码起始行号（1-based）。 */
  line: number;
  /** 元素相对滚动容器内容顶部的像素偏移。 */
  offsetTop: number;
  /** 锚点对应的块级元素，用于光标定位高亮。 */
  element: HTMLElement;
}

/**
 * 源码行锚点索引：缓存锚点采集结果，避免每个滚动帧重复测量 DOM。
 */
export interface SourceLineAnchorIndex {
  /** 获取当前锚点数组；缓存有效时直接返回，失效时重新采集。 */
  getAnchors(): SourceLineAnchor[];
  /** 标记缓存失效，下次获取时重新采集。 */
  invalidate(): void;
}

/**
 * 采集预览中带源码行号的锚点元素，按源码行号升序返回。
 * @param previewRootElement 预览根节点。
 * @returns 源码行锚点数组。
 */
function collectSourceLineAnchors(previewRootElement: HTMLElement): SourceLineAnchor[] {
  // 带源码行号属性的锚点元素集合。
  const anchorElements = previewRootElement.querySelectorAll<HTMLElement>(
    `[${SOURCE_LINE_DATA_ATTRIBUTE}]`
  );
  // 采集结果。
  const anchors: SourceLineAnchor[] = [];
  // 关键步骤：锚点偏移须以「当前滚动容器内容坐标系」度量，与滚动同步读写保持同一基准。
  const scroller = resolvePreviewScroller();

  anchorElements.forEach((anchorElement) => {
    // 锚点元素上的源码行号文本。
    const lineText = anchorElement.getAttribute(SOURCE_LINE_DATA_ATTRIBUTE);
    // 解析后的源码行号。
    const line = lineText ? Number.parseInt(lineText, 10) : Number.NaN;

    if (!Number.isFinite(line)) {
      return;
    }

    // 元素相对滚动容器内容顶部的像素偏移。
    const offsetTop = getOffsetTopInScroller(anchorElement, scroller);
    anchors.push({ line, offsetTop, element: anchorElement });
  });

  // 顶层块级元素的源码行号与像素偏移均单调递增，按行号排序保证有序。
  anchors.sort((firstAnchor, secondAnchor) => firstAnchor.line - secondAnchor.line);

  return anchors;
}

/**
 * 创建源码行锚点索引。
 * @param previewRootElement 预览根节点。
 * @returns 锚点索引实例。
 */
export function createSourceLineAnchorIndex(
  previewRootElement: HTMLElement
): SourceLineAnchorIndex {
  // 已缓存的锚点数组；undefined 表示缓存失效需重新采集。
  let cachedAnchors: SourceLineAnchor[] | undefined;

  return {
    getAnchors(): SourceLineAnchor[] {
      if (!cachedAnchors) {
        cachedAnchors = collectSourceLineAnchors(previewRootElement);
      }

      return cachedAnchors;
    },
    invalidate(): void {
      cachedAnchors = undefined;
    }
  };
}

/**
 * 在升序锚点数组中二分查找最后一个「键值 ≤ 目标值」的锚点索引。
 * @param anchors 按所选键值升序排列的源码行锚点。
 * @param target 目标值。
 * @param selectKey 从锚点取出参与比较的键值。
 * @returns 命中索引；目标值小于首个锚点键值时返回 -1。
 */
function findLastAnchorIndexAtMost(
  anchors: SourceLineAnchor[],
  target: number,
  selectKey: (anchor: SourceLineAnchor) => number
): number {
  // 二分查找区间下界。
  let lowIndex = 0;
  // 二分查找区间上界。
  let highIndex = anchors.length - 1;
  // 命中的最后一个「键值 ≤ 目标值」索引。
  let resultIndex = -1;

  while (lowIndex <= highIndex) {
    // 当前二分中点索引。
    const midIndex = (lowIndex + highIndex) >> 1;

    if (selectKey(anchors[midIndex]) <= target) {
      resultIndex = midIndex;
      lowIndex = midIndex + 1;
    } else {
      highIndex = midIndex - 1;
    }
  }

  return resultIndex;
}

/**
 * 计算当前预览视口顶部对应的源码行号。
 * @param anchors 全部源码行锚点（按行号升序）。
 * @returns 源码行号（1-based，可能为小数）。
 */
export function resolveTopSourceLine(anchors: SourceLineAnchor[]): number {
  if (anchors.length === 0) {
    return 1;
  }

  // 当前视口顶部在滚动容器内容坐标系中的像素偏移。
  const viewportTop = resolvePreviewScroller().scrollTop;
  // 视口顶部之上（含等于）的最后一个锚点索引（按像素偏移二分）。
  const previousAnchorIndex = findLastAnchorIndexAtMost(
    anchors,
    viewportTop,
    (anchor) => anchor.offsetTop
  );

  // 视口处于首个锚点之前时，取首个锚点行号。
  if (previousAnchorIndex < 0) {
    return anchors[0].line;
  }

  // 视口处于末个锚点之后时，取末个锚点行号。
  if (previousAnchorIndex >= anchors.length - 1) {
    return anchors[anchors.length - 1].line;
  }

  // 视口前方锚点。
  const previousAnchor = anchors[previousAnchorIndex];
  // 视口后方锚点。
  const nextAnchor = anchors[previousAnchorIndex + 1];
  // 两锚点间的像素跨度。
  const pixelSpan = nextAnchor.offsetTop - previousAnchor.offsetTop;
  // 视口顶部落在两锚点间的比例。
  const fraction = pixelSpan <= 0 ? 0 : (viewportTop - previousAnchor.offsetTop) / pixelSpan;

  return previousAnchor.line + fraction * (nextAnchor.line - previousAnchor.line);
}

/**
 * 按源码行号在锚点间插值计算其对应的滚动容器内容像素偏移。
 * @param anchors 全部源码行锚点（按行号升序，非空）。
 * @param sourceLine 目标源码行号（1-based，可能为小数）。
 * @returns 目标行对应的内容坐标系像素偏移。
 */
function resolveSourceLineOffsetTop(anchors: SourceLineAnchor[], sourceLine: number): number {
  // 目标行号之前（含等于）的最后一个锚点索引（按源码行号二分）。
  const previousAnchorIndex = findLastAnchorIndexAtMost(
    anchors,
    sourceLine,
    (anchor) => anchor.line
  );

  if (previousAnchorIndex < 0) {
    // 目标行在首个锚点之前，对齐首个锚点。
    return anchors[0].offsetTop;
  }

  if (previousAnchorIndex >= anchors.length - 1) {
    // 目标行在末个锚点之后，对齐末个锚点。
    return anchors[anchors.length - 1].offsetTop;
  }

  // 目标行前方锚点。
  const previousAnchor = anchors[previousAnchorIndex];
  // 目标行后方锚点。
  const nextAnchor = anchors[previousAnchorIndex + 1];
  // 两锚点间的行号跨度。
  const lineSpan = nextAnchor.line - previousAnchor.line;
  // 目标行落在两锚点间的比例。
  const fraction = lineSpan <= 0 ? 0 : (sourceLine - previousAnchor.line) / lineSpan;

  return previousAnchor.offsetTop + fraction * (nextAnchor.offsetTop - previousAnchor.offsetTop);
}

/**
 * 按目标源码行号滚动预览，使该行对齐视口顶部。
 * @param anchors 全部源码行锚点（按行号升序）。
 * @param sourceLine 目标源码行号（1-based，可能为小数）。
 * @returns 程序化滚动后的实际纵向位置；未执行滚动时返回 undefined。
 */
export function scrollPreviewToSourceLine(
  anchors: SourceLineAnchor[],
  sourceLine: number
): number | undefined {
  if (anchors.length === 0) {
    return undefined;
  }

  // 当前正文滚动容器。
  const scroller = resolvePreviewScroller();
  // 目标纵向位置：源码行锚点换算出的内容坐标系像素偏移。
  const targetY = resolveSourceLineOffsetTop(anchors, sourceLine);

  scroller.scrollTop = targetY;

  // 返回滚动后的实际位置（已被浏览器约束到有效区间），供回声跳过比对。
  return scroller.scrollTop;
}

/**
 * 查找光标所在源码行对应的预览块元素。
 * @param anchors 全部源码行锚点（按行号升序）。
 * @param sourceLine 光标所在源码行号（1-based）。
 * @returns 命中的块级元素；无锚点时返回 undefined。
 */
export function findAnchorElementForLine(
  anchors: SourceLineAnchor[],
  sourceLine: number
): HTMLElement | undefined {
  if (anchors.length === 0) {
    return undefined;
  }

  // 行号不大于光标行的最后一个锚点索引（按源码行号二分）。
  const anchorIndex = findLastAnchorIndexAtMost(anchors, sourceLine, (anchor) => anchor.line);

  // 光标位于首个锚点之前时回退到首个锚点。
  return anchors[Math.max(0, anchorIndex)].element;
}
