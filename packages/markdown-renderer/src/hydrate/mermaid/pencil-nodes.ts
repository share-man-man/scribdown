/**
 * Mermaid 节点与时序图铅笔手绘后处理：
 * 1. 按 SVG viewBox 宽度自适配缩放系数（避免 1534px 超宽时序图缩放到视口后描边、抖动与颗粒过细而退化为直线）；
 * 2. 向 SVG `<defs>` 注入比例自适应的 `feTurbulence` 石墨颗粒滤镜（仅作用于描边路径，绝不模糊文字）；
 * 3. 将流程图矩形节点、子图分组、时序图参与者 / 注释 / 激活框升级为圆角底色 + 双笔有机铅笔圆角边框；
 * 4. 将时序图原生直线（生命线、消息箭头、循环框）转换为有机起伏的铅笔手绘路径。
 */

import { createSeededRandom, hashStringFnv1a } from "../../shared/hash";

// SVG 命名空间常量，用于创建原生 SVG 节点。
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

// 基准阅读画布尺寸（px）：超宽时序图（如 1534px）或超高流程图（如 1358px）按此计算缩放补偿系数。
const MERMAID_REFERENCE_VIEWBOX_WIDTH = 640;
const MERMAID_REFERENCE_VIEWBOX_HEIGHT = 460;

// 缩放补偿上限，防止极端超长图把笔触放得过粗。
const MERMAID_MAX_DIAGRAM_SCALE = 2.4;

// 后处理生成的连线铅笔复描路径 class，避免重复处理。
const MERMAID_PENCIL_EDGE_RETRACE_CLASS_NAME = "scribdown-mermaid-pencil-edge-retrace";

// userSpaceOnUse 线滤镜在 viewBox 四周预留的溢出余量（px），避免起止点箭头或抖动被裁切。
const PENCIL_LINE_FILTER_PADDING_PX = 120;

// 普通节点基准圆角半径（px），与 Manuscript 卡片铅笔圆角视觉比例一致。
const MERMAID_NODE_CORNER_RADIUS_PX = 10;

// 子图分组基准圆角半径（px），略大于单节点以便套叠时层次自然。
const MERMAID_CLUSTER_CORNER_RADIUS_PX = 12;

// 识别矩形节点的最小几何尺寸阈值（px），防止误改小装饰块或箭头。
const MERMAID_MIN_RECT_WIDTH_PX = 16;
const MERMAID_MIN_RECT_HEIGHT_PX = 14;

// 单边直线段基准采样步长（px），与圆角弧步长相近，避免样条在直弧交界处产生折角。
const PENCIL_EDGE_SAMPLE_STEP_PX = 16;

// 时序图长直线（生命线 / 消息线）的基准采样步长（px）。
const PENCIL_LINE_SAMPLE_STEP_PX = 34;

// 每个 90° 圆角弧段的采样点数（含起止点）。
const PENCIL_ARC_SAMPLE_COUNT = 4;

// 主笔与复描的基准铅笔线宽（px）与复描透明度。
const PENCIL_PRIMARY_STROKE_WIDTH = 1.5;
const PENCIL_RETRACE_STROKE_WIDTH = 0.92;
const PENCIL_RETRACE_OPACITY = 0.56;

// 石墨颗粒滤镜基准参数（按 diagramScale 反比缩放频率，防止缩小时高频噪点混叠消失）。
const PENCIL_TOOTH_BASE_FREQUENCY = 1.1;
const PENCIL_TOOTH_OCTAVES = "2";
const PENCIL_TOOTH_GAIN = 2.6;
const PENCIL_TOOTH_BIAS = -0.48;

// 后处理生成的铅笔边框容器 class，避免重复处理。
const MERMAID_PENCIL_BORDER_CLASS_NAME = "scribdown-mermaid-pencil-border";

/** 二维点坐标。 */
type Point2D = [number, number];

/** 解析得到的矩形包围盒。 */
interface RectBounds {
  /** 左上角 X。 */
  x: number;
  /** 左上角 Y。 */
  y: number;
  /** 矩形宽度。 */
  width: number;
  /** 矩形高度。 */
  height: number;
}

/** 铅笔圆角边框绘制配置。 */
interface PencilRoundedRectSpec {
  /** 左上角 X。 */
  x: number;
  /** 左上角 Y。 */
  y: number;
  /** 宽度。 */
  width: number;
  /** 高度。 */
  height: number;
  /** 期望圆角半径（会自动按宽高夹紧）。 */
  radius: number;
  /** 描边颜色（默认取铅笔线色）。 */
  strokeColor: string;
  /** 确定性随机种子。 */
  seed: number;
  /** 石墨滤镜 id。 */
  filterId: string;
  /** 针对超宽图表的视觉缩放补偿系数（>= 1）。 */
  diagramScale: number;
}

/**
 * 数值精简到两位小数，避免冗长 SVG path 文本。
 * @param value 原始浮点值。
 * @returns 精简后的数值。
 */
function roundCoord(value: number): number {
  return Number(value.toFixed(2));
}

/**
 * 解析 SVG viewBox 为包围盒对象 [x, y, width, height]。
 * @param svgElement Mermaid 根 SVG 元素。
 * @returns 合法 viewBox 参数，或缺失/非法时返回 undefined。
 */
function parseSvgViewBox(svgElement: SVGSVGElement): RectBounds | undefined {
  // 读取并去除首尾空白的 viewBox 属性值。
  const viewBox = svgElement.getAttribute("viewBox")?.trim();
  if (!viewBox) {
    return undefined;
  }
  // viewBox 四个数值：minX, minY, width, height。
  const parts = viewBox.split(/[\s,]+/u).map(Number);
  if (
    parts.length < 4 ||
    !parts.slice(0, 4).every(Number.isFinite) ||
    parts[2] <= 0 ||
    parts[3] <= 0
  ) {
    return undefined;
  }
  return {
    x: parts[0],
    y: parts[1],
    width: parts[2],
    height: parts[3]
  };
}

/**
 * 按 SVG viewBox 宽高计算视觉缩放补偿系数（[1, MERMAID_MAX_DIAGRAM_SCALE]）。
 * 超宽时序图与超高流程图缩放到正文卡片视口时，均按较大缩放比补偿线宽、抖动、圆角与颗粒频率，
 * 保持屏幕上手绘铅笔质感一致。
 * @param svgElement Mermaid 根 SVG 元素。
 * @returns 缩放补偿系数。
 */
function computeMermaidDiagramScale(svgElement: SVGSVGElement): number {
  // 解析后的 viewBox 几何尺寸。
  const viewBox = parseSvgViewBox(svgElement);
  if (!viewBox) {
    return 1;
  }
  // 分别按宽度与高度计算相对正文图表视口的缩小倍率，取较大者进行补偿。
  const widthScale = viewBox.width / MERMAID_REFERENCE_VIEWBOX_WIDTH;
  const heightScale = viewBox.height / MERMAID_REFERENCE_VIEWBOX_HEIGHT;
  const rawScale = Math.max(widthScale, heightScale);
  return Math.min(MERMAID_MAX_DIAGRAM_SCALE, Math.max(1, rawScale));
}

/**
 * 使用切线夹紧的 Catmull-Rom 样条把有序点序列转为平滑的三次贝塞尔 SVG 路径，
 * 按相邻弦长限制控制柄长度，彻底避免直边与圆弧交界处产生回钩或折角。
 * @param points 采样点序列。
 * @returns SVG path `d` 字符串。
 */
function toSmoothPathData(points: Point2D[]): string {
  if (points.length < 2) {
    return "";
  }
  // 累积路径文本，从首个采样点起笔。
  let d = `M${roundCoord(points[0][0])} ${roundCoord(points[0][1])}`;
  // 点总数。
  const count = points.length;
  for (let index = 0; index < count - 1; index += 1) {
    // 区间四个控制参考点（起止端夹紧）。
    const p0 = points[Math.max(index - 1, 0)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(index + 2, count - 1)];
    // 当前弦长及控制柄最大允许长度（不超过弦长的 30%，防止短弧段过冲）。
    const segmentLength = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const maxHandleLength = segmentLength * 0.3;

    // 起点侧原始切向量与夹紧后的缩放系数。
    const t1x = (p2[0] - p0[0]) / 6;
    const t1y = (p2[1] - p0[1]) / 6;
    const t1Len = Math.hypot(t1x, t1y);
    const s1 = t1Len > maxHandleLength && t1Len > 0 ? maxHandleLength / t1Len : 1;

    // 终点侧原始切向量与夹紧后的缩放系数。
    const t2x = (p3[0] - p1[0]) / 6;
    const t2y = (p3[1] - p1[1]) / 6;
    const t2Len = Math.hypot(t2x, t2y);
    const s2 = t2Len > maxHandleLength && t2Len > 0 ? maxHandleLength / t2Len : 1;

    // 第一个贝塞尔控制点。
    const c1x = p1[0] + t1x * s1;
    const c1y = p1[1] + t1y * s1;
    // 第二个贝塞尔控制点。
    const c2x = p2[0] - t2x * s2;
    const c2y = p2[1] - t2y * s2;
    d += ` C${roundCoord(c1x)} ${roundCoord(c1y)} ${roundCoord(c2x)} ${roundCoord(c2y)} ${roundCoord(p2[0])} ${roundCoord(p2[1])}`;
  }
  return d;
}

/**
 * 生成绕圆角矩形一周的铅笔手绘路径（开放闭合略微搭接起笔点，模拟手绘收笔）。
 * @param x 左上角 X。
 * @param y 左上角 Y。
 * @param width 宽度。
 * @param height 高度。
 * @param radius 圆角半径。
 * @param seed 确定性随机种子。
 * @param insetOffset 相对主轮廓的法向内收偏移（px）。
 * @param wobbleAmplitude 铅笔法向微抖动幅度（px）。
 * @param edgeSampleStep 直线边采样步长（px）。
 * @returns SVG path `d` 字符串。
 */
function buildPencilRoundedRectPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  seed: number,
  insetOffset: number,
  wobbleAmplitude: number,
  edgeSampleStep: number = PENCIL_EDGE_SAMPLE_STEP_PX
): string {
  // 确定性伪随机源。
  const random = createSeededRandom(seed);
  // 施加内收偏移后的有效边界。
  const left = x + insetOffset;
  const top = y + insetOffset;
  const right = x + width - insetOffset;
  const bottom = y + height - insetOffset;
  // 有效宽高。
  const effectiveWidth = Math.max(4, right - left);
  const effectiveHeight = Math.max(4, bottom - top);
  // 夹紧圆角半径，防止窄小节点圆弧相交。
  const r = Math.min(radius, effectiveWidth * 0.28, effectiveHeight * 0.36);
  // 采样点列表（含对应外法线方向，便于施加自然法向抖动）。
  const samples: Array<{ x: number; y: number; nx: number; ny: number }> = [];

  /**
   * 沿一条直线边按步长添加采样点。
   * @param x1 起点 X。
   * @param y1 起点 Y。
   * @param x2 终点 X。
   * @param y2 终点 Y。
   * @param nx 外法线 X。
   * @param ny 外法线 Y。
   */
  const pushStraightEdge = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    nx: number,
    ny: number
  ): void => {
    // 边长度。
    const edgeLength = Math.hypot(x2 - x1, y2 - y1);
    // 采样分段数，至少分 2 段以保证短边也有自然手绘拱度。
    const segments = Math.max(2, Math.round(edgeLength / Math.max(8, edgeSampleStep)));
    // 整条边叠加一道轻微手腕拱度（±0.75 * wobbleAmplitude），告别生硬直边。
    const edgeBow = (random() * 2 - 1) * wobbleAmplitude * 0.75;
    for (let step = 0; step < segments; step += 1) {
      // 当前归一化插值比例。
      const ratio = step / segments;
      // 拱形包络：中段明显、端点归零。
      const bow = Math.sin(Math.PI * ratio) * edgeBow;
      samples.push({
        x: x1 + (x2 - x1) * ratio + nx * bow,
        y: y1 + (y2 - y1) * ratio + ny * bow,
        nx,
        ny
      });
    }
  };

  /**
   * 沿一段 90° 圆角弧均匀采样。
   * @param cx 圆心 X。
   * @param cy 圆心 Y。
   * @param startAngle 起始角（弧度）。
   * @param endAngle 结束角（弧度）。
   */
  const pushCornerArc = (cx: number, cy: number, startAngle: number, endAngle: number): void => {
    for (let step = 0; step < PENCIL_ARC_SAMPLE_COUNT; step += 1) {
      // 当前圆弧角度。
      const angle = startAngle + ((endAngle - startAngle) * step) / PENCIL_ARC_SAMPLE_COUNT;
      // 单位径向方向即外法线。
      const nx = Math.cos(angle);
      const ny = Math.sin(angle);
      samples.push({
        x: cx + r * nx,
        y: cy + r * ny,
        nx,
        ny
      });
    }
  };

  // 关键步骤：顺时针拼接四条直边与四个圆角弧。
  pushStraightEdge(left + r, top, right - r, top, 0, -1);
  pushCornerArc(right - r, top + r, -Math.PI / 2, 0);
  pushStraightEdge(right, top + r, right, bottom - r, 1, 0);
  pushCornerArc(right - r, bottom - r, 0, Math.PI / 2);
  pushStraightEdge(right - r, bottom, left + r, bottom, 0, 1);
  pushCornerArc(left + r, bottom - r, Math.PI / 2, Math.PI);
  pushStraightEdge(left, bottom - r, left, top + r, -1, 0);
  pushCornerArc(left + r, top + r, Math.PI, Math.PI * 1.5);

  // 为每个采样点加入独立但温和的铅笔法向抖动。
  const jitteredPoints: Point2D[] = samples.map((sample) => {
    // [-1, 1] 区间内的法向扰动量。
    const offset = (random() * 2 - 1) * wobbleAmplitude;
    return [sample.x + sample.nx * offset, sample.y + sample.ny * offset];
  });

  // 关键步骤：闭合回起笔点并轻微搭接一个点，形成真实铅笔收笔自然衔接。
  if (jitteredPoints.length >= 2) {
    jitteredPoints.push([
      jitteredPoints[0][0] + (random() - 0.5) * wobbleAmplitude,
      jitteredPoints[0][1] + (random() - 0.5) * wobbleAmplitude
    ]);
    jitteredPoints.push([
      jitteredPoints[1][0] + (random() - 0.5) * wobbleAmplitude * 0.75,
      jitteredPoints[1][1] + (random() - 0.5) * wobbleAmplitude * 0.75
    ]);
  }

  return toSmoothPathData(jitteredPoints);
}

/**
 * 把两点间的直线段生成为带轻微手绘起伏的平滑铅笔路径（起止点精确钉住，确保箭头对齐）。
 * @param x1 起点 X。
 * @param y1 起点 Y。
 * @param x2 终点 X。
 * @param y2 终点 Y。
 * @param seed 确定性随机种子。
 * @param wobbleAmplitude 中段法向起伏幅度（px）。
 * @param sampleStep 采样步长（px）。
 * @returns SVG path `d` 字符串。
 */
function buildPencilSegmentPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  wobbleAmplitude: number,
  sampleStep: number
): string {
  // 线段总长。
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 1) {
    return `M${roundCoord(x1)} ${roundCoord(y1)} L${roundCoord(x2)} ${roundCoord(y2)}`;
  }
  // 单位法向量。
  const nx = -(y2 - y1) / length;
  const ny = (x2 - x1) / length;
  // 确定性伪随机源。
  const random = createSeededRandom(seed);
  // 采样段数：保证短消息线也至少有 2 个中段起伏点。
  const segments = Math.max(3, Math.round(length / Math.max(16, sampleStep)));
  // 整段轻微单向手腕弧度。
  const bow = (random() * 2 - 1) * wobbleAmplitude * 0.7;
  // 采样点序列（起止点不偏移，确保连接处与箭头不偏位）。
  const points: Point2D[] = [];
  for (let step = 0; step <= segments; step += 1) {
    // 归一化进度 [0, 1]。
    const ratio = step / segments;
    // 端点衰减包络。
    const envelope = Math.sin(Math.PI * ratio);
    // 局部随机抖动 + 整段微拱。
    const offset =
      step === 0 || step === segments ? 0 : (bow + (random() * 2 - 1) * wobbleAmplitude) * envelope;
    points.push([x1 + (x2 - x1) * ratio + nx * offset, y1 + (y2 - y1) * ratio + ny * offset]);
  }
  return toSmoothPathData(points);
}

/**
 * 解析 Mermaid Rough.js 描边路径并判断它是否为尖角矩形（例如 flowchart `[节点]` 或 subgraph）。
 * 菱形、圆形、胶囊形与六边形的顶点不会同时落满包围盒四角，因而会被安全排除。
 * @param pathData 描边 `<path>` 的 `d` 属性文本。
 * @returns 若为尖角矩形则返回其几何包围盒，否则返回 undefined。
 */
function detectSharpRoughRectangleBounds(pathData: string): RectBounds | undefined {
  // 匹配所有 M / L / C 坐标命令中的数值对；Rough.js rectangle 由多组 M x y C ... 构成。
  const moveMatches = Array.from(pathData.matchAll(/M\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/gu));
  if (moveMatches.length < 4) {
    return undefined;
  }

  // 所有提取出的路径关键点（含 M 起点与 C 段终点），用于稳健计算包围盒与四角贴合度。
  const anchorPoints: Point2D[] = [];
  for (const match of moveMatches) {
    anchorPoints.push([Number(match[1]), Number(match[2])]);
  }
  // 补充三次贝塞尔终点坐标，确保每条边两端都参与四角判定。
  const curveMatches = Array.from(
    pathData.matchAll(
      /C\s*-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)/gu
    )
  );
  for (const match of curveMatches) {
    anchorPoints.push([Number(match[1]), Number(match[2])]);
  }

  // 包围盒极值初始化。
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const [px, py] of anchorPoints) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  // 矩形宽高。
  const width = maxX - minX;
  const height = maxY - minY;
  if (width < MERMAID_MIN_RECT_WIDTH_PX || height < MERMAID_MIN_RECT_HEIGHT_PX) {
    return undefined;
  }

  // Rough.js 抖动容差：矩形四角附近必有锚点，而菱形/圆形/六边形四角均为空白。
  const cornerTolerance = Math.min(4.8, width * 0.12, height * 0.18);
  // 期望贴合的四个角点坐标。
  const expectedCorners: Point2D[] = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY]
  ];

  // 仅当四个角全部有锚点贴合时，才认定为尖角矩形。
  const allCornersMatched = expectedCorners.every(([cx, cy]) =>
    anchorPoints.some(([px, py]) => Math.hypot(px - cx, py - cy) <= cornerTolerance)
  );

  if (!allCornersMatched) {
    return undefined;
  }

  // 略微内收 0.5px 抵消 Rough.js 抖动外扩，保持与原节点完全一致的视觉占宽。
  return {
    x: minX + 0.5,
    y: minY + 0.5,
    width: Math.max(4, width - 1),
    height: Math.max(4, height - 1)
  };
}

/**
 * 创建单个石墨颗粒 `<filter>` 节点（供 2D 节点边框与 1D 时序连线复用同一套颗粒算法）。
 * @param ownerDocument 所属文档对象。
 * @param filterId 滤镜 id。
 * @param diagramScale 图表视觉缩放补偿系数。
 * @param userSpaceBounds 若提供则采用 `userSpaceOnUse` 覆盖整个视口（防水平/竖直连线箭头被 bbox 裁切）。
 * @returns 构建完成的 SVGFilterElement。
 */
function createPencilToothFilterElement(
  ownerDocument: Document,
  filterId: string,
  diagramScale: number,
  userSpaceBounds?: RectBounds
): SVGFilterElement {
  // 滤镜节点：沿用 generate-brush-assets.mjs 的石墨颗粒算法，只作用于边框与连线 path。
  const filterElement = ownerDocument.createElementNS(SVG_NAMESPACE, "filter");
  filterElement.setAttribute("id", filterId);
  if (userSpaceBounds) {
    // 关键步骤：1D 近水平/近竖直时序连线 bbox 极薄，必须使用 userSpaceOnUse 防止 marker-end 箭头被裁切。
    filterElement.setAttribute("filterUnits", "userSpaceOnUse");
    filterElement.setAttribute(
      "x",
      String(roundCoord(userSpaceBounds.x - PENCIL_LINE_FILTER_PADDING_PX))
    );
    filterElement.setAttribute(
      "y",
      String(roundCoord(userSpaceBounds.y - PENCIL_LINE_FILTER_PADDING_PX))
    );
    filterElement.setAttribute(
      "width",
      String(roundCoord(userSpaceBounds.width + PENCIL_LINE_FILTER_PADDING_PX * 2))
    );
    filterElement.setAttribute(
      "height",
      String(roundCoord(userSpaceBounds.height + PENCIL_LINE_FILTER_PADDING_PX * 2))
    );
  } else {
    filterElement.setAttribute("x", "-18%");
    filterElement.setAttribute("y", "-18%");
    filterElement.setAttribute("width", "136%");
    filterElement.setAttribute("height", "136%");
    filterElement.setAttribute("filterUnits", "objectBoundingBox");
  }
  filterElement.setAttribute("color-interpolation-filters", "sRGB");

  // 关键步骤：按 diagramScale 反比降低 SVG 用户空间频率，防止宽图缩小时噪点超过奈奎斯特频率而糊平。
  const scaledFrequency = (PENCIL_TOOTH_BASE_FREQUENCY / diagramScale).toFixed(3);
  const turbulenceElement = ownerDocument.createElementNS(SVG_NAMESPACE, "feTurbulence");
  turbulenceElement.setAttribute("type", "fractalNoise");
  turbulenceElement.setAttribute("baseFrequency", scaledFrequency);
  turbulenceElement.setAttribute("numOctaves", PENCIL_TOOTH_OCTAVES);
  turbulenceElement.setAttribute("seed", "3");
  turbulenceElement.setAttribute("result", "noise");

  // 把噪声映射为铅笔颗粒 alpha 蒙版。
  const colorMatrixElement = ownerDocument.createElementNS(SVG_NAMESPACE, "feColorMatrix");
  colorMatrixElement.setAttribute("in", "noise");
  colorMatrixElement.setAttribute("type", "matrix");
  colorMatrixElement.setAttribute(
    "values",
    `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${PENCIL_TOOTH_GAIN} 0 0 0 ${PENCIL_TOOTH_BIAS}`
  );
  colorMatrixElement.setAttribute("result", "tooth");

  // 用颗粒蒙版裁切源描边，保留原始描边颜色并叠加石墨颗粒感。
  const compositeElement = ownerDocument.createElementNS(SVG_NAMESPACE, "feComposite");
  compositeElement.setAttribute("in", "SourceGraphic");
  compositeElement.setAttribute("in2", "tooth");
  compositeElement.setAttribute("operator", "in");

  filterElement.append(turbulenceElement, colorMatrixElement, compositeElement);
  return filterElement;
}

/**
 * 向 SVG `<defs>` 注入按图表比例自适应的铅笔石墨颗粒滤镜，返回 2D 节点滤镜与 1D 连线滤镜 id：
 * - `shapeFilterId` 采用 `objectBoundingBox`，安全兼容带局部 `transform` 的流程图节点；
 * - `lineFilterId` 在存在 `viewBox` 时采用 `userSpaceOnUse` 覆盖全图，彻底避免时序图水平消息箭头被滤镜边界裁切。
 * @param svgElement Mermaid 根 SVG 元素。
 * @param renderId 本次渲染的唯一 id（用于防多图 id 冲突）。
 * @param diagramScale 图表视觉缩放补偿系数。
 * @returns 2D 节点与 1D 连线使用的滤镜 id 对。
 */
function ensurePencilToothFilters(
  svgElement: SVGSVGElement,
  renderId: string,
  diagramScale: number
): {
  /** 2D 节点与边框使用的石墨滤镜 id。 */
  shapeFilterId: string;
  /** 1D 时序连线使用的防箭头裁切石墨滤镜 id。 */
  lineFilterId: string;
} {
  // 2D 节点滤镜 id 与 1D 连线滤镜 id。
  const shapeFilterId = `${renderId}-pencil-tooth`;
  const viewBoxBounds = parseSvgViewBox(svgElement);
  const lineFilterId = viewBoxBounds ? `${renderId}-pencil-line-tooth` : shapeFilterId;

  // 在 JSDOM 与浏览器中安全转义选择器 id。
  const escapeId = (id: string): string =>
    typeof CSS !== "undefined" && typeof CSS.escape === "function" ? CSS.escape(id) : id;

  // 所属文档对象。
  const ownerDocument = svgElement.ownerDocument;
  // 查找或创建 `<defs>` 容器。
  let defsElement = svgElement.querySelector("defs");
  if (!defsElement) {
    defsElement = ownerDocument.createElementNS(SVG_NAMESPACE, "defs");
    svgElement.prepend(defsElement);
  }

  // 注入 2D 节点滤镜（objectBoundingBox）。
  if (!svgElement.querySelector(`#${escapeId(shapeFilterId)}`)) {
    defsElement.append(createPencilToothFilterElement(ownerDocument, shapeFilterId, diagramScale));
  }

  // 若存在合法 viewBox，则注入覆盖整图的 1D 连线滤镜（userSpaceOnUse），保护 marker-end 箭头完整显示。
  if (viewBoxBounds && !svgElement.querySelector(`#${escapeId(lineFilterId)}`)) {
    defsElement.append(
      createPencilToothFilterElement(ownerDocument, lineFilterId, diagramScale, viewBoxBounds)
    );
  }

  return { shapeFilterId, lineFilterId };
}

/**
 * 创建双笔有机铅笔圆角边框 `<g>` 元素（主笔 + 轻复描），参数随图表缩放比例自适应。
 * @param ownerDocument 所属文档对象。
 * @param spec 矩形几何、颜色、种子、滤镜与缩放配置。
 * @returns 包含主笔与复描路径的 SVG `<g>` 元素。
 */
function createPencilRoundedBorderGroup(
  ownerDocument: Document,
  spec: PencilRoundedRectSpec
): SVGGElement {
  // 承载双笔铅笔边框的分组节点。
  const groupElement = ownerDocument.createElementNS(SVG_NAMESPACE, "g");
  groupElement.setAttribute("class", MERMAID_PENCIL_BORDER_CLASS_NAME);
  groupElement.setAttribute("pointer-events", "none");

  // 按图表比例缩放线宽、抖动与采样步长，保证超宽时序图在缩放到正文宽后仍具清晰铅笔手绘感。
  const strokeScale = 1 + (spec.diagramScale - 1) * 0.72;
  const primaryWidth = roundCoord(PENCIL_PRIMARY_STROKE_WIDTH * strokeScale);
  const retraceWidth = roundCoord(PENCIL_RETRACE_STROKE_WIDTH * strokeScale);
  const primaryWobble = 0.85 * spec.diagramScale;
  const retraceWobble = 1.15 * spec.diagramScale;
  const retraceInset = 0.65 * spec.diagramScale;
  const edgeStep = PENCIL_EDGE_SAMPLE_STEP_PX * spec.diagramScale;

  // 主铅笔圆角描边。
  const primaryPath = ownerDocument.createElementNS(SVG_NAMESPACE, "path");
  primaryPath.setAttribute(
    "d",
    buildPencilRoundedRectPath(
      spec.x,
      spec.y,
      spec.width,
      spec.height,
      spec.radius,
      spec.seed,
      0,
      primaryWobble,
      edgeStep
    )
  );
  primaryPath.setAttribute("fill", "none");
  primaryPath.setAttribute("stroke", spec.strokeColor);
  primaryPath.setAttribute("stroke-width", String(primaryWidth));
  primaryPath.setAttribute("stroke-linecap", "round");
  primaryPath.setAttribute("stroke-linejoin", "round");
  primaryPath.setAttribute("filter", `url(#${spec.filterId})`);

  // 轻复描铅笔线：略微内收且换种子，再现起稿回笔与粗细不均感。
  const retracePath = ownerDocument.createElementNS(SVG_NAMESPACE, "path");
  retracePath.setAttribute(
    "d",
    buildPencilRoundedRectPath(
      spec.x,
      spec.y,
      spec.width,
      spec.height,
      Math.max(4, spec.radius - 0.8 * spec.diagramScale),
      spec.seed + 97,
      retraceInset,
      retraceWobble,
      edgeStep
    )
  );
  retracePath.setAttribute("fill", "none");
  retracePath.setAttribute("stroke", spec.strokeColor);
  retracePath.setAttribute("stroke-width", String(retraceWidth));
  retracePath.setAttribute("opacity", String(PENCIL_RETRACE_OPACITY));
  retracePath.setAttribute("stroke-linecap", "round");
  retracePath.setAttribute("stroke-linejoin", "round");
  retracePath.setAttribute("filter", `url(#${spec.filterId})`);

  groupElement.append(primaryPath, retracePath);
  return groupElement;
}

/**
 * 读取 Mermaid 填充路径的颜色：手绘 hachure 模式把底色写在 stroke，纯色模式写在 fill。
 * @param fillPath 填充路径元素。
 * @param fallbackColor 缺失时的兜底底色。
 * @returns 有效的颜色字符串。
 */
function resolveRoughFillColor(fillPath: SVGElement | undefined, fallbackColor: string): string {
  if (!fillPath) {
    return fallbackColor;
  }
  // 优先读取显式 fill（非 none）。
  const fillAttr = fillPath.getAttribute("fill")?.trim();
  if (fillAttr && fillAttr !== "none" && fillAttr !== "transparent") {
    return fillAttr;
  }
  // Mermaid handDrawn 默认使用 hachure 填充，此时底色在 stroke 上。
  const strokeAttr = fillPath.getAttribute("stroke")?.trim();
  if (strokeAttr && strokeAttr !== "none" && strokeAttr !== "transparent") {
    return strokeAttr;
  }
  return fallbackColor;
}

/**
 * 读取元素上有效的描边颜色，缺省回退到主题铅笔色。
 * @param element 目标 SVG 元素。
 * @param fallbackColor 主题铅笔色兜底值。
 * @returns 描边颜色字符串。
 */
function resolveRoughStrokeColor(element: SVGElement | undefined, fallbackColor: string): string {
  if (!element) {
    return fallbackColor;
  }
  // 显式 stroke 属性值。
  const strokeAttr = element.getAttribute("stroke")?.trim();
  if (strokeAttr && strokeAttr !== "none" && strokeAttr !== "transparent") {
    return strokeAttr;
  }
  return fallbackColor;
}

/**
 * 转换单个 Rough.js 节点/分组容器：若为尖角矩形则替换为圆角底色 + 铅笔圆角边框；
 * 若为菱形、圆形等其他形状，则保留原几何并叠加铅笔石墨滤镜。
 * @param containerElement Mermaid 节点形状容器 `<g>`。
 * @param cornerRadius 期望圆角半径（px）。
 * @param seed 确定性随机种子。
 * @param filterId 石墨颗粒滤镜 id。
 * @param diagramScale 图表视觉缩放补偿系数。
 * @param defaultFillColor 兜底节点底色。
 * @param defaultStrokeColor 兜底铅笔描边色。
 */
function upgradeRoughContainerElement(
  containerElement: SVGGElement,
  cornerRadius: number,
  seed: number,
  filterId: string,
  diagramScale: number,
  defaultFillColor: string,
  defaultStrokeColor: string
): void {
  if (containerElement.querySelector(`.${MERMAID_PENCIL_BORDER_CLASS_NAME}`)) {
    return;
  }

  // 直接子级 path 列表（Mermaid Rough.js 通常为 [fillPath, strokePath] 或单 strokePath）。
  const directPaths = Array.from(containerElement.children).filter(
    (child): child is SVGPathElement => child.tagName.toLowerCase() === "path"
  );
  if (directPaths.length === 0) {
    return;
  }

  // 最后一个 path 为描边层，前面的 path（若存在）为填充层。
  const strokePath = directPaths[directPaths.length - 1];
  const fillPath = directPaths.length > 1 ? directPaths[0] : undefined;
  // 描边路径数据。
  const strokePathData = strokePath.getAttribute("d") ?? "";
  // 尝试判定是否为尖角矩形。
  const rectBounds = detectSharpRoughRectangleBounds(strokePathData);

  if (!rectBounds) {
    // 非矩形节点（菱形/圆形/胶囊/六边形等）：保留原有几何，仅叠加铅笔颗粒滤镜统一笔触。
    strokePath.setAttribute("filter", `url(#${filterId})`);
    strokePath.setAttribute("stroke-linecap", "round");
    strokePath.setAttribute("stroke-linejoin", "round");
    return;
  }

  // 所属文档对象。
  const ownerDocument = containerElement.ownerDocument;
  // 保留节点原有语义底色与自定义描边色。
  const fillColor = resolveRoughFillColor(fillPath, defaultFillColor);
  const strokeColor = resolveRoughStrokeColor(strokePath, defaultStrokeColor);
  // 按图表比例微调圆角并按节点宽高夹紧，供底色矩形与铅笔边框共用。
  const scaledRadius = cornerRadius * (1 + (diagramScale - 1) * 0.45);
  const clampedRadius = Math.min(scaledRadius, rectBounds.width * 0.28, rectBounds.height * 0.36);

  // 关键步骤：用干净的圆角 `<rect>` 承接底色（禁用内建描边），避免 hachure 探出圆角之外。
  const bgRect = ownerDocument.createElementNS(SVG_NAMESPACE, "rect");
  bgRect.setAttribute("x", String(roundCoord(rectBounds.x)));
  bgRect.setAttribute("y", String(roundCoord(rectBounds.y)));
  bgRect.setAttribute("width", String(roundCoord(rectBounds.width)));
  bgRect.setAttribute("height", String(roundCoord(rectBounds.height)));
  bgRect.setAttribute("rx", String(roundCoord(clampedRadius)));
  bgRect.setAttribute("ry", String(roundCoord(clampedRadius)));
  bgRect.setAttribute("fill", fillColor);
  bgRect.setAttribute("stroke", "none");
  // 行内 style 覆盖 Mermaid 内嵌 `<style>` 中可能存在的 `.node rect { stroke: ... }` 规则。
  bgRect.style.fill = fillColor;
  bgRect.style.stroke = "none";

  // 双笔有机铅笔圆角边框。
  const pencilBorderGroup = createPencilRoundedBorderGroup(ownerDocument, {
    ...rectBounds,
    radius: clampedRadius,
    strokeColor,
    seed,
    filterId,
    diagramScale
  });

  containerElement.replaceChildren(bgRect, pencilBorderGroup);
}

/**
 * 转换原生 `<rect>` 节点（如时序图的参与者 actor、注释 note 与激活条），为其替换比例自适应的铅笔圆角边框。
 * @param rectElement 原生 SVG `<rect>` 元素。
 * @param seed 确定性随机种子。
 * @param filterId 石墨颗粒滤镜 id。
 * @param diagramScale 图表视觉缩放补偿系数。
 * @param fallbackStrokeColor 兜底铅笔描边色。
 */
function upgradeNativeRectNode(
  rectElement: SVGRectElement,
  seed: number,
  filterId: string,
  diagramScale: number,
  fallbackStrokeColor: string
): void {
  // 父容器节点。
  const parentElement = rectElement.parentElement;
  if (!parentElement) {
    return;
  }
  if (rectElement.nextElementSibling?.classList.contains(MERMAID_PENCIL_BORDER_CLASS_NAME)) {
    return;
  }

  // 读取矩形几何属性。
  const x = Number(rectElement.getAttribute("x") ?? "0");
  const y = Number(rectElement.getAttribute("y") ?? "0");
  const width = Number(rectElement.getAttribute("width") ?? "0");
  const height = Number(rectElement.getAttribute("height") ?? "0");
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    width < MERMAID_MIN_RECT_WIDTH_PX ||
    height < MERMAID_MIN_RECT_HEIGHT_PX
  ) {
    return;
  }

  // 按图表比例放大圆角，保证 1534px 宽时序图缩放后仍保有清晰的铅笔圆角轮廓。
  const scaledRadius = MERMAID_NODE_CORNER_RADIUS_PX * (1 + (diagramScale - 1) * 0.55);
  const clampedRadius = Math.min(scaledRadius, width * 0.26, height * 0.34);
  // 注释框保留 warning 边框色，参与者与激活条统一采用主题铅笔线色。
  const isNoteRect = rectElement.classList.contains("note");
  const strokeColor = isNoteRect
    ? resolveRoughStrokeColor(rectElement, fallbackStrokeColor)
    : fallbackStrokeColor;

  // 原 `<rect>` 保留做圆角背景底色，去掉机械直角描边。
  rectElement.setAttribute("rx", String(roundCoord(clampedRadius)));
  rectElement.setAttribute("ry", String(roundCoord(clampedRadius)));
  rectElement.style.stroke = "none";

  // 紧跟底色矩形插入铅笔圆角描边，确保位于文字层之下。
  const pencilBorderGroup = createPencilRoundedBorderGroup(rectElement.ownerDocument, {
    x,
    y,
    width,
    height,
    radius: clampedRadius,
    strokeColor,
    seed,
    filterId,
    diagramScale
  });
  rectElement.after(pencilBorderGroup);
}

/**
 * 把时序图中的原生 `<line>`（生命线、消息箭头、循环框线）替换为带轻微有机起伏的铅笔 `<path>`，
 * 保留箭头 marker、虚线样式与语义 class。
 * @param lineElement 原生 SVG `<line>` 元素。
 * @param seed 确定性随机种子。
 * @param filterId 石墨颗粒滤镜 id。
 * @param diagramScale 图表视觉缩放补偿系数。
 * @param fallbackStrokeColor 兜底铅笔描边色。
 */
function upgradeSequenceLineElement(
  lineElement: SVGLineElement,
  seed: number,
  filterId: string,
  diagramScale: number,
  fallbackStrokeColor: string
): void {
  // 读取起止点坐标。
  const x1 = Number(lineElement.getAttribute("x1") ?? "0");
  const y1 = Number(lineElement.getAttribute("y1") ?? "0");
  const x2 = Number(lineElement.getAttribute("x2") ?? "0");
  const y2 = Number(lineElement.getAttribute("y2") ?? "0");
  if (![x1, y1, x2, y2].every(Number.isFinite)) {
    return;
  }

  // 是否为参与者纵向生命线。
  const isActorLine = lineElement.classList.contains("actor-line");
  // 所属文档对象。
  const ownerDocument = lineElement.ownerDocument;
  // 替换后的手绘铅笔路径节点。
  const pathElement = ownerDocument.createElementNS(SVG_NAMESPACE, "path");

  // 关键步骤：保留原有 class、id、marker、虚线等全部语义属性。
  for (const attrName of [
    "id",
    "class",
    "name",
    "marker-end",
    "marker-start",
    "stroke-dasharray",
    "data-et",
    "data-id",
    "data-from",
    "data-to"
  ]) {
    const attrValue = lineElement.getAttribute(attrName);
    if (attrValue !== null) {
      pathElement.setAttribute(attrName, attrValue);
    }
  }

  // 生成有机铅笔起伏路径（起止点精确固定以对齐参与者盒与箭头）。
  const wobble = (isActorLine ? 1.05 : 0.95) * diagramScale;
  const sampleStep = PENCIL_LINE_SAMPLE_STEP_PX * diagramScale;
  pathElement.setAttribute("d", buildPencilSegmentPath(x1, y1, x2, y2, seed, wobble, sampleStep));
  pathElement.setAttribute("fill", "none");
  pathElement.setAttribute("stroke-linecap", "round");
  pathElement.setAttribute("filter", `url(#${filterId})`);

  // 生命线统一采用柔和铅笔虚线质感并补偿线宽；消息线保留 Mermaid 主题配色并轻度补偿线宽。
  if (isActorLine) {
    pathElement.setAttribute("stroke", fallbackStrokeColor);
    pathElement.setAttribute("stroke-width", String(roundCoord(1.15 * diagramScale)));
    pathElement.setAttribute("opacity", "0.75");
    pathElement.style.stroke = fallbackStrokeColor;
    pathElement.style.strokeWidth = `${roundCoord(1.15 * diagramScale)}px`;
  } else {
    // 读取原始消息线宽，按缩放系数温和增强保证缩小时仍清晰。
    const baseWidth = Number.parseFloat(lineElement.getAttribute("stroke-width") ?? "2") || 2;
    const strokeWidth = roundCoord(baseWidth * (1 + (diagramScale - 1) * 0.4));
    pathElement.setAttribute("stroke-width", String(strokeWidth));
    pathElement.style.fill = "none";
    pathElement.style.strokeWidth = `${strokeWidth}px`;
  }

  lineElement.replaceWith(pathElement);
}

/**
 * 为流程图 / 状态图 / 类图 / ER 图等通用连线路径注入铅笔石墨颗粒滤镜、自适应笔宽与轻复描，
 * 保留原有箭头 marker 与虚线模式，使所有 Mermaid 连线与节点统一呈现铅笔手绘笔触。
 * @param edgePathElement 连线 `<path>` 元素。
 * @param seed 确定性随机种子。
 * @param lineFilterId 覆盖全视口的 `userSpaceOnUse` 石墨滤镜 id（避免水平/竖直箭头被裁切）。
 * @param diagramScale 图表视觉缩放补偿系数。
 */
function upgradeDiagramEdgePath(
  edgePathElement: SVGPathElement,
  seed: number,
  lineFilterId: string,
  diagramScale: number
): void {
  if (
    edgePathElement.classList.contains(MERMAID_PENCIL_EDGE_RETRACE_CLASS_NAME) ||
    edgePathElement.dataset.scribdownPencilEdge === "true"
  ) {
    return;
  }
  // 跳过无几何路径的占位节点。
  const pathData = edgePathElement.getAttribute("d")?.trim();
  if (!pathData) {
    return;
  }

  edgePathElement.dataset.scribdownPencilEdge = "true";
  // 按图表比例温和放大主笔线宽，避免超高/超宽图缩小时连线细成矢量发丝。
  const baseWidth = Number.parseFloat(edgePathElement.getAttribute("stroke-width") ?? "1.6") || 1.6;
  const scaledWidth = roundCoord(Math.max(1.5, baseWidth) * (1 + (diagramScale - 1) * 0.45));
  edgePathElement.setAttribute("stroke-linecap", "round");
  edgePathElement.setAttribute("stroke-linejoin", "round");
  edgePathElement.setAttribute("filter", `url(#${lineFilterId})`);
  edgePathElement.style.strokeWidth = `${scaledWidth}px`;

  // 判断是否为虚线或点线（虚线不叠复描，避免把间隔糊成实线）。
  const isDashed =
    edgePathElement.classList.contains("edge-pattern-dotted") ||
    edgePathElement.classList.contains("edge-pattern-dashed") ||
    Boolean(edgePathElement.getAttribute("stroke-dasharray"));

  if (isDashed || !edgePathElement.parentElement) {
    return;
  }

  // 确定性伪随机源，为每条实线连线生成微幅错位偏移。
  const random = createSeededRandom(seed);
  // 复描偏移量（随图表缩放比例同步微调）。
  const offsetX = roundCoord((random() * 2 - 1) * 0.65 * diagramScale);
  const offsetY = roundCoord((random() * 2 - 1) * 0.65 * diagramScale);
  // 复描铅笔路径：去掉 marker 避免双箭头，仅在主线旁叠一道轻盈石墨起稿笔触。
  const retracePath = edgePathElement.ownerDocument.createElementNS(SVG_NAMESPACE, "path");
  retracePath.setAttribute("d", pathData);
  retracePath.setAttribute(
    "class",
    `${edgePathElement.getAttribute("class") ?? ""} ${MERMAID_PENCIL_EDGE_RETRACE_CLASS_NAME}`.trim()
  );
  retracePath.setAttribute("fill", "none");
  retracePath.setAttribute("pointer-events", "none");
  retracePath.setAttribute("stroke-linecap", "round");
  retracePath.setAttribute("stroke-linejoin", "round");
  retracePath.setAttribute("opacity", "0.38");
  retracePath.setAttribute("transform", `translate(${offsetX}, ${offsetY})`);
  retracePath.setAttribute("filter", `url(#${lineFilterId})`);
  retracePath.style.strokeWidth = `${roundCoord(scaledWidth * 0.62)}px`;
  edgePathElement.before(retracePath);
}

/**
 * 为 Mermaid 渲染产出的 SVG 节点与连线（含流程图与时序图）统一注入铅笔圆角边框与石墨颗粒质感。
 * 保持文字（`<foreignObject>` / `<text>`）完全不被滤镜处理，确保清晰可读。
 * @param svgElement Mermaid 根 SVG 元素。
 * @param renderId 本次渲染唯一 id。
 * @param baseSeed 图表确定性随机种子。
 * @param themeColors 当前主题的兜底底色与铅笔描边色。
 */
export function applyMermaidPencilRoundedNodes(
  svgElement: SVGSVGElement,
  renderId: string,
  baseSeed: number,
  themeColors: {
    /** 普通节点兜底底色。 */
    nodeBackground: string;
    /** 分组容器兜底底色。 */
    clusterBackground: string;
    /** 铅笔边框描边色。 */
    pencilBorderColor: string;
  }
): void {
  // 按 viewBox 宽度计算缩放补偿系数，让超宽时序图与普通流程图拥有一致的铅笔手绘质感。
  const diagramScale = computeMermaidDiagramScale(svgElement);
  // 注入当前 SVG 作用域内比例自适应的石墨颗粒滤镜（2D 节点 + 1D 连线防箭头裁切）。
  const { shapeFilterId, lineFilterId } = ensurePencilToothFilters(
    svgElement,
    renderId,
    diagramScale
  );

  // 1. 流程图 / 状态图 / 类图等手绘节点容器。
  const roughNodeContainers = Array.from(
    svgElement.querySelectorAll<SVGGElement>(
      "g.rough-node > g.basic.label-container, g.node > g.basic.label-container"
    )
  );
  roughNodeContainers.forEach((containerElement, index) => {
    // 基于节点 id 与图表种子生成稳定且互异的节点种子。
    const nodeKey = containerElement.parentElement?.getAttribute("id") ?? `node-${index}`;
    const nodeSeed = (baseSeed + hashStringFnv1a(nodeKey)) >>> 0;
    upgradeRoughContainerElement(
      containerElement,
      MERMAID_NODE_CORNER_RADIUS_PX,
      nodeSeed,
      shapeFilterId,
      diagramScale,
      themeColors.nodeBackground,
      themeColors.pencilBorderColor
    );
  });

  // 2. 子图分组容器（subgraph / cluster）。
  const clusterContainers = Array.from(
    svgElement.querySelectorAll<SVGGElement>("g.cluster > g:first-child")
  );
  clusterContainers.forEach((containerElement, index) => {
    // 跳过标签容器，仅处理背景框分组。
    if (containerElement.classList.contains("cluster-label")) {
      return;
    }
    // 分组稳定随机种子。
    const clusterKey = containerElement.parentElement?.getAttribute("id") ?? `cluster-${index}`;
    const clusterSeed = (baseSeed + hashStringFnv1a(clusterKey)) >>> 0;
    upgradeRoughContainerElement(
      containerElement,
      MERMAID_CLUSTER_CORNER_RADIUS_PX,
      clusterSeed,
      shapeFilterId,
      diagramScale,
      themeColors.clusterBackground,
      themeColors.pencilBorderColor
    );
  });

  // 3. 时序图参与者、注释与激活条等原生 `<rect>` 节点。
  const nativeRectNodes = Array.from(
    svgElement.querySelectorAll<SVGRectElement>(
      "rect.actor, rect.note, rect.activation0, rect.activation1, rect.activation2"
    )
  );
  nativeRectNodes.forEach((rectElement, index) => {
    // 参与者名称或序号作为稳定种子键。
    const rectKey = rectElement.getAttribute("name") ?? `rect-${index}`;
    const rectSeed = (baseSeed + hashStringFnv1a(`${rectKey}#${index}`)) >>> 0;
    upgradeNativeRectNode(
      rectElement,
      rectSeed,
      shapeFilterId,
      diagramScale,
      themeColors.pencilBorderColor
    );
  });

  // 4. 时序图生命线、消息线与循环框线：把机械直线转为有机铅笔手绘路径，并绑定防裁切线滤镜。
  const sequenceLines = Array.from(
    svgElement.querySelectorAll<SVGLineElement>(
      "line.actor-line, line.messageLine0, line.messageLine1, line.loopLine"
    )
  );
  sequenceLines.forEach((lineElement, index) => {
    // 按节点标识生成确定性种子。
    const lineKey =
      lineElement.getAttribute("id") ?? lineElement.getAttribute("data-id") ?? `line-${index}`;
    const lineSeed = (baseSeed + hashStringFnv1a(`${lineKey}#${index}`)) >>> 0;
    upgradeSequenceLineElement(
      lineElement,
      lineSeed,
      lineFilterId,
      diagramScale,
      themeColors.pencilBorderColor
    );
  });

  // 5. 时序图自循环曲线（path.messageLine0 / 1）：补充防裁切石墨滤镜与圆润笔端。
  const sequenceCurves = Array.from(
    svgElement.querySelectorAll<SVGPathElement>("path.messageLine0, path.messageLine1")
  );
  sequenceCurves.forEach((curveElement) => {
    curveElement.setAttribute("filter", `url(#${lineFilterId})`);
    curveElement.setAttribute("stroke-linecap", "round");
  });

  // 6. 流程图 / 状态图 / 类图 / ER 图等通用连线路径：全部升级为铅笔石墨笔触 + 轻复描。
  const diagramEdgePaths = Array.from(
    svgElement.querySelectorAll<SVGPathElement>(
      ".edgePaths path, .edgePath path, path.flowchart-link, path.transition, path.relation, path.er.relationshipLine"
    )
  );
  diagramEdgePaths.forEach((edgePathElement, index) => {
    // 跳过标注背景或已生成的复描路径。
    if (
      edgePathElement.classList.contains(MERMAID_PENCIL_EDGE_RETRACE_CLASS_NAME) ||
      edgePathElement.classList.contains("arrowMarkerPath")
    ) {
      return;
    }
    // 按连线 id 与序号生成确定性种子。
    const edgeKey =
      edgePathElement.getAttribute("id") ??
      edgePathElement.getAttribute("data-id") ??
      `edge-${index}`;
    const edgeSeed = (baseSeed + hashStringFnv1a(`${edgeKey}#${index}`)) >>> 0;
    upgradeDiagramEdgePath(edgePathElement, edgeSeed, lineFilterId, diagramScale);
  });
}

export {
  buildPencilRoundedRectPath,
  buildPencilSegmentPath,
  computeMermaidDiagramScale,
  detectSharpRoughRectangleBounds
};
