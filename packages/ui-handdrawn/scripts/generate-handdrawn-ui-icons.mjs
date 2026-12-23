#!/usr/bin/env node
/**
 * 使用 Rough.js 离线生成全部 UI 控件与文档站首页的手绘钢笔单色图标（23 个 SVG）。
 *
 * - 统一 40×40 画布，缩小至 16px ~ 20px 时依然保有清晰的钢笔手绘颤动与复笔感；
 * - 产物全部为单色 SVG（#000），CSS 侧以 mask-image 引用、background-color: currentColor 着色；
 * - 固定随机种子，重复执行产物完全一致。
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import rough from "roughjs";

/** 相对于脚本定位资产目录，不依赖调用时的工作目录。 */
const outputDirectory = new URL("../src/assets/", import.meta.url);
/** Rough.js 路径生成器。 */
const generator = rough.generator();
/** 单色 mask 资产统一用不透明黑，实际颜色由消费场景 CSS 注入。 */
const INK = "#000";
/** 统一图标画布边长（px），与 pen-icon-copy.svg 保持一致。 */
const SIZE = 40;

/**
 * 数值精简到两位小数，减小 SVG 体积。
 * @param {number} value 原始浮点值。
 * @returns {number} 精简后的数值。
 */
function round(value) {
  return Number(value.toFixed(2));
}

/**
 * 压缩路径中的小数位。
 * @param {string} pathData 原始 path d。
 * @returns {string} 压缩后的 path d。
 */
function compactPath(pathData) {
  return pathData.replace(/-?\d+\.\d+/g, (number) => String(round(Number(number))));
}

/**
 * 生成默认手绘钢笔描边选项，确保 16~20px 小图标清晰可辨且具手绘感。
 * @param {number} seed 确定性随机种子。
 * @param {object} [overrides] 可选覆盖参数。
 * @returns {import("roughjs/bin/core").Options} Rough.js 绘制选项。
 */
function penOptions(seed, overrides = {}) {
  return {
    stroke: INK,
    strokeWidth: 3.0,
    roughness: 1.2,
    bowing: 1.35,
    maxRandomnessOffset: 1.25,
    seed,
    ...overrides
  };
}

/**
 * 把一组 Rough.js 图形序列化为完整单色 SVG 文本。
 * @param {string} note 资产用途注释。
 * @param {import("roughjs/bin/core").Drawable[]} drawables Rough.js 图形集合。
 * @returns {string} SVG 文件文本。
 */
function renderIconSvg(note, drawables) {
  /** 序列化后的 path 列表。 */
  const paths = drawables
    .flatMap((drawable) => generator.toPaths(drawable))
    .map(({ d, stroke, strokeWidth, fill }) => {
      /** 填充属性：仅实心点等显式填充图形保留 fill。 */
      const fillAttr = fill && fill !== "none" ? ` fill="${fill}"` : ' fill="none"';
      /** 描边属性。 */
      const strokeAttr =
        stroke && stroke !== "none"
          ? ` stroke="${stroke}" stroke-width="${round(strokeWidth ?? 3)}"`
          : ' stroke="none"';
      return `    <path d="${compactPath(d)}"${strokeAttr}${fillAttr} />`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <!-- ${note} 由 scripts/generate-handdrawn-ui-icons.mjs 生成，单色 mask 资产，颜色由 CSS 注入。 -->
  <g stroke-linecap="round" stroke-linejoin="round">
${paths}
  </g>
</svg>
`;
}

/** 全部 23 个手绘 UI 图标定义（文件名 → 说明与 Rough.js 图形集合）。 */
const ICONS = {
  // ─── 工具栏图标（13 个，另 2 个下拉选中勾复用 crayon-check.svg） ───
  "pen-icon-toc": {
    note: "手绘目录图标（收起态）：三道不等长手绘横线。",
    shapes: () => [
      generator.line(7, 11, 33, 11, penOptions(2001)),
      generator.line(7, 20, 25, 20, penOptions(2002)),
      generator.line(7, 29, 29, 29, penOptions(2003))
    ]
  },
  "pen-icon-toc-open": {
    note: "手绘目录图标（展开态）：三道横线 + 右侧左指收起折角箭头。",
    shapes: () => [
      generator.line(6, 11, 33, 11, penOptions(2011)),
      generator.line(6, 20, 20, 20, penOptions(2012)),
      generator.line(6, 29, 28, 29, penOptions(2013)),
      generator.linearPath(
        [
          [34, 15],
          [27, 20],
          [34, 25]
        ],
        penOptions(2014)
      )
    ]
  },
  "pen-icon-more": {
    note: "手绘更多图标：三枚手绘实心墨点。",
    shapes: () => [
      generator.circle(
        9,
        20,
        6.2,
        penOptions(2021, { fill: INK, fillStyle: "solid", strokeWidth: 2 })
      ),
      generator.circle(
        20,
        20,
        6.2,
        penOptions(2022, { fill: INK, fillStyle: "solid", strokeWidth: 2 })
      ),
      generator.circle(
        31,
        20,
        6.2,
        penOptions(2023, { fill: INK, fillStyle: "solid", strokeWidth: 2 })
      )
    ]
  },
  "pen-icon-back-top": {
    note: "手绘回到顶部图标：顶横线 + 向上箭头。",
    shapes: () => [
      generator.line(9, 8.5, 31, 8.5, penOptions(2031)),
      generator.line(20, 32, 20, 14, penOptions(2032)),
      generator.linearPath(
        [
          [11.5, 22],
          [20, 13.5],
          [28.5, 22]
        ],
        penOptions(2033)
      )
    ]
  },
  "pen-icon-export-pdf": {
    note: "手绘导出 PDF 图标：折角文档 + 向下下载箭头。",
    shapes: () => [
      generator.polygon(
        [
          [9, 6],
          [23, 6],
          [31, 14],
          [31, 34],
          [9, 34]
        ],
        penOptions(2041, { strokeWidth: 2.8 })
      ),
      generator.linearPath(
        [
          [23, 6.5],
          [23, 14.5],
          [30.5, 14.5]
        ],
        penOptions(2042, { strokeWidth: 2.5 })
      ),
      generator.line(20, 18, 20, 28.5, penOptions(2043, { strokeWidth: 2.7 })),
      generator.linearPath(
        [
          [15.5, 24.5],
          [20, 29],
          [24.5, 24.5]
        ],
        penOptions(2044, { strokeWidth: 2.7 })
      )
    ]
  },
  "pen-icon-width": {
    note: "手绘页面宽度图标：左右边栏竖线 + 水平双向展开箭头。",
    shapes: () => [
      generator.line(6.5, 11, 6.5, 29, penOptions(2051)),
      generator.line(33.5, 11, 33.5, 29, penOptions(2052)),
      generator.line(11.5, 20, 28.5, 20, penOptions(2053, { strokeWidth: 2.6 })),
      generator.linearPath(
        [
          [16, 15],
          [10.5, 20],
          [16, 25]
        ],
        penOptions(2054, { strokeWidth: 2.7 })
      ),
      generator.linearPath(
        [
          [24, 15],
          [29.5, 20],
          [24, 25]
        ],
        penOptions(2055, { strokeWidth: 2.7 })
      )
    ]
  },
  "pen-icon-density": {
    note: "手绘紧凑程度图标：左侧上下间距箭头 + 右侧三道段落横线。",
    shapes: () => [
      generator.line(9, 10, 9, 30, penOptions(2061, { strokeWidth: 2.6 })),
      generator.linearPath(
        [
          [5, 14],
          [9, 9.5],
          [13, 14]
        ],
        penOptions(2062, { strokeWidth: 2.5 })
      ),
      generator.linearPath(
        [
          [5, 26],
          [9, 30.5],
          [13, 26]
        ],
        penOptions(2063, { strokeWidth: 2.5 })
      ),
      generator.line(18.5, 10.5, 34, 10.5, penOptions(2064)),
      generator.line(18.5, 20, 30, 20, penOptions(2065)),
      generator.line(18.5, 29.5, 34, 29.5, penOptions(2066))
    ]
  },
  "pen-icon-theme": {
    note: "手绘主题切换图标：明暗半圆圆环（左侧留白、右侧钢笔斜线排线填充）。",
    shapes: () => [
      generator.circle(20, 20, 27, penOptions(2067, { strokeWidth: 2.8 })),
      generator.line(20, 6.8, 20, 33.2, penOptions(2068, { strokeWidth: 2.5 })),
      generator.line(20.5, 13.5, 29.5, 10.5, penOptions(2069, { strokeWidth: 2.2 })),
      generator.line(20.5, 20, 32.5, 16.5, penOptions(2070, { strokeWidth: 2.2 })),
      generator.line(20.5, 26.5, 31.5, 23, penOptions(2066, { strokeWidth: 2.2 }))
    ]
  },
  "pen-icon-language": {
    note: "手绘语言切换图标：左侧「文」字笔触 + 右侧「A」字笔触。",
    shapes: () => [
      // 左侧「文」
      generator.line(13.5, 7, 13.5, 11, penOptions(2071, { strokeWidth: 2.8 })),
      generator.line(6, 11.5, 21.5, 11.5, penOptions(2072, { strokeWidth: 2.7 })),
      generator.curve(
        [
          [18, 12],
          [14.5, 21.5],
          [7.5, 28]
        ],
        penOptions(2073, { strokeWidth: 2.6 })
      ),
      generator.curve(
        [
          [9.5, 16.5],
          [14, 22],
          [20.5, 27]
        ],
        penOptions(2074, { strokeWidth: 2.6 })
      ),
      // 右侧「A」
      generator.linearPath(
        [
          [22.5, 32],
          [28.5, 15.5],
          [34.5, 32]
        ],
        penOptions(2075, { strokeWidth: 2.7 })
      ),
      generator.line(25, 26.5, 32, 26.5, penOptions(2076, { strokeWidth: 2.6 }))
    ]
  },
  "pen-icon-about": {
    note: "手绘关于图标：手绘圆圈 + 信息字母 i。",
    shapes: () => [
      generator.circle(20, 20, 28, penOptions(2081, { strokeWidth: 2.9 })),
      generator.line(20, 18.5, 20, 28.5, penOptions(2082, { strokeWidth: 3.0 })),
      generator.circle(
        20,
        12.8,
        3.2,
        penOptions(2083, { fill: INK, fillStyle: "solid", strokeWidth: 1.5 })
      )
    ]
  },
  "pen-icon-close": {
    note: "手绘关闭图标：两笔交错钢笔叉。",
    shapes: () => [
      generator.line(10, 10, 30, 30, penOptions(2091, { strokeWidth: 3.2 })),
      generator.line(30, 10, 10, 30, penOptions(2092, { strokeWidth: 3.2 }))
    ]
  },
  "pen-icon-minimize": {
    note: "手绘最小化菜单图标：右指收起箭头 + 右缘停靠竖线。",
    shapes: () => [
      generator.line(7.5, 20, 24.5, 20, penOptions(2095, { strokeWidth: 2.9 })),
      generator.linearPath(
        [
          [17.5, 13],
          [25, 20],
          [17.5, 27]
        ],
        penOptions(2096, { strokeWidth: 2.9 })
      ),
      generator.line(31.5, 9, 31.5, 31, penOptions(2097, { strokeWidth: 3.0 }))
    ]
  },
  "pen-icon-restore": {
    note: "手绘展开菜单图标：右缘停靠竖线 + 左指展开箭头。",
    shapes: () => [
      generator.line(25.5, 20, 8.5, 20, penOptions(2098, { strokeWidth: 2.9 })),
      generator.linearPath(
        [
          [15.5, 13],
          [8, 20],
          [15.5, 27]
        ],
        penOptions(2099, { strokeWidth: 2.9 })
      ),
      generator.line(31.5, 9, 31.5, 31, penOptions(2100, { strokeWidth: 3.0 }))
    ]
  },

  // ─── 媒体 / 图表查看器控件图标（4 个） ───
  "pen-icon-select-mode": {
    note: "手绘选择模式指针图标。",
    shapes: () => [
      generator.polygon(
        [
          [9.5, 6.5],
          [31, 21.5],
          [20.5, 23.5],
          [15, 33.5]
        ],
        penOptions(2101, { strokeWidth: 2.9 })
      )
    ]
  },
  "pen-icon-drag-mode": {
    note: "手绘拖拽模式手掌图标。",
    shapes: () => [
      // 手掌外轮廓与四指
      generator.curve(
        [
          [12.5, 21],
          [11, 26],
          [14.5, 32.5],
          [22.5, 34.5],
          [29.5, 31],
          [31.5, 23],
          [31.5, 14.5]
        ],
        penOptions(2111, { strokeWidth: 2.6 })
      ),
      // 大拇指
      generator.curve(
        [
          [12.5, 25],
          [7.5, 20.5],
          [9.5, 17.5],
          [13, 20]
        ],
        penOptions(2112, { strokeWidth: 2.5 })
      ),
      // 食指、中指、无名指、小指
      generator.curve(
        [
          [13, 21],
          [13, 11.5],
          [15.5, 10],
          [17.5, 11.5],
          [17.5, 18.5]
        ],
        penOptions(2113, { strokeWidth: 2.5 })
      ),
      generator.curve(
        [
          [17.5, 18],
          [17.8, 8.5],
          [20.2, 7.2],
          [22.5, 8.8],
          [22.5, 18.5]
        ],
        penOptions(2114, { strokeWidth: 2.5 })
      ),
      generator.curve(
        [
          [22.5, 18],
          [22.8, 10],
          [25.2, 8.8],
          [27.2, 10.5],
          [27.2, 19.5]
        ],
        penOptions(2115, { strokeWidth: 2.5 })
      ),
      generator.curve(
        [
          [27.2, 19],
          [27.6, 13.5],
          [29.8, 12.6],
          [31.5, 14.8]
        ],
        penOptions(2116, { strokeWidth: 2.5 })
      )
    ]
  },
  "pen-icon-reset-zoom": {
    note: "手绘重置缩放图标：环形回转箭头 + 中央数字 1。",
    shapes: () => [
      // 缺口圆环（约 300°）
      generator.arc(
        20.5,
        20.5,
        26,
        26,
        -Math.PI * 0.72,
        Math.PI * 0.88,
        false,
        penOptions(2121, { strokeWidth: 2.8 })
      ),
      // 左上回转箭头
      generator.linearPath(
        [
          [6.5, 8.5],
          [7.5, 15.5],
          [14.5, 14.5]
        ],
        penOptions(2122, { strokeWidth: 2.7 })
      ),
      // 中央 1:1 的数字 1
      generator.line(20.5, 14.5, 20.5, 26.5, penOptions(2123, { strokeWidth: 2.7 })),
      generator.line(17.5, 17.5, 20.5, 14.5, penOptions(2124, { strokeWidth: 2.5 }))
    ]
  },
  "pen-icon-fullscreen": {
    note: "手绘全屏展开图标：四角外扩括号。",
    shapes: () => [
      generator.linearPath(
        [
          [7, 15.5],
          [7, 7],
          [15.5, 7]
        ],
        penOptions(2131)
      ),
      generator.linearPath(
        [
          [24.5, 7],
          [33, 7],
          [33, 15.5]
        ],
        penOptions(2132)
      ),
      generator.linearPath(
        [
          [33, 24.5],
          [33, 33],
          [24.5, 33]
        ],
        penOptions(2133)
      ),
      generator.linearPath(
        [
          [15.5, 33],
          [7, 33],
          [7, 24.5]
        ],
        penOptions(2134)
      )
    ]
  },

  // ─── 文档站首页图标（6 个） ───
  "pen-icon-chrome": {
    note: "手绘 Chrome 商店徽标：双环与三条切线。",
    shapes: () => [
      generator.circle(20, 20, 30, penOptions(2201, { strokeWidth: 2.8 })),
      generator.circle(20, 20, 12.5, penOptions(2202, { strokeWidth: 2.8 })),
      generator.line(20, 13.8, 34, 13.8, penOptions(2203, { strokeWidth: 2.7 })),
      generator.line(14.5, 23.2, 7.5, 11.2, penOptions(2204, { strokeWidth: 2.7 })),
      generator.line(25.5, 23.2, 18.5, 34.8, penOptions(2205, { strokeWidth: 2.7 }))
    ]
  },
  "pen-icon-vscode": {
    note: "手绘 VS Code 商店徽标：手绘丝带折线。",
    shapes: () => [
      generator.polygon(
        [
          [27.5, 6],
          [34.5, 9.8],
          [34.5, 30.2],
          [27.5, 34],
          [13.5, 23],
          [7.5, 27.5],
          [5.2, 25.2],
          [10.8, 20],
          [5.2, 14.8],
          [7.5, 12.5],
          [13.5, 17]
        ],
        penOptions(2211, { strokeWidth: 2.6 })
      ),
      generator.polygon(
        [
          [27.5, 14],
          [27.5, 26],
          [19.8, 20]
        ],
        penOptions(2212, { strokeWidth: 2.4 })
      )
    ]
  },
  "pen-icon-highlight-themes": {
    note: "手绘首页亮点图标（暖纸与夜读）：新月与手绘小星芒。",
    shapes: () => [
      generator.curve(
        [
          [21, 7],
          [11.5, 9.5],
          [7.5, 19.5],
          [12, 29.5],
          [22.5, 33],
          [32, 27.5],
          [24, 26],
          [19, 19],
          [21, 7]
        ],
        penOptions(2221, { strokeWidth: 2.8 })
      ),
      generator.line(29, 8.5, 29, 15.5, penOptions(2222, { strokeWidth: 2.6 })),
      generator.line(25.5, 12, 32.5, 12, penOptions(2223, { strokeWidth: 2.6 }))
    ]
  },
  "pen-icon-highlight-visuals": {
    note: "手绘首页亮点图标（代码、图表与公式）：手绘流程图节点与连线。",
    shapes: () => [
      generator.rectangle(5.5, 9, 10.5, 9, penOptions(2231, { strokeWidth: 2.6 })),
      generator.rectangle(24.5, 7, 10, 9, penOptions(2232, { strokeWidth: 2.6 })),
      generator.rectangle(24.5, 24.5, 10, 9, penOptions(2233, { strokeWidth: 2.6 })),
      generator.linearPath(
        [
          [16, 13.5],
          [20.5, 13.5],
          [20.5, 11.5],
          [24.5, 11.5]
        ],
        penOptions(2234, { strokeWidth: 2.5 })
      ),
      generator.linearPath(
        [
          [20.5, 13.5],
          [20.5, 29],
          [24.5, 29]
        ],
        penOptions(2235, { strokeWidth: 2.5 })
      )
    ]
  },
  "pen-icon-highlight-reading": {
    note: "手绘首页亮点图标（目录导览与 PDF）：三道目录横线与书签竖笔。",
    shapes: () => [
      generator.line(7, 10.5, 33, 10.5, penOptions(2241)),
      generator.line(7, 20, 24.5, 20, penOptions(2242)),
      generator.line(7, 29.5, 29.5, 29.5, penOptions(2243)),
      generator.line(30.5, 18.5, 30.5, 29.5, penOptions(2244))
    ]
  },
  "pen-icon-highlight-everywhere": {
    note: "手绘首页亮点图标（浏览器 & VS Code）：手绘显示器与底座。",
    shapes: () => [
      generator.rectangle(6.5, 8.5, 27, 18.5, penOptions(2251, { strokeWidth: 2.8 })),
      generator.line(20, 27, 20, 32.5, penOptions(2252, { strokeWidth: 2.8 })),
      generator.line(14, 32.5, 26, 32.5, penOptions(2253, { strokeWidth: 2.8 }))
    ]
  }
};

for (const [name, definition] of Object.entries(ICONS)) {
  /** 输出路径：src/assets/<name>.svg */
  const output = new URL(`${name}.svg`, outputDirectory);
  writeFileSync(output, renderIconSvg(definition.note, definition.shapes()), "utf8");
  console.log(`[generate-handdrawn-ui-icons] ${fileURLToPath(output)}`);
}
