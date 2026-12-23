#!/usr/bin/env node
/**
 * 使用 Rough.js 离线生成手绘边框的四个圆角 SVG 资产（tl / tr / br / bl）。
 * 产物为单色 SVG，CSS 侧配合 mask-image + mask-composite 与横/竖直边拼接，
 * 描边颜色交由主题 token 控制，自动适配浅色、暗色与各类语义提示色。
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import rough from "roughjs";

/** 当前脚本所在目录，作为输出路径锚点。 */
const __dirname = dirname(fileURLToPath(import.meta.url));
/** 输出资产目录（packages/ui-handdrawn/src/assets）。 */
const OUTPUT_DIR = resolve(__dirname, "../src/assets");
/** 单个角资产的正方形画布尺寸（px），需略大于直边挖空半径以留出搭接余量。 */
const CORNER_SIZE = 20;
/** 直边 SVG 笔触中心线到容器外缘的距离（与 6px 边条中线对齐）。 */
const STROKE_CENTER = 3;
/** mask 只读取 alpha 通道，描边使用不透明纯黑即可。 */
const INK_COLOR = "#000";
/** 主笔触宽度（与 pen-line-horizontal / vertical 的 1.5px 保持一致）。 */
const PRIMARY_STROKE_WIDTH = 1.5;
/** 副笔触宽度（略细于主笔触，保留双笔触手绘质感且不让拐角发闷）。 */
const SECONDARY_STROKE_WIDTH = 1.15;
/** 主笔触末端向直边延伸到的坐标（px），用于盖住直边渐隐接缝。 */
const PRIMARY_TAIL_REACH = 18.8;
/** 副笔触末端向直边延伸到的坐标（px），短于主笔触以实现自然收尾。 */
const SECONDARY_TAIL_REACH = 16.0;
/** 90 度圆弧上的均匀采样点数（含首尾切点）。 */
const ARC_SAMPLE_COUNT = 5;
/** Rough.js 路径生成器（Node 环境无 DOM）。 */
const generator = rough.generator();

/**
 * 四个角各自的几何变换、微差异半径与独立随机种子。
 * 半径和种子相互错开，避免四个角呈机械镜像对称。
 */
const CORNER_SPECS = [
  {
    fileName: "pen-corner-tl.svg",
    mirrorX: false,
    mirrorY: false,
    arcRadius: 10.0,
    primarySeed: 11,
    secondarySeed: 101
  },
  {
    fileName: "pen-corner-tr.svg",
    mirrorX: true,
    mirrorY: false,
    arcRadius: 10.6,
    primarySeed: 23,
    secondarySeed: 211
  },
  {
    fileName: "pen-corner-br.svg",
    mirrorX: true,
    mirrorY: true,
    arcRadius: 9.6,
    primarySeed: 37,
    secondarySeed: 307
  },
  {
    fileName: "pen-corner-bl.svg",
    mirrorX: false,
    mirrorY: true,
    arcRadius: 10.4,
    primarySeed: 53,
    secondarySeed: 409
  }
];

/**
 * 将左上角基准坐标映射到目标角（支持水平与垂直镜像）。
 * @param {number} x 左上角基准 X 坐标。
 * @param {number} y 左上角基准 Y 坐标。
 * @param {boolean} mirrorX 是否沿画布水平镜像（右上、右下角为 true）。
 * @param {boolean} mirrorY 是否沿画布垂直镜像（右下、左下角为 true）。
 * @returns {[number, number]} 映射后的二维坐标点。
 */
function transformCornerPoint(x, y, mirrorX, mirrorY) {
  /** 变换后的 X 坐标。 */
  const mappedX = mirrorX ? CORNER_SIZE - x : x;
  /** 变换后的 Y 坐标。 */
  const mappedY = mirrorY ? CORNER_SIZE - y : y;
  return [mappedX, mappedY];
}

/**
 * 生成单条角笔触的采样控制点（从水平尾端沿四分之一圆弧过渡到垂直尾端）。
 * @param {object} options 路径几何参数。
 * @param {number} options.arcRadius 圆弧半径（px）。
 * @param {number} options.insetOffset 相对主笔触中心线的内收偏移（px）。
 * @param {number} options.tailReach 笔触末端向直边延伸的坐标上限（px）。
 * @param {boolean} options.mirrorX 是否水平镜像。
 * @param {boolean} options.mirrorY 是否垂直镜像。
 * @returns {[number, number][]} 供 Rough.js curve 使用的控制点数组。
 */
function buildCornerPoints({ arcRadius, insetOffset, tailReach, mirrorX, mirrorY }) {
  /** 当前笔触相对外缘的基准线位置。 */
  const edgeOffset = STROKE_CENTER + insetOffset;
  /** 有效圆弧半径（副笔触略微内收时同心缩减半径）。 */
  const effectiveRadius = Math.max(4, arcRadius - insetOffset * 0.5);
  /** 圆弧圆心在左上角坐标系下的位置（X 与 Y 相等）。 */
  const center = edgeOffset + effectiveRadius;
  /** 采样点列表：水平搭接尾点 + 圆弧采样点 + 垂直搭接尾点。 */
  const points = [];

  // 关键步骤：先放水平直边搭接尾点，确保末端与横边中心线对齐。
  points.push(transformCornerPoint(tailReach, edgeOffset, mirrorX, mirrorY));

  // 关键步骤：沿 90 度圆弧从顶部切点（angle = 0）平滑采样到左侧切点（angle = PI / 2）。
  for (let index = 0; index < ARC_SAMPLE_COUNT; index += 1) {
    /** 当前采样角度（弧度），0 对应顶部切点，PI/2 对应左侧切点。 */
    const angle = (Math.PI / 2) * (index / (ARC_SAMPLE_COUNT - 1));
    /** 圆弧上该角度对应的左上角基准 X 坐标。 */
    const rawX = center - effectiveRadius * Math.sin(angle);
    /** 圆弧上该角度对应的左上角基准 Y 坐标。 */
    const rawY = center - effectiveRadius * Math.cos(angle);
    points.push(transformCornerPoint(rawX, rawY, mirrorX, mirrorY));
  }

  // 关键步骤：再放垂直直边搭接尾点，确保末端与竖边中心线对齐。
  points.push(transformCornerPoint(edgeOffset, tailReach, mirrorX, mirrorY));

  return points;
}

/**
 * 精简 SVG path 数值精度至两位小数，控制静态资产体积。
 * @param {string} d 原始 SVG path d 字符串。
 * @returns {string} 精简后的 path d 字符串。
 */
function compactPath(d) {
  return d.replace(/-?\d+\.\d+/g, (num) => String(Number(Number(num).toFixed(2))));
}

/**
 * 使用 Rough.js 将单个角规格渲染为完整单色 SVG 字符串。
 * @param {(typeof CORNER_SPECS)[number]} spec 单个角的几何与随机种子配置。
 * @returns {string} 可直接写入文件的 SVG 文本。
 */
function renderCornerSvg(spec) {
  /** 主笔触控制点：端点钉死在直边中线，保证接缝平滑连续。 */
  const primaryPoints = buildCornerPoints({
    arcRadius: spec.arcRadius,
    insetOffset: 0,
    tailReach: PRIMARY_TAIL_REACH,
    mirrorX: spec.mirrorX,
    mirrorY: spec.mirrorY
  });
  /** 副笔触控制点：略微内收且长度更短，强化手绘双笔触质感。 */
  const secondaryPoints = buildCornerPoints({
    arcRadius: spec.arcRadius,
    insetOffset: 0.45,
    tailReach: SECONDARY_TAIL_REACH,
    mirrorX: spec.mirrorX,
    mirrorY: spec.mirrorY
  });

  /** Rough.js 主笔触图形（禁用默认双线，手工组合主副两笔）。 */
  const primaryDrawable = generator.curve(primaryPoints, {
    seed: spec.primarySeed,
    roughness: 0.45,
    bowing: 0.85,
    maxRandomnessOffset: 0.65,
    curveTightness: 0,
    curveStepCount: 9,
    preserveVertices: true,
    disableMultiStroke: true,
    stroke: INK_COLOR,
    strokeWidth: PRIMARY_STROKE_WIDTH
  });

  /** Rough.js 副笔触图形（允许轻微起笔错位，制造铅笔/钢笔重描感）。 */
  const secondaryDrawable = generator.curve(secondaryPoints, {
    seed: spec.secondarySeed,
    roughness: 0.8,
    bowing: 1.15,
    maxRandomnessOffset: 0.95,
    curveTightness: 0,
    curveStepCount: 9,
    preserveVertices: false,
    disableMultiStroke: true,
    stroke: INK_COLOR,
    strokeWidth: SECONDARY_STROKE_WIDTH
  });

  /** 主笔触 path 节点列表。 */
  const primaryPaths = primaryDrawable.sets
    .map((set) => compactPath(generator.opsToPath(set)))
    .map((d) => `    <path d="${d}" stroke-width="${PRIMARY_STROKE_WIDTH}" />`);

  /** 副笔触 path 节点列表。 */
  const secondaryPaths = secondaryDrawable.sets
    .map((set) => compactPath(generator.opsToPath(set)))
    .map((d) => `    <path d="${d}" stroke-width="${SECONDARY_STROKE_WIDTH}" opacity="0.72" />`);

  /** 合并后的完整 path 内容。 */
  const body = [...primaryPaths, ...secondaryPaths].join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CORNER_SIZE}" height="${CORNER_SIZE}" viewBox="0 0 ${CORNER_SIZE} ${CORNER_SIZE}">
  <g fill="none" stroke="${INK_COLOR}" stroke-linecap="round" stroke-linejoin="round">
${body}
  </g>
</svg>
`;
}

// 关键步骤：确保资产目录存在，逐个生成钢笔圆角四角 SVG。
mkdirSync(OUTPUT_DIR, { recursive: true });
for (const spec of CORNER_SPECS) {
  /** 当前钢笔圆角 SVG 的完整输出路径。 */
  const outputPath = resolve(OUTPUT_DIR, spec.fileName);
  /** 渲染完成的钢笔圆角 SVG 文本。 */
  const svg = renderCornerSvg(spec);
  writeFileSync(outputPath, svg, "utf8");
  console.log(`[generate-pen-corners] 已写入 ${outputPath}`);
}
