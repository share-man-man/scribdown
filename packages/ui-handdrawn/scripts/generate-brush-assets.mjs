#!/usr/bin/env node
/**
 * 离线生成「手稿」画风的画材资产：铅笔、蜡笔与纸纹。
 *
 * - 钢笔由 generate-pen-*.mjs / generate-handdrawn-ui-icons.mjs 离线生成，本脚本专注铅笔、蜡笔与纸纹。
 * - 产物全部为单色 SVG（#000 + alpha），CSS 侧以 mask-image 引用、background-color 注入主题色，
 *   同一份资产可在不同场景、不同主题下复用，资产内不写任何颜色。
 * - 质感（石墨颗粒、蜡质纹理、纸纤维）由 SVG 内置 feTurbulence 滤镜烘焙进 alpha 通道；
 *   平铺类资产的滤镜区域与画布等大并开启 stitchTiles，抖动曲线使用整数周期正弦叠加，保证首尾无缝。
 * - 固定随机种子，重复执行产物一致。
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
/** 一个完整圆周，便于构造周期函数。 */
const TAU = Math.PI * 2;

/**
 * 石墨颗粒：高频各向同性噪声，平均保留约 70% 不透明度，形成断续的铅笔线。
 * gain / bias 为 alpha = gain * noise + bias 的线性映射参数。
 */
const PENCIL_TOOTH = { frequency: "1.2", octaves: 2, gain: 2.6, bias: -0.62 };
/** 蜡质横纹：沿笔触方向低频、垂直方向高频，透出纸面凹凸。 */
const CRAYON_WAX_HORIZONTAL = { frequency: "0.05 0.5", octaves: 4, gain: 3.8, bias: -1.05 };
/** 蜡质竖纹：用于竖向笔触，频率轴与横纹对调。 */
const CRAYON_WAX_VERTICAL = { frequency: "0.5 0.05", octaves: 4, gain: 3.8, bias: -1.05 };

/**
 * mulberry32 伪随机数生成器，保证固定种子下产物可复现。
 * @param {number} seed 随机种子。
 * @returns {() => number} 返回 [0, 1) 区间随机数的函数。
 */
function createRandom(seed) {
  /** 内部状态，按 32 位无符号整数推进。 */
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    /** 本次混淆的中间值。 */
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 数值保留两位小数以控制资产体积。
 * @param {number} value 原始数值。
 * @returns {number} 精简后的数值。
 */
function round(value) {
  return Number(value.toFixed(2));
}

/**
 * 生成闭区间等差数列。
 * @param {number} start 起点。
 * @param {number} end 终点（包含）。
 * @param {number} step 步长。
 * @returns {number[]} 数列。
 */
function range(start, end, step) {
  /** 输出数组。 */
  const values = [];
  for (let value = start; value <= end + 1e-6; value += step) values.push(value);
  return values;
}

/**
 * 构造周期抖动函数：若干整数周期正弦叠加，保证 f(t) === f(t + period)，用于无缝平铺。
 * @param {object} options 配置。
 * @param {number} options.period 周期长度（画布长度）。
 * @param {number} options.amplitude 总振幅（px）。
 * @param {number[]} options.cycles 每个谐波在一个周期内的整数圈数。
 * @param {number} options.seed 随机种子，决定相位与权重。
 * @returns {(t: number) => number} 抖动函数。
 */
function createPeriodicWobble({ period, amplitude, cycles, seed }) {
  /** 相位与权重的随机源。 */
  const random = createRandom(seed);
  /** 各谐波参数：低频权重大、高频权重小，模拟手腕的大摆动 + 指尖的细抖。 */
  const harmonics = cycles.map((count, index) => ({
    count,
    phase: random() * TAU,
    weight: (amplitude / (index + 1)) * (0.6 + random() * 0.6)
  }));
  /** 归一化系数，使总振幅接近 amplitude。 */
  const total = harmonics.reduce((sum, harmonic) => sum + harmonic.weight, 0) || 1;
  return (t) =>
    (harmonics.reduce(
      (sum, harmonic) =>
        sum + harmonic.weight * Math.sin((TAU * harmonic.count * t) / period + harmonic.phase),
      0
    ) *
      amplitude) /
    total;
}

/**
 * 用 Catmull-Rom 样条把折线点转为平滑三次贝塞尔路径。
 * @param {[number, number][]} points 路径点。
 * @param {boolean} [closed=false] 是否闭合。
 * @returns {string} path d。
 */
function toSmoothPath(points, closed = false) {
  /** 点数量。 */
  const count = points.length;
  /** 输出路径，先移动到起点。 */
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  /** 需要绘制的段数，闭合路径多一段回到起点。 */
  const segments = closed ? count : count - 1;
  for (let index = 0; index < segments; index += 1) {
    /** 前一个点（开放路径在端点处夹紧）。 */
    const p0 = points[closed ? (index - 1 + count) % count : Math.max(index - 1, 0)];
    /** 当前段起点。 */
    const p1 = points[index];
    /** 当前段终点。 */
    const p2 = points[(index + 1) % count];
    /** 后一个点。 */
    const p3 = points[closed ? (index + 2) % count : Math.min(index + 2, count - 1)];
    /** 第一个控制点。 */
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    /** 第二个控制点。 */
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
  }
  return closed ? `${d} Z` : d;
}

/**
 * 横向坐标转竖向：交换 x / y，便于横竖资产共用同一套几何。
 * @param {[number, number][]} points 横向坐标点。
 * @param {"horizontal" | "vertical"} axis 目标方向。
 * @returns {[number, number][]} 目标方向坐标点。
 */
function orient(points, axis) {
  return axis === "vertical" ? points.map(([x, y]) => [y, x]) : points;
}

/**
 * 生成把噪声烘焙进 alpha 的纹理滤镜。
 * @param {object} options 配置。
 * @param {string} options.id 滤镜 id。
 * @param {number} options.width 滤镜区域宽（与画布一致以支持无缝拼接）。
 * @param {number} options.height 滤镜区域高。
 * @param {string} options.frequency feTurbulence baseFrequency。
 * @param {number} options.octaves 噪声倍频数。
 * @param {number} options.gain alpha 线性映射斜率。
 * @param {number} options.bias alpha 线性映射截距。
 * @param {number} options.seed 噪声种子。
 * @returns {string} filter 元素文本。
 */
function textureFilter({ id, width, height, frequency, octaves, gain, bias, seed }) {
  return [
    `<filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`,
    `  <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}" stitchTiles="stitch" result="noise" />`,
    `  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${gain} 0 0 0 ${bias}" result="tooth" />`,
    `  <feComposite in="SourceGraphic" in2="tooth" operator="in" />`,
    `</filter>`
  ].join("\n    ");
}

/**
 * 组装完整 SVG 文本。
 * @param {object} options 配置。
 * @param {number} options.width 画布宽。
 * @param {number} options.height 画布高。
 * @param {string} options.note 资产用途说明，写入注释。
 * @param {string} options.defs defs 内容。
 * @param {string} options.body 图形内容。
 * @param {boolean} [options.stretch=false] 是否允许非等比拉伸。
 * @returns {string} SVG 文本。
 */
function renderSvg({ width, height, note, defs, body, stretch = false }) {
  /** 拉伸类资产关闭等比约束，由 CSS mask-size 决定最终尺寸。 */
  const aspect = stretch ? ' preserveAspectRatio="none"' : "";
  /** 仅当存在滤镜等 defs 定义时输出 defs 块，避免空标签。 */
  const defsBlock = defs ? `\n  <defs>\n    ${defs}\n  </defs>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${aspect}>
  <!-- ${note} 由 scripts/generate-brush-assets.mjs 生成，单色 mask 资产，颜色由 CSS 注入。 -->${defsBlock}
  ${body}
</svg>
`;
}

/**
 * 铅笔平铺线：有机起伏轨迹 + 压感粗细不均的填充石墨带 + 两段轻复描，横竖各一份。
 * 所有轨迹与压感曲线均由整数周期正弦叠加，保证 200px 首尾无缝平铺。
 * @param {"horizontal" | "vertical"} axis 方向。
 * @returns {string} SVG 文本。
 */
function pencilLine(axis) {
  /** 平铺周期长度。 */
  const length = 200;
  /** 画布厚度，线围绕中线（4px）自然起伏。 */
  const thickness = 8;
  /** 横竖方向使用独立种子基数，避免横竖笔触纹理雷同。 */
  const seedBase = axis === "horizontal" ? 10 : 20;
  /** 主线有机起伏轨迹：低频手腕漂移叠加中高频纸面抖动，明显告别机械直线。 */
  const mainWobble = createPeriodicWobble({
    period: length,
    amplitude: 1.4,
    cycles: [1, 2, 3, 5, 9],
    seed: seedBase + 1
  });
  /** 铅笔压感变化函数：模拟下笔轻重不均，局部由细到粗自然过渡。 */
  const pressureWobble = createPeriodicWobble({
    period: length,
    amplitude: 0.36,
    cycles: [1, 3, 6, 11],
    seed: seedBase + 2
  });
  /** 上下缘细微铅芯毛边抖动。 */
  const upperJitter = createPeriodicWobble({
    period: length,
    amplitude: 0.24,
    cycles: [4, 11, 23],
    seed: seedBase + 3
  });
  /** 下缘细微铅芯毛边抖动。 */
  const lowerJitter = createPeriodicWobble({
    period: length,
    amplitude: 0.24,
    cycles: [5, 13, 27],
    seed: seedBase + 4
  });
  /** 复描一抖动：中段轻回笔。 */
  const retraceOneWobble = createPeriodicWobble({
    period: length,
    amplitude: 1.05,
    cycles: [1, 3, 7],
    seed: seedBase + 5
  });
  /** 复描二抖动：尾段另一侧轻扫。 */
  const retraceTwoWobble = createPeriodicWobble({
    period: length,
    amplitude: 0.95,
    cycles: [1, 2, 6],
    seed: seedBase + 6
  });
  /** 采样点越过两端，保证平铺接缝处轮廓与压感完全连续。 */
  const samples = range(-8, length + 8, 3);
  /** 变宽主笔轮廓：线宽在约 0.85px ~ 2.3px 之间有机起伏。 */
  const mainOutline = bandOutline({
    samples,
    center: (t) => thickness / 2 + mainWobble(t),
    halfWidth: (t) => Math.max(0.42, 0.78 + pressureWobble(t)),
    upperJitter,
    lowerJitter
  });
  /** 第一段复描轮廓：起收笔自然尖细，模拟起稿局部回笔。 */
  const retraceOneSamples = range(24, 118, 3);
  const retraceOneOutline = bandOutline({
    samples: retraceOneSamples,
    center: (t) => thickness / 2 + mainWobble(t) * 0.75 + 0.9 + retraceOneWobble(t) * 0.45,
    halfWidth: (t) => 0.48 * taper(t - 24, 18, 0.18) * taper(118 - t, 20, 0.18),
    upperJitter: lowerJitter,
    lowerJitter: upperJitter
  });
  /** 第二段复描轮廓：错开在后半段偏上方轻扫。 */
  const retraceTwoSamples = range(126, 192, 3);
  const retraceTwoOutline = bandOutline({
    samples: retraceTwoSamples,
    center: (t) => thickness / 2 + mainWobble(t) * 0.7 - 0.85 + retraceTwoWobble(t) * 0.42,
    halfWidth: (t) => 0.44 * taper(t - 126, 14, 0.18) * taper(192 - t, 16, 0.18),
    upperJitter,
    lowerJitter
  });
  /** 画布尺寸随方向交换。 */
  const [width, height] = axis === "horizontal" ? [length, thickness] : [thickness, length];
  return renderSvg({
    width,
    height,
    // 关键步骤：开启非等比拉伸，保证随机周期微调（200px ± 14px）时首尾无缝衔接不留断档。
    stretch: true,
    note: `铅笔平铺线（${axis}）：起伏轨迹 + 压感粗细不均，用于出头框、格线、下划线与滚动轨道。`,
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: axis === "horizontal" ? 3 : 4,
      ...PENCIL_TOOTH,
      // 关键步骤：微调偏置保留细压感段石墨颗粒连通度，避免最细处被噪点蚀断。
      bias: -0.52
    }),
    body: `<g filter="url(#tooth)" fill="${INK}">
    <path d="${toSmoothPath(orient(mainOutline, axis), true)}" />
    <path d="${toSmoothPath(orient(retraceOneOutline, axis), true)}" opacity="0.52" />
    <path d="${toSmoothPath(orient(retraceTwoOutline, axis), true)}" opacity="0.46" />
  </g>`
  });
}

/**
 * 铅笔虚线：起伏轨迹 + 每段独立倾角与压感粗细变化（起收锋自然尖细），周期内首尾无缝衔接。
 * @param {"horizontal" | "vertical"} axis 方向。
 * @returns {string} SVG 文本。
 */
function pencilDash(axis) {
  /** 平铺周期长度。 */
  const length = 200;
  /** 画布厚度。 */
  const thickness = 8;
  /** 虚线长度、间隔、倾角与压感的随机源。 */
  const random = createRandom(axis === "horizontal" ? 41 : 42);
  /** 整体隐形起伏轨迹，让一排短笔触呈自然波状流动而非死板直线。 */
  const wobble = createPeriodicWobble({
    period: length,
    amplitude: 1.3,
    cycles: [1, 2, 4, 7],
    seed: axis === "horizontal" ? 43 : 44
  });
  /** 逐段生成变宽填充短笔触。 */
  const dashPaths = [];
  /** 当前游标位置。 */
  let cursor = 2;
  /** 短笔触序号，用于赋予各段差异化微抖动。 */
  let dashIndex = 0;
  while (cursor < length - 10) {
    /** 本段笔触长度（8~15px）。 */
    const dashLength = Math.min(8 + random() * 7, length - 4 - cursor);
    /** 本段基准压感半宽（0.55~1.12px，表现落笔轻重不一）。 */
    const peakHalfWidth = 0.55 + random() * 0.57;
    /** 本段独立微小上下偏移（±0.4px）。 */
    const verticalOffset = (random() * 2 - 1) * 0.4;
    /** 本段独立微小倾角（起止高度差 ±0.55px）。 */
    const tiltDelta = (random() * 2 - 1) * 0.55;
    /** 压感峰值偏心位置（模拟起笔重收笔轻或中段加压）。 */
    const pressureBias = 0.35 + random() * 0.3;
    /** 本段采样点。 */
    const samples = range(cursor, cursor + dashLength, 2);
    /** 本段边缘微抖动。 */
    const edgeJitter = createPeriodicWobble({
      period: Math.max(dashLength, 6),
      amplitude: 0.18,
      cycles: [1, 2],
      seed: 140 + dashIndex * 7
    });
    /** 本段闭合变宽笔触轮廓。 */
    const outline = bandOutline({
      samples,
      center: (t) => {
        /** 段内归一化进度 [0, 1]。 */
        const u = (t - cursor) / Math.max(dashLength, 1);
        return thickness / 2 + wobble(t) + verticalOffset + (u - 0.5) * tiltDelta;
      },
      halfWidth: (t) => {
        /** 段内归一化进度 [0, 1]。 */
        const u = (t - cursor) / Math.max(dashLength, 1);
        /** 偏心拱形压感包络：两端收锋、靠近 pressureBias 处最粗。 */
        const arch =
          0.45 + 0.55 * Math.sin(Math.PI * Math.pow(Math.min(Math.max(u, 0), 1), pressureBias));
        return Math.max(
          0.32,
          peakHalfWidth *
            arch *
            taper(t - cursor, 2.6, 0.38) *
            taper(cursor + dashLength - t, 3, 0.32)
        );
      },
      upperJitter: (t) => edgeJitter(t - cursor),
      lowerJitter: (t) => -edgeJitter(t - cursor + 1.7)
    });
    /** 偶尔压淡一段虚线，还原真实铅笔虚线的轻重呼吸感。 */
    const dashOpacity = 0.78 + random() * 0.22;
    dashPaths.push(
      `<path d="${toSmoothPath(orient(outline, axis), true)}" opacity="${round(dashOpacity)}" />`
    );
    cursor += dashLength + 4.8 + random() * 3.4;
    dashIndex += 1;
  }
  /** 画布尺寸随方向交换。 */
  const [width, height] = axis === "horizontal" ? [length, thickness] : [thickness, length];
  return renderSvg({
    width,
    height,
    stretch: true,
    note: `铅笔虚线（${axis}）：起伏轨迹 + 变宽收锋，用于代码行号分隔与错误态虚线框。`,
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: axis === "horizontal" ? 5 : 6,
      ...PENCIL_TOOTH,
      bias: -0.5
    }),
    body: `<g filter="url(#tooth)" fill="${INK}">
    ${dashPaths.join("\n    ")}
  </g>`
  });
}

/**
 * 铅笔分隔线：一条长波浪 + 中段一小段叠线，可横向拉伸。
 * @returns {string} SVG 文本。
 */
function pencilDivider() {
  /** 画布宽。 */
  const width = 720;
  /** 画布高。 */
  const height = 20;
  /** 主线大幅缓慢起伏。 */
  const wobble = createPeriodicWobble({
    period: width,
    amplitude: 2,
    cycles: [1, 2, 3, 7],
    seed: 61
  });
  /** 主线采样点。 */
  const main = range(6, width - 6, 8).map((t) => [t, height / 2 + wobble(t)]);
  /** 叠线采样点。 */
  const echo = range(300, 432, 8).map((t) => [t, height / 2 + 3.2 + wobble(t) * 0.6]);
  return renderSvg({
    width,
    height,
    stretch: true,
    note: "铅笔分隔线：hr。",
    defs: textureFilter({ id: "tooth", width, height, seed: 7, ...PENCIL_TOOTH }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round">
    <path d="${toSmoothPath(main)}" stroke-width="1.4" />
    <path d="${toSmoothPath(echo)}" stroke-width="1" opacity="0.5" />
  </g>`
  });
}

/**
 * 铅笔圈：两圈错开的速写椭圆，用于语言标签圈注、第三级列表符号。
 * @returns {string} SVG 文本。
 */
function pencilRing() {
  /** 画布宽。 */
  const width = 56;
  /** 画布高。 */
  const height = 32;
  /** Rough.js 椭圆自带双笔触，正好是起稿时“画两圈”的效果。 */
  const drawable = generator.ellipse(28, 16, 48, 24, {
    stroke: INK,
    strokeWidth: 1.4,
    roughness: 1.2,
    bowing: 1.2,
    seed: 71
  });
  /** 输出路径文本。 */
  const paths = generator
    .toPaths(drawable)
    .map(({ d }) => `<path d="${d.replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))))}" />`)
    .join("\n    ");
  return renderSvg({
    width,
    height,
    stretch: true,
    note: "铅笔圈：语言标签、圈注。",
    defs: textureFilter({ id: "tooth", width, height, seed: 9, ...PENCIL_TOOTH }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round">
    ${paths}
  </g>`
  });
}

/**
 * 铅笔斜排线：45° 平铺，用于骨架屏、禁用态等“起稿中”的表达。
 * @returns {string} SVG 文本。
 */
function pencilHatch() {
  /** 平铺单元边长；45° 斜线水平与垂直方向都能无缝衔接。 */
  const size = 18;
  /** 斜线间距，需整除 size。 */
  const gap = 6;
  /** 斜线路径。 */
  const lines = range(-size, size, gap)
    .map((x) => `M${x} ${size} L${x + size} 0`)
    .join(" ");
  return renderSvg({
    width: size,
    height: size,
    note: "铅笔斜排线：骨架屏、禁用态。",
    defs: textureFilter({ id: "tooth", width: size, height: size, seed: 13, ...PENCIL_TOOTH }),
    body: `<path filter="url(#tooth)" d="${lines}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="square" />`
  });
}

/**
 * 铅笔构图角线：L 形、两笔互相出头；其余三个角由 CSS 镜像复用。
 * @returns {string} SVG 文本。
 */
function pencilTrimCorner() {
  /** 画布边长。 */
  const size = 24;
  /** 横竖两笔。 */
  const drawables = [
    generator.line(1, 4.2, 23, 3.6, {
      stroke: INK,
      strokeWidth: 1.3,
      roughness: 0.7,
      bowing: 0.8,
      seed: 81
    }),
    generator.line(4.2, 1, 3.6, 23, {
      stroke: INK,
      strokeWidth: 1.3,
      roughness: 0.7,
      bowing: 0.8,
      seed: 82
    })
  ];
  /** 输出路径文本。 */
  const paths = drawables
    .flatMap((drawable) => generator.toPaths(drawable))
    .map(({ d }) => `<path d="${d.replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))))}" />`)
    .join("\n    ");
  return renderSvg({
    width: size,
    height: size,
    note: "铅笔构图角线（左上）：纸张四角，水色铅笔。",
    defs: textureFilter({ id: "tooth", width: size, height: size, seed: 15, ...PENCIL_TOOTH }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round">
    ${paths}
  </g>`
  });
}

/**
 * 构造一条带状笔触的闭合轮廓：中心线 + 上下独立抖动的边缘 + 端点收窄。
 * @param {object} options 配置。
 * @param {number[]} options.samples 沿笔触方向的采样位置。
 * @param {(t: number) => number} options.center 中心线函数。
 * @param {(t: number) => number} options.halfWidth 半宽函数（含收窄）。
 * @param {(t: number) => number} options.upperJitter 上边缘抖动。
 * @param {(t: number) => number} options.lowerJitter 下边缘抖动。
 * @returns {[number, number][]} 闭合轮廓点（上边缘正序 + 下边缘倒序）。
 */
function bandOutline({ samples, center, halfWidth, upperJitter, lowerJitter }) {
  /** 上边缘。 */
  const upper = samples.map((t) => [t, center(t) - halfWidth(t) + upperJitter(t)]);
  /** 下边缘，倒序拼接形成闭合轮廓。 */
  const lower = [...samples].reverse().map((t) => [t, center(t) + halfWidth(t) + lowerJitter(t)]);
  return [...upper, ...lower];
}

/**
 * 蜡笔平铺线：粗糙边缘的色带，横竖各一份；用于提示块外圈等“蜡笔框”。
 * @param {"horizontal" | "vertical"} axis 方向。
 * @returns {string} SVG 文本。
 */
function crayonLine(axis) {
  /** 平铺周期长度。 */
  const length = 200;
  /** 画布厚度。 */
  const thickness = 12;
  /** 横竖使用不同种子，避免两条边一模一样。 */
  const seedBase = axis === "horizontal" ? 100 : 200;
  /** 采样点越过两端，保证平铺连续。 */
  const samples = range(-8, length + 8, 2);
  /** 主色带轮廓。 */
  const outline = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 0.8,
      cycles: [1, 2, 3],
      seed: seedBase + 1
    }),
    halfWidth: () => 2.3,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.9,
      cycles: [5, 13, 29, 47],
      seed: seedBase + 2
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.9,
      cycles: [7, 17, 31, 53],
      seed: seedBase + 3
    })
  }).map(([t, offset]) => [t, thickness / 2 + offset]);
  /** 第二遍涂抹：更窄、略偏，叠出中间更实的笔压。 */
  const echo = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 0.6,
      cycles: [1, 4],
      seed: seedBase + 4
    }),
    halfWidth: () => 1.4,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.5,
      cycles: [9, 23],
      seed: seedBase + 5
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.5,
      cycles: [11, 27],
      seed: seedBase + 6
    })
  }).map(([t, offset]) => [t, thickness / 2 + 0.6 + offset]);
  /** 画布尺寸随方向交换。 */
  const [width, height] = axis === "horizontal" ? [length, thickness] : [thickness, length];
  /** 纹理方向跟随笔触方向。 */
  const wax = axis === "horizontal" ? CRAYON_WAX_HORIZONTAL : CRAYON_WAX_VERTICAL;
  return renderSvg({
    width,
    height,
    stretch: true,
    note: `蜡笔平铺线（${axis}）：提示块外圈、蜡笔框。`,
    defs: textureFilter({ id: "wax", width, height, seed: seedBase, ...wax }),
    body: `<g filter="url(#wax)" fill="${INK}">
    <path d="${toSmoothPath(orient(outline, axis), true)}" />
    <path d="${toSmoothPath(orient(echo, axis), true)}" opacity="0.6" />
  </g>`
  });
}

/** 日间主题色（与 tokens.css 中 --scribdown-palette-light-accent 一致）。 */
const SCROLLBAR_CRAYON_LIGHT_ACCENT = "#4a6e55";
/** 夜间主题色（与 tokens.css 中 --scribdown-palette-dark-accent 一致）。 */
const SCROLLBAR_CRAYON_DARK_ACCENT = "#8fc2a3";

/**
 * 滚动条滑块专用蜡笔平铺带（方案 B）：透明画布上按日/夜主题色绘制起伏宽蜡笔带 + 内部复描，
 * 供 ::-webkit-scrollbar-thumb 直接作 background-image 使用，使滑块外缘呈现真实锯齿蜡笔毛边。
 * @param {"horizontal" | "vertical"} axis 方向。
 * @param {"light" | "dark"} theme 主题（决定与 tokens.css 对齐的主题色与笔压透明度）。
 * @returns {string} SVG 文本。
 */
function crayonScrollbar(axis, theme) {
  /** 平铺周期长度，与滚动条 repeat 尺寸对齐。 */
  const length = 200;
  /** 画布厚度，对应 12px 滚动条轨道宽度。 */
  const thickness = 12;
  /** 独立随机种子，区分横竖方向并与 crayon-line-* 错开。 */
  const seedBase = axis === "horizontal" ? 260 : 270;
  /** 当前主题对应的主题强调色（苔绿）。 */
  const fillColor = theme === "dark" ? SCROLLBAR_CRAYON_DARK_ACCENT : SCROLLBAR_CRAYON_LIGHT_ACCENT;
  /** 主笔触静息透明度：保持柔和蜡质，留出 hover / active 叠涂加深空间。 */
  const mainOpacity = theme === "dark" ? "0.68" : "0.72";
  /** 中轴复描透明度。 */
  const echoOpacity = theme === "dark" ? "0.45" : "0.48";
  /** 首尾延伸采样点，保证 200px 周期无缝衔接。 */
  const samples = range(-8, length + 8, 2);
  /** 主蜡笔带轮廓：宽约 7px，边缘带明显蜡质起伏与微锯齿，避免机械直线。 */
  const outline = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 0.75,
      cycles: [1, 2, 4, 7],
      seed: seedBase + 1
    }),
    halfWidth: () => 3.4,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.95,
      cycles: [5, 13, 23, 41],
      seed: seedBase + 2
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.95,
      cycles: [7, 17, 29, 47],
      seed: seedBase + 3
    })
  }).map(([t, offset]) => [t, thickness / 2 + offset]);
  /** 中轴第二遍轻复描，形成蜡笔中心略厚、边缘略透的笔压层次。 */
  const echo = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 0.55,
      cycles: [1, 3, 5],
      seed: seedBase + 4
    }),
    halfWidth: () => 1.8,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.55,
      cycles: [9, 21],
      seed: seedBase + 5
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.55,
      cycles: [11, 25],
      seed: seedBase + 6
    })
  }).map(([t, offset]) => [t, thickness / 2 + 0.4 + offset]);
  /** 画布尺寸随方向交换。 */
  const [width, height] = axis === "horizontal" ? [length, thickness] : [thickness, length];
  /** 蜡质颗粒滤镜方向跟随滑块方向。 */
  const wax = axis === "horizontal" ? CRAYON_WAX_HORIZONTAL : CRAYON_WAX_VERTICAL;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <!-- 滚动条蜡笔滑块（${axis} / ${theme}）：采用主题强调色 ${fillColor}，透明底呈现真实蜡笔毛边。由 scripts/generate-brush-assets.mjs 生成。 -->
  <defs>
    ${textureFilter({ id: "wax", width, height, seed: seedBase, ...wax })}
  </defs>
  <g filter="url(#wax)" fill="${fillColor}">
    <path d="${toSmoothPath(orient(outline, axis), true)}" opacity="${mainOpacity}" />
    <path d="${toSmoothPath(orient(echo, axis), true)}" opacity="${echoOpacity}" />
  </g>
</svg>
`;
}

/**
 * 平滑收窄系数：t 在 [0, edge] 内由 floor 升到 1。
 * @param {number} t 距端点的距离。
 * @param {number} edge 收窄区长度。
 * @param {number} floor 端点处的最小比例。
 * @returns {number} 0~1 系数。
 */
function taper(t, edge, floor) {
  /** 归一化位置。 */
  const ratio = Math.min(Math.max(t / edge, 0), 1);
  return floor + (1 - floor) * ratio * ratio * (3 - 2 * ratio);
}

/**
 * 蜡笔涂抹：一笔带收锋的宽色带，可任意拉伸；用于 mark、标题涂抹、行高亮、激活态等底色。
 * @returns {string} SVG 文本。
 */
function crayonStroke() {
  /** 画布宽。 */
  const width = 240;
  /** 画布高。 */
  const height = 28;
  /** 起笔位置。 */
  const start = 4;
  /** 收笔位置。 */
  const end = 234;
  /** 采样点。 */
  const samples = range(start, end, 3);
  /** 边缘抖动。 */
  const upperJitter = createPeriodicWobble({
    period: width,
    amplitude: 1.3,
    cycles: [3, 11, 23, 41],
    seed: 301
  });
  /** 边缘抖动。 */
  const lowerJitter = createPeriodicWobble({
    period: width,
    amplitude: 1.3,
    cycles: [5, 13, 29, 43],
    seed: 302
  });
  /** 中心线的缓慢起伏。 */
  const centerWobble = createPeriodicWobble({
    period: width,
    amplitude: 0.8,
    cycles: [1, 2],
    seed: 303
  });
  /** 中心线：自左向右轻微上扬，像顺手带过的一笔。 */
  const center = (t) => 15.5 - (t - width / 2) * 0.012 + centerWobble(t);
  /** 主色带。 */
  const outline = bandOutline({
    samples,
    center,
    halfWidth: (t) => 9 * taper(t - start, 14, 0.45) * taper(end - t, 26, 0.3),
    upperJitter,
    lowerJitter
  });
  /** 回笔：覆盖中段、偏上，叠出笔压不均。 */
  const echo = bandOutline({
    samples: range(22, 196, 3),
    center: (t) => center(t) - 2.4,
    halfWidth: (t) => 4.6 * taper(t - 22, 18, 0.3) * taper(196 - t, 22, 0.3),
    upperJitter: lowerJitter,
    lowerJitter: upperJitter
  });
  /** 收笔处甩出的几丝蜡屑。 */
  const flicks = [
    [
      [222, 10.5],
      [232, 9.6],
      [238, 9.8]
    ],
    [
      [220, 18.5],
      [231, 19.6],
      [237, 20.4]
    ],
    [
      [226, 14.2],
      [236, 13.8]
    ]
  ]
    .map((points) => toSmoothPath(points))
    .join(" ");
  return renderSvg({
    width,
    height,
    stretch: true,
    note: "蜡笔涂抹：mark、h1/h2 涂抹、行高亮、表头、激活态。",
    defs: textureFilter({
      id: "wax",
      width,
      height,
      seed: 300,
      ...CRAYON_WAX_HORIZONTAL,
      frequency: "0.04 0.32",
      gain: 3.6,
      bias: -0.95
    }),
    body: `<g filter="url(#wax)">
    <path d="${toSmoothPath(outline, true)}" fill="${INK}" />
    <path d="${toSmoothPath(echo, true)}" fill="${INK}" opacity="0.55" />
    <path d="${flicks}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity="0.7" />
  </g>`
  });
}

/**
 * 蜡笔竖条：两端收窄的竖向色带，可纵向拉伸；用于引用块左侧。
 * @returns {string} SVG 文本。
 */
function crayonBarVertical() {
  /** 画布宽。 */
  const width = 14;
  /** 画布高。 */
  const height = 120;
  /** 采样点。 */
  const samples = range(2, height - 2, 2);
  /** 中心线的缓慢起伏。 */
  const centerWobble = createPeriodicWobble({
    period: height,
    amplitude: 0.7,
    cycles: [1, 2],
    seed: 401
  });
  /** 按横向几何生成后转置。 */
  const outline = bandOutline({
    samples,
    center: (t) => width / 2 + centerWobble(t),
    halfWidth: (t) => 3.6 * taper(t - 2, 10, 0.4) * taper(height - 2 - t, 12, 0.35),
    upperJitter: createPeriodicWobble({
      period: height,
      amplitude: 0.8,
      cycles: [4, 11, 23],
      seed: 402
    }),
    lowerJitter: createPeriodicWobble({
      period: height,
      amplitude: 0.8,
      cycles: [5, 13, 29],
      seed: 403
    })
  });
  return renderSvg({
    width,
    height,
    stretch: true,
    note: "蜡笔竖条：引用块左侧色条。",
    defs: textureFilter({ id: "wax", width, height, seed: 400, ...CRAYON_WAX_VERTICAL }),
    body: `<path filter="url(#wax)" d="${toSmoothPath(orient(outline, "vertical"), true)}" fill="${INK}" />`
  });
}

/**
 * 蜡笔圆点：不规则色团 + 一小块回涂，用于列表符号、状态点、图标按钮激活底。
 * @returns {string} SVG 文本。
 */
function crayonDot() {
  /** 画布宽。 */
  const width = 24;
  /** 画布高。 */
  const height = 22;
  /** 半径随角度周期抖动。 */
  const radiusWobble = createPeriodicWobble({
    period: TAU,
    amplitude: 1.3,
    cycles: [2, 3, 5, 9],
    seed: 501
  });
  /** 主色团轮廓。 */
  const blob = range(0, TAU - TAU / 28, TAU / 28).map((angle) => {
    /** 当前角度的半径。 */
    const radius = 8.4 + radiusWobble(angle);
    return [12 + Math.cos(angle) * radius * 1.08, 11 + Math.sin(angle) * radius * 0.94];
  });
  /** 回涂小色团，偏左上。 */
  const echo = range(0, TAU - TAU / 18, TAU / 18).map((angle) => {
    /** 当前角度的半径。 */
    const radius = 4.2 + radiusWobble(angle + 1.3) * 0.5;
    return [10.5 + Math.cos(angle) * radius, 9.5 + Math.sin(angle) * radius];
  });
  return renderSvg({
    width,
    height,
    stretch: true,
    note: "蜡笔圆点：列表符号、状态点、图标按钮激活底。",
    defs: textureFilter({
      id: "wax",
      width,
      height,
      seed: 500,
      frequency: "0.12 0.45",
      octaves: 3,
      gain: 3.4,
      bias: -0.85
    }),
    body: `<g filter="url(#wax)" fill="${INK}">
    <path d="${toSmoothPath(blob, true)}" />
    <path d="${toSmoothPath(echo, true)}" opacity="0.6" />
  </g>`
  });
}

/**
 * 标题右侧三道短直线高光（动画漫符 / 强调短撇）：三条紧凑短小、呈扇形微散开的手绘短直线，
 * 置于 24×24 居中正方形画布内以支持 CSS 任意角度随机旋转而不裁边。
 * @returns {string} SVG 文本。
 */
function crayonHeadingSparks() {
  /** 画布宽（正方形居中留白，避免旋转裁切）。 */
  const width = 24;
  /** 画布高。 */
  const height = 24;
  /** 三道短直线的起止坐标、线宽与笔压透明度（上斜、中主笔、下斜，整体短小利落）。 */
  const rays = [
    { x1: 7.6, y1: 7.6, x2: 12.2, y2: 3.7, strokeWidth: 2.35, opacity: 0.9 },
    { x1: 9.6, y1: 12.2, x2: 16.8, y2: 11.8, strokeWidth: 2.6, opacity: 1 },
    { x1: 7.8, y1: 16.6, x2: 12.4, y2: 19.7, strokeWidth: 2.25, opacity: 0.85 }
  ];
  /** 序列化后的直线路径元素列表。 */
  const rayPaths = rays
    .map(
      ({ x1, y1, x2, y2, strokeWidth, opacity }) =>
        `<path d="M${round(x1)} ${round(y1)} L${round(x2)} ${round(y2)}" stroke-width="${strokeWidth}"${opacity === 1 ? "" : ` opacity="${opacity}"`} />`
    )
    .join("\n    ");
  return renderSvg({
    width,
    height,
    note: "标题右侧三道短直线高光：紧凑放射状手绘短直线，配合 h1-h5 下划线装饰标题右侧。",
    defs: textureFilter({
      id: "wax",
      width,
      height,
      seed: 545,
      frequency: "0.24 0.36",
      octaves: 3,
      gain: 3.6,
      bias: -0.45
    }),
    body: `<g filter="url(#wax)" fill="none" stroke="${INK}" stroke-linecap="round">
    ${rayPaths}
  </g>`
  });
}

/**
 * 蜡笔勾：短笔下压、长笔上挑，两遍笔触；用于任务完成、复制成功。
 * @returns {string} SVG 文本。
 */
function crayonCheck() {
  /** 画布边长。 */
  const size = 32;
  /** 第一遍主笔。 */
  const main = toSmoothPath([
    [5.5, 17],
    [9, 20.5],
    [12.5, 25],
    [19, 15.5],
    [27.5, 5]
  ]);
  /** 第二遍回笔，略偏移。 */
  const echo = toSmoothPath([
    [7, 18.5],
    [12, 23.5],
    [18.5, 14],
    [26, 6.5]
  ]);
  return renderSvg({
    width: size,
    height: size,
    note: "蜡笔勾：任务完成、复制成功。",
    defs: textureFilter({
      id: "wax",
      width: size,
      height: size,
      seed: 600,
      frequency: "0.15 0.4",
      octaves: 3,
      gain: 3.2,
      bias: -0.7
    }),
    body: `<g filter="url(#wax)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    <path d="${main}" stroke-width="4" />
    <path d="${echo}" stroke-width="2.2" opacity="0.6" />
  </g>`
  });
}

/**
 * 铅笔圆角：与 8px 厚的 pencil-line-horizontal/vertical 中线（距边 4px）对齐的 90° 手绘圆角，
 * 用于目录与元数据卡片的铅笔九宫格边框。四角半径与种子互异，避免机械镜像。
 * @param {object} spec 单个角的几何与随机种子配置。
 * @param {"tl" | "tr" | "br" | "bl"} spec.corner 角位置标识。
 * @param {boolean} spec.mirrorX 是否水平镜像。
 * @param {boolean} spec.mirrorY 是否垂直镜像。
 * @param {number} spec.arcRadius 圆弧半径（px）。
 * @param {number} spec.primarySeed 主笔触种子。
 * @param {number} spec.secondarySeed 复描种子。
 * @param {number} spec.toothSeed 石墨颗粒噪声种子。
 * @returns {string} SVG 文本。
 */
function pencilCorner({
  corner,
  mirrorX,
  mirrorY,
  arcRadius,
  primarySeed,
  secondarySeed,
  toothSeed
}) {
  /** 单个角资产的正方形画布尺寸（px），与 frame.css 九宫格角尺寸一致。 */
  const size = 20;
  /** 铅笔平铺线厚度为 8px，笔触中心线距容器外缘 4px。 */
  const strokeCenter = 4;
  /** 圆弧均匀采样点数（含起止切点）。 */
  const arcSamples = 6;
  /** 将左上角基准坐标映射到目标象限。 */
  const mapPoint = (x, y) => [mirrorX ? size - x : x, mirrorY ? size - y : y];
  /**
   * 生成单条圆角笔触控制点（水平尾端 → 90° 圆弧 → 垂直尾端）。
   * @param {number} insetOffset 相对主中线的内收偏移（px）。
   * @param {number} tailReach 末端向直边延伸坐标（px）。
   * @returns {[number, number][]} 控制点坐标数组。
   */
  const buildPoints = (insetOffset, tailReach) => {
    /** 当前笔触相对外缘的基准位置。 */
    const edgeOffset = strokeCenter + insetOffset;
    /** 同心内收后的有效圆弧半径。 */
    const radius = Math.max(4, arcRadius - insetOffset * 0.5);
    /** 圆弧圆心坐标（左上角坐标系下 X = Y）。 */
    const center = edgeOffset + radius;
    /** 水平尾端 + 圆弧采样点 + 垂直尾端。 */
    const points = [mapPoint(tailReach, edgeOffset)];
    for (let index = 0; index < arcSamples; index += 1) {
      /** 采样角度（0 对应顶部切点，PI/2 对应左侧切点）。 */
      const angle = (Math.PI / 2) * (index / (arcSamples - 1));
      points.push(mapPoint(center - radius * Math.sin(angle), center - radius * Math.cos(angle)));
    }
    points.push(mapPoint(edgeOffset, tailReach));
    return points;
  };
  /** 主笔触：末端钉在直边中线上，平滑搭接平铺直边，线条带有机起伏与适中线重。 */
  const primaryDrawable = generator.curve(buildPoints(0, 19.2), {
    seed: primarySeed,
    roughness: 0.68,
    bowing: 1.05,
    maxRandomnessOffset: 0.9,
    curveTightness: 0,
    curveStepCount: 9,
    preserveVertices: true,
    disableMultiStroke: true,
    stroke: INK,
    strokeWidth: 1.55
  });
  /** 复描笔触：略内收且更轻更短，延续铅笔起稿重描与粗细不均感。 */
  const secondaryDrawable = generator.curve(buildPoints(0.75, 16.4), {
    seed: secondarySeed,
    roughness: 0.95,
    bowing: 1.25,
    maxRandomnessOffset: 1.1,
    curveTightness: 0,
    curveStepCount: 9,
    preserveVertices: false,
    disableMultiStroke: true,
    stroke: INK,
    strokeWidth: 0.95
  });
  /** 将 Rough.js 路径集合序列化为精简 path 元素。 */
  const serializePaths = (drawable, strokeWidth, opacity) =>
    drawable.sets
      .map((set) =>
        generator.opsToPath(set).replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))))
      )
      .map(
        (d) =>
          `<path d="${d}" stroke-width="${strokeWidth}"${opacity === undefined ? "" : ` opacity="${opacity}"`} />`
      )
      .join("\n    ");
  /** 合并主笔触与复描笔触路径。 */
  const body = [
    serializePaths(primaryDrawable, 1.55),
    serializePaths(secondaryDrawable, 0.95, 0.56)
  ].join("\n    ");
  return renderSvg({
    width: size,
    height: size,
    note: `铅笔圆角（${corner}）：目录、元数据卡片与操作按钮圆角铅笔边框。`,
    defs: textureFilter({
      id: "tooth",
      width: size,
      height: size,
      seed: toothSeed,
      ...PENCIL_TOOTH,
      bias: -0.5
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${body}
  </g>`
  });
}

/**
 * 蜡笔宽色带：可横向无缝平铺的粗色带，用于标题下划线与 mark 高亮；
 * 滚动条滑块直接复用 crayon-line-horizontal / crayon-line-vertical，不再重复生成竖向宽色带。
 * @returns {string} SVG 文本。
 */
function crayonBand() {
  /** 平铺周期长度。 */
  const length = 200;
  /** 画布厚度。 */
  const thickness = 24;
  /** 横向宽色带随机种子基数。 */
  const seedBase = 900;
  /** 采样点越过两端，保证平铺连续。 */
  const samples = range(-8, length + 8, 3);
  /** 主色带轮廓：比外圈色带更宽，边缘起伏更明显。 */
  const outline = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 1.4,
      cycles: [1, 2, 3],
      seed: seedBase + 1
    }),
    halfWidth: () => 6.6,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 1.6,
      cycles: [4, 11, 23, 41],
      seed: seedBase + 2
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 1.6,
      cycles: [5, 13, 29, 47],
      seed: seedBase + 3
    })
  }).map(([t, offset]) => [t, thickness / 2 + offset]);
  /** 回笔：偏上的窄色带，叠出笔压不均。 */
  const echo = bandOutline({
    samples,
    center: createPeriodicWobble({
      period: length,
      amplitude: 1,
      cycles: [1, 3],
      seed: seedBase + 4
    }),
    halfWidth: () => 3.2,
    upperJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.8,
      cycles: [7, 19],
      seed: seedBase + 5
    }),
    lowerJitter: createPeriodicWobble({
      period: length,
      amplitude: 0.8,
      cycles: [9, 21],
      seed: seedBase + 6
    })
  }).map(([t, offset]) => [t, thickness / 2 - 2 + offset]);
  return renderSvg({
    width: length,
    height: thickness,
    // 关键步骤：允许厚度方向自适应缩放（如 200px 100%），平铺方向固定 200px 无缝重复。
    stretch: true,
    note: "蜡笔宽色带（横向平铺）：标题下划线、mark 高亮。",
    defs: textureFilter({
      id: "wax",
      width: length,
      height: thickness,
      seed: seedBase,
      // 关键步骤：沿笔触方向的频率比外圈色带更高、截距更大，避免整段被低频噪声挖空。
      frequency: "0.12 0.42",
      octaves: 3,
      gain: 3.4,
      bias: -0.75
    }),
    body: `<g filter="url(#wax)" fill="${INK}">
    <path d="${toSmoothPath(outline, true)}" />
    <path d="${toSmoothPath(echo, true)}" opacity="0.55" />
  </g>`
  });
}

/**
 * 蜡笔平涂纹理：整块可双向平铺的蜡质横纹，用于引用块等需要淡淡底色的区域（低不透明度使用）。
 * @returns {string} SVG 文本。
 */
function crayonFill() {
  /** 平铺单元边长。 */
  const size = 160;
  return renderSvg({
    width: size,
    height: size,
    note: "蜡笔平涂纹理（双向平铺）：引用块淡底。",
    defs: textureFilter({
      id: "wax",
      width: size,
      height: size,
      seed: 1000,
      ...CRAYON_WAX_HORIZONTAL
    }),
    body: `<rect width="${size}" height="${size}" fill="${INK}" filter="url(#wax)" />`
  });
}

/**
 * 铅笔删除线：较粗的复笔石墨笔触，横跨文字时不显单薄；周期曲线保证首尾无缝平铺。
 * @returns {string} SVG 文本。
 */
function pencilStrike() {
  /** 平铺周期长度。 */
  const length = 200;
  /** 画布厚度，留足上下抖动与双笔偏移空间。 */
  const thickness = 12;
  /** 主笔抖动：轻微起伏，保持稳健的划掉感。 */
  const mainWobble = createPeriodicWobble({
    period: length,
    amplitude: 0.9,
    cycles: [1, 2, 5, 11],
    seed: 131
  });
  /** 复笔抖动：与主笔错开相位，形成自然叠笔。 */
  const echoWobble = createPeriodicWobble({
    period: length,
    amplitude: 1.1,
    cycles: [1, 3, 7, 13],
    seed: 132
  });
  /** 主笔路径，越过画布两端保证接缝连续。 */
  const main = range(-8, length + 8, 4).map((t) => [t, thickness / 2 - 0.5 + mainWobble(t)]);
  /** 复笔路径，略向下错开，加厚视觉分量。 */
  const echo = range(-8, length + 8, 4).map((t) => [t, thickness / 2 + 1.2 + echoWobble(t)]);
  return renderSvg({
    width: length,
    height: thickness,
    note: "铅笔删除线（横向平铺）：del / s，较粗双笔石墨质感。",
    defs: textureFilter({
      id: "tooth",
      width: length,
      height: thickness,
      seed: 130,
      ...PENCIL_TOOTH,
      // 关键步骤：略抬高保留比例，避免粗删除线在细字号上被噪点蚀穿。
      bias: -0.45
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round">
    <path d="${toSmoothPath(main)}" stroke-width="2.4" />
    <path d="${toSmoothPath(echo)}" stroke-width="1.5" opacity="0.72" />
  </g>`
  });
}

/**
 * 钢笔复制图标：两张叠放的速写纸页，40×40 画布由 Rough.js 绘制，缩放到 18px 依然保有手绘笔触。
 * @returns {string} SVG 文本。
 */
function penIconCopy() {
  /** 正方形画布边长。 */
  const size = 40;
  /** 后层纸页（左上露出的 L 形边）与前层纸页（右下完整矩形）。 */
  const drawables = [
    generator.linearPath(
      [
        [14, 27],
        [8, 27],
        [8, 7],
        [26, 7],
        [26, 13]
      ],
      {
        stroke: INK,
        strokeWidth: 3.1,
        roughness: 1.35,
        bowing: 1.5,
        seed: 811
      }
    ),
    generator.rectangle(15, 13, 18, 21, {
      stroke: INK,
      strokeWidth: 3.1,
      roughness: 1.35,
      bowing: 1.6,
      seed: 812
    })
  ];
  /** 导出精简路径文本。 */
  const paths = drawables
    .flatMap((drawable) => generator.toPaths(drawable))
    .map(({ d }) => `<path d="${d.replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))))}" />`)
    .join("\n    ");
  return renderSvg({
    width: size,
    height: size,
    note: "钢笔复制图标：代码块 / 表格 / Mermaid / 公式复制按钮默认态。",
    defs: "",
    body: `<g fill="none" stroke="${INK}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">
    ${paths}
  </g>`
  });
}

/**
 * 将一组 Rough.js 图形序列化为精简 path 元素列表，用于铅笔素描图标。
 * @param {import("roughjs/bin/core").Drawable[]} drawables Rough.js 图形数组。
 * @param {number} [opacity] 可选透明度，复描层传小数，主层省略。
 * @returns {string} SVG path 片段。
 */
function serializeRoughIconPaths(drawables, opacity) {
  /** 可选透明度属性片段。 */
  const opacityAttr = opacity === undefined ? "" : ` opacity="${opacity}"`;
  return drawables
    .flatMap((drawable) => generator.toPaths(drawable))
    .map(
      ({ d, strokeWidth }) =>
        `<path d="${d.replace(/-?\d+\.\d+/g, (n) => String(round(Number(n))))}" stroke-width="${round(strokeWidth)}"${opacityAttr} />`
    )
    .join("\n    ");
}

/**
 * 铅笔图片加载失败图标（底框层）：手绘出头相框 + 远山轮廓 + 小太阳，石墨颗粒质感。
 * 与裂痕层分开输出，便于 CSS 分别注入铅笔石墨色与朱色裂痕。
 * @returns {string} SVG 文本。
 */
function pencilFallbackImageFrame() {
  /** 画布宽（与 fallback-icon 5:4 显示比例一致）。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 相框四边与内部山水草图主笔触（顶边与底边在裂痕处错开留白）。 */
  const primaryDrawables = [
    // 顶边（左段 + 右段，角上轻微出头模拟铅笔起稿）
    generator.line(4.5, 9, 36.5, 8.2, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1101
    }),
    generator.line(44.5, 8.8, 65.5, 8, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1102
    }),
    // 右边（上下微出头）
    generator.line(62.5, 5, 63.2, 50.5, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1103
    }),
    // 底边（左段 + 右段）
    generator.line(4.5, 47.2, 29.5, 47.8, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1104
    }),
    generator.line(37.5, 47, 65.5, 47.6, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1105
    }),
    // 左边（上下微出头）
    generator.line(7.8, 5, 7.2, 50.5, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1106
    }),
    // 左上角铅笔小太阳
    generator.circle(20.5, 19, 8.2, {
      stroke: INK,
      strokeWidth: 1.6,
      roughness: 1.1,
      bowing: 1.1,
      seed: 1107
    }),
    // 山峦左峰（到裂痕前收笔）
    generator.linearPath(
      [
        [11.5, 43.5],
        [24.5, 27.5],
        [32.5, 36.5]
      ],
      {
        stroke: INK,
        strokeWidth: 1.75,
        roughness: 1.05,
        bowing: 1.1,
        seed: 1108
      }
    ),
    // 山峦右峰（裂痕右侧续接）
    generator.linearPath(
      [
        [40, 31],
        [48.5, 21.5],
        [59.5, 43.2]
      ],
      {
        stroke: INK,
        strokeWidth: 1.75,
        roughness: 1.05,
        bowing: 1.1,
        seed: 1109
      }
    )
  ];
  /** 轻复描草稿线：模拟铅笔轻扫留下的暗面排线感。 */
  const sketchEcho = [
    generator.line(13, 44.5, 29, 44.5, {
      stroke: INK,
      strokeWidth: 1.05,
      roughness: 0.9,
      bowing: 0.8,
      seed: 1110
    }),
    generator.line(41, 44.2, 58, 44.2, {
      stroke: INK,
      strokeWidth: 1.05,
      roughness: 0.9,
      bowing: 0.8,
      seed: 1111
    })
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔图片加载失败图标（底框与山水草图）：image fallback base。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1100,
      ...PENCIL_TOOTH,
      // 关键步骤：小尺寸图标适当抬高保留率，确保 60×48 缩小后铅笔线条依然清晰连贯。
      bias: -0.42
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(primaryDrawables)}
    ${serializeRoughIconPaths(sketchEcho, 0.55)}
  </g>`
  });
}

/**
 * 铅笔图片加载失败图标（裂痕层）：斜穿相框的锯齿铅笔裂纹与两道短碎痕。
 * @returns {string} SVG 文本。
 */
function pencilFallbackImageCrack() {
  /** 画布宽。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 锯齿主裂痕与枝杈碎痕。 */
  const crackDrawables = [
    generator.linearPath(
      [
        [43.5, 2.5],
        [37.5, 16],
        [43, 24.5],
        [31.5, 36.5],
        [35.5, 43.5],
        [32.5, 53.5]
      ],
      {
        stroke: INK,
        strokeWidth: 2.25,
        roughness: 1.15,
        bowing: 1.2,
        seed: 1121
      }
    ),
    generator.line(43, 24.5, 49.5, 21.5, {
      stroke: INK,
      strokeWidth: 1.45,
      roughness: 1,
      bowing: 1,
      seed: 1122
    }),
    generator.line(31.5, 36.5, 25, 39.2, {
      stroke: INK,
      strokeWidth: 1.45,
      roughness: 1,
      bowing: 1,
      seed: 1123
    })
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔图片加载失败图标（裂痕层）：image fallback crack。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1120,
      ...PENCIL_TOOTH,
      bias: -0.4
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(crackDrawables)}
  </g>`
  });
}

/**
 * 铅笔视频加载失败图标（底框层）：胶片卷边框（左右齿孔导轨）+ 中央播放三角，石墨颗粒质感。
 * 与图片山水画框完全区分，一目了然表达“视频加载失败”。
 * @returns {string} SVG 文本。
 */
function pencilFallbackVideoFrame() {
  /** 画布宽。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 胶片外框、左右齿孔导轨与中央播放三角。 */
  const primaryDrawables = [
    // 外框四边（轻微出头模拟铅笔起稿）
    generator.line(4.5, 8.8, 65.5, 8.2, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.1,
      bowing: 1.1,
      seed: 1201
    }),
    generator.line(62.5, 5.2, 63, 50.8, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.1,
      bowing: 1.1,
      seed: 1202
    }),
    generator.line(65.5, 47.4, 4.5, 47.8, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.1,
      bowing: 1.1,
      seed: 1203
    }),
    generator.line(7.6, 50.8, 7.2, 5.2, {
      stroke: INK,
      strokeWidth: 2,
      roughness: 1.1,
      bowing: 1.1,
      seed: 1204
    }),
    // 左侧与右侧胶片导轨内线
    generator.line(16.5, 9, 16.2, 47.2, {
      stroke: INK,
      strokeWidth: 1.5,
      roughness: 0.95,
      bowing: 0.9,
      seed: 1205
    }),
    generator.line(53.8, 8.8, 54.1, 47.2, {
      stroke: INK,
      strokeWidth: 1.5,
      roughness: 0.95,
      bowing: 0.9,
      seed: 1206
    }),
    // 左侧三枚胶片齿孔横线分隔（构成 3 个齿孔格）
    generator.line(7.5, 18.2, 16.4, 18.4, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1207
    }),
    generator.line(7.5, 28, 16.4, 27.8, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1208
    }),
    generator.line(7.5, 37.8, 16.4, 38, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1209
    }),
    // 右侧三枚胶片齿孔横线分隔
    generator.line(54, 18.2, 62.6, 18, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1210
    }),
    generator.line(54, 28, 62.6, 28.2, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1211
    }),
    generator.line(54, 37.8, 62.6, 37.6, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 0.8,
      seed: 1212
    }),
    // 中央手绘播放三角
    generator.polygon(
      [
        [29.5, 18.5],
        [45.5, 28],
        [29.5, 37.5]
      ],
      {
        stroke: INK,
        strokeWidth: 2,
        roughness: 1.1,
        bowing: 1.1,
        seed: 1213
      }
    )
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔视频加载失败图标（胶片帧与播放三角）：video fallback base。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1200,
      ...PENCIL_TOOTH,
      bias: -0.42
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(primaryDrawables)}
  </g>`
  });
}

/**
 * 铅笔视频加载失败图标（划断层）：斜穿胶片与播放三角的复笔铅笔斜杠，表达无法播放。
 * @returns {string} SVG 文本。
 */
function pencilFallbackVideoCrack() {
  /** 画布宽。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 双笔斜杠主笔触与轻复描，两端微探出胶片框外。 */
  const slashMain = [
    generator.line(13.5, 51, 56.5, 5, {
      stroke: INK,
      strokeWidth: 2.5,
      roughness: 1.15,
      bowing: 1.2,
      seed: 1221
    })
  ];
  /** 偏移轻复描，强化手绘铅笔斜划质感。 */
  const slashEcho = [
    generator.line(16.5, 51.8, 58.2, 7.2, {
      stroke: INK,
      strokeWidth: 1.35,
      roughness: 1.2,
      bowing: 1.1,
      seed: 1222
    })
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔视频加载失败图标（斜划禁播层）：video fallback slash。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1220,
      ...PENCIL_TOOTH,
      bias: -0.4
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(slashMain)}
    ${serializeRoughIconPaths(slashEcho, 0.65)}
  </g>`
  });
}

/**
 * 铅笔图表渲染失败图标（底框层）：手绘流程图主节点 + 左右分支节点与连接箭线（右支断开），石墨颗粒质感。
 * 与图片山水画框、视频胶片帧同属 70×56 双层铅笔失败图标体系，一眼识别为“图表渲染失败”。
 * @returns {string} SVG 文本。
 */
function pencilFallbackDiagramFrame() {
  /** 画布宽（与图片、视频失败图标 70×56 完全一致）。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 流程图三个手绘节点与连接分支主笔触。 */
  const primaryDrawables = [
    // 顶部主节点（略带手绘起稿出头感）
    generator.rectangle(21, 5.5, 28, 13.5, {
      stroke: INK,
      strokeWidth: 1.95,
      roughness: 1.15,
      bowing: 1.15,
      seed: 1301
    }),
    // 顶部节点内占位短横线（表达节点文案）
    generator.line(27.5, 12.2, 42.5, 12.1, {
      stroke: INK,
      strokeWidth: 1.35,
      roughness: 0.9,
      seed: 1302
    }),
    // 左下正常节点
    generator.rectangle(6.5, 36.5, 23, 13.5, {
      stroke: INK,
      strokeWidth: 1.9,
      roughness: 1.15,
      bowing: 1.15,
      seed: 1303
    }),
    // 左下节点内占位短横线
    generator.line(12.2, 43.3, 23.8, 43.1, {
      stroke: INK,
      strokeWidth: 1.3,
      roughness: 0.9,
      seed: 1304
    }),
    // 右下失败节点（棱角微歪的决策/结果框）
    generator.rectangle(41.5, 36.5, 22.5, 13.5, {
      stroke: INK,
      strokeWidth: 1.9,
      roughness: 1.2,
      bowing: 1.2,
      seed: 1305
    }),
    // 右下节点内占位短横线
    generator.line(47, 43.2, 58.2, 43.4, {
      stroke: INK,
      strokeWidth: 1.3,
      roughness: 0.9,
      seed: 1306
    }),
    // 顶部向下主干线 + 向左完好支线（接入左下节点）
    generator.linearPath(
      [
        [35, 19.2],
        [35, 26.8],
        [18, 26.8],
        [18, 35.8]
      ],
      {
        stroke: INK,
        strokeWidth: 1.75,
        roughness: 1.05,
        bowing: 1.1,
        seed: 1307
      }
    ),
    // 左支箭头小尖
    generator.linearPath(
      [
        [14.8, 32.2],
        [18, 36],
        [21.2, 32.2]
      ],
      {
        stroke: INK,
        strokeWidth: 1.55,
        roughness: 0.95,
        seed: 1308
      }
    ),
    // 向右支线前半段（到断裂处截停，留白给朱色断开裂痕）
    generator.line(35.2, 26.8, 43.2, 26.8, {
      stroke: INK,
      strokeWidth: 1.75,
      roughness: 1.05,
      seed: 1309
    }),
    // 右下节点入口残留箭头尖
    generator.linearPath(
      [
        [49.8, 32.6],
        [52.8, 36],
        [55.8, 32.6]
      ],
      {
        stroke: INK,
        strokeWidth: 1.55,
        roughness: 0.95,
        seed: 1310
      }
    )
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔图表渲染失败图标（流程图节点与断裂连线底框）：diagram fallback base。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1300,
      ...PENCIL_TOOTH,
      bias: -0.42
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(primaryDrawables)}
  </g>`
  });
}

/**
 * 铅笔图表渲染失败图标（断裂层）：右支连线断裂处的复笔朱色铅笔叉号与两道短碎裂火花。
 * @returns {string} SVG 文本。
 */
function pencilFallbackDiagramCrack() {
  /** 画布宽。 */
  const width = 70;
  /** 画布高。 */
  const height = 56;
  /** 主断叉笔触（醒目落在右侧断链处，兼顾 64×52 缩放清晰度）。 */
  const mainCross = [
    generator.line(44.2, 19.5, 58.6, 33.2, {
      stroke: INK,
      strokeWidth: 2.35,
      roughness: 1.15,
      bowing: 1.15,
      seed: 1321
    }),
    generator.line(58.4, 19.8, 44.5, 33.4, {
      stroke: INK,
      strokeWidth: 2.35,
      roughness: 1.15,
      bowing: 1.15,
      seed: 1322
    })
  ];
  /** 偏移轻复描与断线碎痕，呼应图片裂痕与视频斜杠的铅笔手绘质感。 */
  const echoStrokes = [
    generator.line(46.2, 20.6, 59.4, 32.2, {
      stroke: INK,
      strokeWidth: 1.25,
      roughness: 1.1,
      seed: 1323
    }),
    generator.line(56.6, 18.8, 43.4, 31.8, {
      stroke: INK,
      strokeWidth: 1.25,
      roughness: 1.1,
      seed: 1324
    }),
    // 断叉外侧两道小电火花短撇
    generator.line(59.8, 16.2, 63.8, 13.8, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 1,
      seed: 1325
    }),
    generator.line(61.2, 26.8, 65.4, 27.6, {
      stroke: INK,
      strokeWidth: 1.4,
      roughness: 1,
      seed: 1326
    })
  ];
  return renderSvg({
    width,
    height,
    note: "铅笔图表渲染失败图标（断裂叉痕层）：diagram fallback crack。",
    defs: textureFilter({
      id: "tooth",
      width,
      height,
      seed: 1320,
      ...PENCIL_TOOTH,
      bias: -0.4
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(mainCross)}
    ${serializeRoughIconPaths(echoStrokes, 0.65)}
  </g>`
  });
}

/**
 * 铅笔复选框（40×40）：四条独立手绘边在角上微微出头，叠加轻复描与石墨颗粒滤镜，
 * 与 crayon-check.svg 共用 40×40 坐标系（勾选长笔从右上角自然甩出）。
 * @returns {string} SVG 文本。
 */
function pencilCheckbox() {
  /** 画布边长（px）。 */
  const size = 40;
  /** 四条带角部微出头的主笔触（上、右、下、左）。 */
  const primaryEdges = [
    [4.2, 6.8, 36.2, 5.8],
    [33.8, 4.0, 34.4, 36.2],
    [36.4, 33.8, 4.0, 34.6],
    [6.4, 36.4, 5.8, 4.0]
  ].map(([x1, y1, x2, y2], index) =>
    generator.line(x1, y1, x2, y2, {
      stroke: INK,
      strokeWidth: 2.35,
      roughness: 1.35,
      bowing: 1.7,
      maxRandomnessOffset: 1.15,
      disableMultiStroke: true,
      seed: 411 + index * 7
    })
  );
  /** 极轻的二次铅笔复描，强化手绘压感与微起笔错位。 */
  const echoEdges = [
    [6.8, 5.9, 34.5, 6.7],
    [34.7, 6.4, 33.4, 34.4],
    [34.2, 34.7, 6.6, 33.7],
    [5.5, 34.2, 6.7, 6.2]
  ].map(([x1, y1, x2, y2], index) =>
    generator.line(x1, y1, x2, y2, {
      stroke: INK,
      strokeWidth: 1.25,
      roughness: 1.6,
      bowing: 1.9,
      maxRandomnessOffset: 1.25,
      disableMultiStroke: true,
      seed: 451 + index * 11
    })
  );
  return renderSvg({
    width: size,
    height: size,
    note: "铅笔复选框：四笔微出头方框 + 石墨颗粒（任务列表 checkbox）。",
    defs: textureFilter({
      id: "tooth",
      width: size,
      height: size,
      seed: 413,
      ...PENCIL_TOOTH,
      bias: -0.45
    }),
    body: `<g filter="url(#tooth)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
    ${serializeRoughIconPaths(primaryEdges)}
    ${serializeRoughIconPaths(echoEdges, 0.48)}
  </g>`
  });
}

/**
 * 纸纹：稀疏纤维斑点 + 极淡的长纤维，平铺于纸面之上。
 * @returns {string} SVG 文本。
 */
function paperGrain() {
  /** 平铺单元边长：加大单元，降低重复感。 */
  const size = 240;
  /** 斑点：只保留噪声峰值。 */
  const specks = textureFilter({
    id: "specks",
    width: size,
    height: size,
    seed: 701,
    frequency: "0.6",
    octaves: 3,
    gain: 12,
    bias: -8.8
  });
  /** 长纤维：横向拉长的低频噪声。 */
  const fibers = textureFilter({
    id: "fibers",
    width: size,
    height: size,
    seed: 702,
    frequency: "0.0125 0.3",
    octaves: 2,
    gain: 9,
    bias: -6.9
  });
  return renderSvg({
    width: size,
    height: size,
    note: "纸纹：画纸纤维与斑点。",
    defs: `${specks}\n    ${fibers}`,
    body: `<rect width="${size}" height="${size}" fill="${INK}" filter="url(#specks)" />
  <rect width="${size}" height="${size}" fill="${INK}" filter="url(#fibers)" opacity="0.3" />`
  });
}

/** 资产清单：文件名 → 生成函数。 */
const ASSETS = {
  "pencil-line-horizontal": () => pencilLine("horizontal"),
  "pencil-line-vertical": () => pencilLine("vertical"),
  "pencil-corner-tl": () =>
    pencilCorner({
      corner: "tl",
      mirrorX: false,
      mirrorY: false,
      arcRadius: 9.8,
      primarySeed: 211,
      secondarySeed: 311,
      toothSeed: 17
    }),
  "pencil-corner-tr": () =>
    pencilCorner({
      corner: "tr",
      mirrorX: true,
      mirrorY: false,
      arcRadius: 10.4,
      primarySeed: 223,
      secondarySeed: 317,
      toothSeed: 19
    }),
  "pencil-corner-br": () =>
    pencilCorner({
      corner: "br",
      mirrorX: true,
      mirrorY: true,
      arcRadius: 9.5,
      primarySeed: 227,
      secondarySeed: 331,
      toothSeed: 23
    }),
  "pencil-corner-bl": () =>
    pencilCorner({
      corner: "bl",
      mirrorX: false,
      mirrorY: true,
      arcRadius: 10.1,
      primarySeed: 229,
      secondarySeed: 337,
      toothSeed: 29
    }),
  "pencil-strike-horizontal": pencilStrike,
  "pencil-dash-horizontal": () => pencilDash("horizontal"),
  "pencil-dash-vertical": () => pencilDash("vertical"),
  "pencil-divider": pencilDivider,
  "pencil-ring": pencilRing,
  "pencil-hatch": pencilHatch,
  "pencil-trim-corner": pencilTrimCorner,
  "pencil-checkbox": pencilCheckbox,
  "pencil-fallback-image-frame": pencilFallbackImageFrame,
  "pencil-fallback-image-crack": pencilFallbackImageCrack,
  "pencil-fallback-video-frame": pencilFallbackVideoFrame,
  "pencil-fallback-video-crack": pencilFallbackVideoCrack,
  "pencil-fallback-diagram-frame": pencilFallbackDiagramFrame,
  "pencil-fallback-diagram-crack": pencilFallbackDiagramCrack,
  "crayon-line-horizontal": () => crayonLine("horizontal"),
  "crayon-line-vertical": () => crayonLine("vertical"),
  "crayon-scrollbar-horizontal-light": () => crayonScrollbar("horizontal", "light"),
  "crayon-scrollbar-vertical-light": () => crayonScrollbar("vertical", "light"),
  "crayon-scrollbar-horizontal-dark": () => crayonScrollbar("horizontal", "dark"),
  "crayon-scrollbar-vertical-dark": () => crayonScrollbar("vertical", "dark"),
  "crayon-stroke": crayonStroke,
  "crayon-band-horizontal": crayonBand,
  "crayon-fill": crayonFill,
  "crayon-bar-vertical": crayonBarVertical,
  "crayon-dot": crayonDot,
  "crayon-heading-sparks": crayonHeadingSparks,
  "crayon-check": crayonCheck,
  "pen-icon-copy": penIconCopy,
  "paper-grain": paperGrain
};

for (const [name, render] of Object.entries(ASSETS)) {
  /** 输出路径：src/assets/<name>.svg */
  const output = new URL(`${name}.svg`, outputDirectory);
  writeFileSync(output, render(), "utf8");
  console.log(`[generate-brush-assets] ${fileURLToPath(output)}`);
}
