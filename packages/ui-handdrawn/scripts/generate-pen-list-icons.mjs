#!/usr/bin/env node
/**
 * 使用 Rough.js 离线生成无序列表六级钢笔 bullet 图标，浏览器无需加载 Rough.js。
 * 无序列表按 6 级循环：实心圆 → 空心圆 → 实心棱形 → 空心棱形 → 实心方块 → 空心方块。
 * 产物为单色 SVG，CSS 侧以 mask-image 引用，颜色由主题 token 控制，自动适配暗色。
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import rough from "roughjs";

/** 相对于脚本定位资产目录，不依赖调用时的工作目录。 */
const outputDirectory = new URL("../src/assets/", import.meta.url);
/** 通过生成器直接导出路径，无需模拟 DOM。 */
const generator = rough.generator();
/** mask 只读取 alpha 通道，颜色取任意不透明色即可。 */
const INK = "#000";

/**
 * 各图标的画布与 Rough.js 图形定义；固定种子保证重复生成结果一致。
 * Rough.js 抖动按绝对单位计算，故在放大画布上绘制、由 CSS 缩放，避免小尺寸下变形成墨团。
 * @type {Record<string, { size: number, shapes: () => import("roughjs/bin/core").Drawable[] }>}
 */
const ICONS = {
  // 第 1 层：手绘实心圆（抖动轮廓 + 紧密斜向来回涂抹，保留笔触肌理）。
  "pen-list-bullet-1": {
    size: 48,
    shapes: () => [
      generator.ellipse(24, 24, 34, 32, {
        stroke: INK,
        strokeWidth: 3.4,
        fill: INK,
        fillStyle: "zigzag",
        fillWeight: 3.6,
        hachureGap: 4,
        hachureAngle: -48,
        roughness: 2,
        bowing: 2.4,
        curveStepCount: 6,
        seed: 31
      })
    ]
  },
  // 第 2 层：手绘空心圆（两圈笔触微微错开，起笔留小尾巴）。
  "pen-list-bullet-2": {
    size: 48,
    shapes: () => [
      generator.ellipse(24, 24, 34, 32, {
        stroke: INK,
        strokeWidth: 3.6,
        roughness: 1.8,
        bowing: 2.2,
        curveFitting: 0.9,
        seed: 72
      })
    ]
  },
  // 第 3 层：手绘实心棱形（四顶角略歪，内部紧密斜向涂抹）。
  "pen-list-bullet-3": {
    size: 48,
    shapes: () => [
      generator.polygon(
        [
          [24, 5],
          [43, 24],
          [24, 43],
          [5, 24]
        ],
        {
          stroke: INK,
          strokeWidth: 3.4,
          fill: INK,
          fillStyle: "zigzag",
          fillWeight: 3.6,
          hachureGap: 4,
          hachureAngle: -45,
          roughness: 1.7,
          bowing: 1.8,
          preserveVertices: false,
          seed: 41
        }
      )
    ]
  },
  // 第 4 层：手绘空心棱形（四条边微弧、交点略错开）。
  "pen-list-bullet-4": {
    size: 48,
    shapes: () => [
      generator.polygon(
        [
          [24, 6],
          [42, 24],
          [24, 42],
          [6, 24]
        ],
        {
          stroke: INK,
          strokeWidth: 3.6,
          roughness: 1.6,
          bowing: 1.8,
          preserveVertices: false,
          seed: 42
        }
      )
    ]
  },
  // 第 5 层：手绘实心方块（端正方框保留轻微手绘起伏，避免斜成棱形）。
  "pen-list-bullet-5": {
    size: 48,
    shapes: () => [
      generator.polygon(
        [
          [9.5, 9.5],
          [38.5, 9.5],
          [38.5, 38.5],
          [9.5, 38.5]
        ],
        {
          stroke: INK,
          strokeWidth: 3.4,
          fill: INK,
          fillStyle: "zigzag",
          fillWeight: 3.6,
          hachureGap: 4,
          hachureAngle: 42,
          roughness: 1.15,
          bowing: 1.1,
          preserveVertices: false,
          seed: 51
        }
      )
    ]
  },
  // 第 6 层：手绘空心方块（端正方框 + 自然微抖，与棱形明确区分）。
  "pen-list-bullet-6": {
    size: 48,
    shapes: () => [
      generator.polygon(
        [
          [9.5, 9.5],
          [38.5, 9.5],
          [38.5, 38.5],
          [9.5, 38.5]
        ],
        {
          stroke: INK,
          strokeWidth: 3.6,
          roughness: 1.15,
          bowing: 1.1,
          preserveVertices: false,
          seed: 52
        }
      )
    ]
  }
};

/**
 * 将 Rough.js 路径数值精简到两位小数以控制资产体积。
 * @param {string} d 原始 path d。
 * @returns {string} 精简后的 path d。
 */
function compactPath(d) {
  return d.replace(/-?\d+\.\d+/g, (number) => String(Number(Number(number).toFixed(2))));
}

/**
 * 把一组 drawable 渲染为完整 SVG 文本。
 * @param {number} size 正方形画布边长。
 * @param {import("roughjs/bin/core").Drawable[]} drawables Rough.js 图形。
 * @returns {string} SVG 文本。
 */
function renderSvg(size, drawables) {
  /** 每个 PathInfo 自带描边 / 填充，直接映射为 path 属性。 */
  const body = drawables
    .flatMap((drawable) => generator.toPaths(drawable))
    .map(
      ({ d, stroke, strokeWidth, fill }) =>
        `  <path d="${compactPath(d)}" stroke="${stroke}" stroke-width="${strokeWidth}" fill="${fill ?? "none"}" />`
    )
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" stroke-linecap="round" stroke-linejoin="round">
${body}
</svg>
`;
}

/** 逐个输出图标文件。 */
for (const [name, { size, shapes }] of Object.entries(ICONS)) {
  /** 输出路径：src/assets/<name>.svg */
  const output = new URL(`${name}.svg`, outputDirectory);
  writeFileSync(output, renderSvg(size, shapes()), "utf8");
  console.log(`[generate-pen-list-icons] ${fileURLToPath(output)}`);
}
