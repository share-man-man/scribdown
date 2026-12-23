// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import {
  applyMermaidPencilRoundedNodes,
  detectSharpRoughRectangleBounds
} from "./mermaid-pencil-nodes";

describe("applyMermaidPencilRoundedNodes", () => {
  it("detects sharp Rough.js rectangle nodes and rejects diamonds", () => {
    // 模拟 Rough.js 为 [-80, -25] 到 [80, 25] 绘制的尖角矩形路径（四边贴合四角）。
    const rectPath =
      "M-80.2 -25.1 C-20 -24.8, 20 -25.2, 80.1 -24.9 " +
      "M80.3 -25.2 C79.8 -5, 80.1 10, 79.9 25.1 " +
      "M80.2 24.9 C20 25.2, -20 24.8, -80.1 25.2 " +
      "M-79.8 25.1 C-80.2 5, -79.9 -10, -80.1 -24.8";
    // 模拟菱形路径（顶点在四边中点，四角空白）。
    const diamondPath =
      "M0 -40 C20 -20, 40 -10, 60 0 " +
      "M60 0 C40 10, 20 20, 0 40 " +
      "M0 40 C-20 20, -40 10, -60 0 " +
      "M-60 0 C-40 -10, -20 -20, 0 -40";

    // 尖角矩形应被准确识别并返回包围盒。
    const bounds = detectSharpRoughRectangleBounds(rectPath);
    expect(bounds).toBeDefined();
    expect(bounds!.width).toBeGreaterThan(150);
    expect(bounds!.height).toBeGreaterThan(45);

    // 菱形不应被误判为矩形。
    expect(detectSharpRoughRectangleBounds(diamondPath)).toBeUndefined();
  });

  it("replaces flowchart sharp rectangles and sequence actors with pencil rounded borders while leaving text untouched", () => {
    // 构造包含尖角矩形节点、菱形节点与时序图 actor 的最小 Mermaid SVG。
    const container = document.createElement("div");
    container.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200">
        <g class="rough-node default" id="node-rect">
          <g class="basic label-container">
            <path d="M-80 -25 L80 25" stroke="#e4ddcc" fill="none"></path>
            <path d="M-80 -25 C-20 -25, 20 -25, 80 -25 M80 -25 C80 -5, 80 5, 80 25 M80 25 C20 25, -20 25, -80 25 M-80 25 C-80 5, -80 -5, -80 -25" stroke="#9a907e" fill="none"></path>
          </g>
          <g class="label"><text>Rect Node</text></g>
        </g>
        <g class="rough-node default" id="node-diamond">
          <g class="basic label-container">
            <path d="M0 -30 L50 0 L0 30 L-50 0 Z" stroke="#e4ddcc" fill="none"></path>
            <path d="M0 -30 C16 -20, 34 -10, 50 0 M50 0 C34 10, 16 20, 0 30 M0 30 C-16 20, -34 10, -50 0 M-50 0 C-34 -10, -16 -20, 0 -30" stroke="#9a907e" fill="none"></path>
          </g>
          <g class="label"><text>Diamond</text></g>
        </g>
        <g>
          <rect x="20" y="100" width="120" height="50" rx="3" ry="3" class="actor" name="User" fill="#eaeaea" stroke="#666"></rect>
          <text x="80" y="125">User</text>
        </g>
      </svg>
    `;
    // 根 SVG 元素。
    const svg = container.querySelector<SVGSVGElement>("svg")!;

    applyMermaidPencilRoundedNodes(svg, "mermaid-test-1", 42, {
      nodeBackground: "#e4ddcc",
      clusterBackground: "#f1ecdf",
      pencilBorderColor: "#9a907e"
    });

    // 应注入石墨颗粒滤镜。
    expect(svg.querySelector("defs filter#mermaid-test-1-pencil-tooth")).not.toBeNull();

    // 矩形节点应转换为圆角背景 rect + 双笔铅笔边框。
    const rectNodeContainer = svg.querySelector("#node-rect > .basic.label-container")!;
    const bgRect = rectNodeContainer.querySelector("rect")!;
    expect(bgRect).not.toBeNull();
    expect(Number(bgRect.getAttribute("rx"))).toBeGreaterThanOrEqual(8);
    expect(bgRect.style.stroke).toBe("none");
    const rectPencilPaths = rectNodeContainer.querySelectorAll(
      ".scribdown-mermaid-pencil-border path"
    );
    expect(rectPencilPaths).toHaveLength(2);
    expect(rectPencilPaths[0].getAttribute("filter")).toBe("url(#mermaid-test-1-pencil-tooth)");

    // 菱形节点应保留原有路径，不被替换为 rect，仅叠加铅笔滤镜。
    const diamondContainer = svg.querySelector("#node-diamond > .basic.label-container")!;
    expect(diamondContainer.querySelector("rect")).toBeNull();
    const diamondPaths = diamondContainer.querySelectorAll("path");
    expect(diamondPaths).toHaveLength(2);
    expect(diamondPaths[1].getAttribute("filter")).toBe("url(#mermaid-test-1-pencil-tooth)");

    // 时序图 actor 应改为圆角无直边描边，并紧随双笔铅笔圆角边框。
    const actorRect = svg.querySelector<SVGRectElement>("rect.actor")!;
    expect(Number(actorRect.getAttribute("rx"))).toBeGreaterThanOrEqual(8);
    expect(actorRect.style.stroke).toBe("none");
    expect(
      actorRect.nextElementSibling?.classList.contains("scribdown-mermaid-pencil-border")
    ).toBe(true);

    // 文字节点不得挂载滤镜，保持清晰。
    for (const label of Array.from(svg.querySelectorAll("g.label, text"))) {
      expect(label.getAttribute("filter")).toBeNull();
    }
  });

  it("scales pencil strokes for wide sequence diagrams and converts straight lifelines/messages to organic paths", () => {
    // 构造模拟 1534px 宽的时序图 SVG，验证宽图缩放补偿与直线手绘化。
    const container = document.createElement("div");
    container.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -10 1534.5 875">
        <g>
          <rect x="20" y="0" width="150" height="65" rx="3" ry="3" class="actor actor-top" name="User" fill="#eaeaea" stroke="#666"></rect>
          <text x="95" y="32">User</text>
        </g>
        <line id="actor0" x1="95" y1="65" x2="95" y2="789" class="actor-line" stroke-width="0.5px" stroke="#999"></line>
        <line x1="95" y1="120" x2="295" y2="120" class="messageLine0" stroke-width="2" marker-end="url(#arrow)"></line>
        <path d="M 95,200 C 155,190 155,230 95,220" class="messageLine0" stroke-width="2"></path>
      </svg>
    `;
    // 根 SVG 元素。
    const svg = container.querySelector<SVGSVGElement>("svg")!;

    applyMermaidPencilRoundedNodes(svg, "seq-test-1", 7, {
      nodeBackground: "#e4ddcc",
      clusterBackground: "#f1ecdf",
      pencilBorderColor: "#9a907e"
    });

    // 宽图颗粒频率应按缩放系数降低，避免缩小时混叠消失。
    const turbulence = svg.querySelector("feTurbulence")!;
    expect(Number(turbulence.getAttribute("baseFrequency"))).toBeLessThan(0.6);

    // 参与者圆角与描边宽度应随宽图自适应放大。
    const actorRect = svg.querySelector<SVGRectElement>("rect.actor")!;
    expect(Number(actorRect.getAttribute("rx"))).toBeGreaterThan(13);
    const borderPath = svg.querySelector<SVGPathElement>(".scribdown-mermaid-pencil-border path")!;
    expect(Number(borderPath.getAttribute("stroke-width"))).toBeGreaterThan(2.2);

    // 应同时注入防水平箭头裁切的 userSpaceOnUse 线滤镜。
    const lineFilter = svg.querySelector("defs filter#seq-test-1-pencil-line-tooth")!;
    expect(lineFilter).not.toBeNull();
    expect(lineFilter.getAttribute("filterUnits")).toBe("userSpaceOnUse");

    // 原生直线生命线与消息线应转换为带 userSpaceOnUse 线滤镜的平滑 path，并保留 marker-end。
    expect(svg.querySelectorAll("line")).toHaveLength(0);
    const lifePath = svg.querySelector<SVGPathElement>("path.actor-line")!;
    expect(lifePath).not.toBeNull();
    expect(lifePath.getAttribute("d")).toContain("C");
    expect(lifePath.getAttribute("filter")).toBe("url(#seq-test-1-pencil-line-tooth)");

    const msgPaths = svg.querySelectorAll<SVGPathElement>("path.messageLine0");
    expect(msgPaths).toHaveLength(2);
    expect(msgPaths[0].getAttribute("marker-end")).toBe("url(#arrow)");
    expect(msgPaths[1].getAttribute("filter")).toBe("url(#seq-test-1-pencil-line-tooth)");
  });

  it("upgrades flowchart connector edges with userSpaceOnUse pencil tooth filter, height scaling, and retrace stroke", () => {
    // 构造超高流程图 SVG（645×1358），验证高度缩放补偿与连线铅笔复描。
    const container = document.createElement("div");
    container.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 645 1358">
        <g class="edgePaths">
          <path id="L_A_B_0" class="edge-thickness-normal edge-pattern-solid flowchart-link" d="M329 65 L329 172" marker-end="url(#pointEnd)"></path>
          <path id="L_B_C_0" class="edge-thickness-normal edge-pattern-dotted flowchart-link" stroke-dasharray="2" d="M329 220 L329 310" marker-end="url(#pointEnd)"></path>
        </g>
      </svg>
    `;
    // 根 SVG 元素。
    const svg = container.querySelector<SVGSVGElement>("svg")!;

    applyMermaidPencilRoundedNodes(svg, "flow-edge-1", 19, {
      nodeBackground: "#e4ddcc",
      clusterBackground: "#f1ecdf",
      pencilBorderColor: "#9a907e"
    });

    // 超高图同样应触发缩放补偿（降低颗粒频率，放宽主笔线宽）。
    const lineFilter = svg.querySelector("defs filter#flow-edge-1-pencil-line-tooth")!;
    expect(lineFilter).not.toBeNull();
    expect(
      Number(lineFilter.querySelector("feTurbulence")!.getAttribute("baseFrequency"))
    ).toBeLessThan(0.6);

    // 实线连线应附加防裁切铅笔滤镜并生成一条无箭头的轻复描路径。
    const solidEdge = svg.querySelector<SVGPathElement>("#L_A_B_0")!;
    expect(solidEdge.getAttribute("filter")).toBe("url(#flow-edge-1-pencil-line-tooth)");
    expect(solidEdge.getAttribute("marker-end")).toBe("url(#pointEnd)");
    expect(Number.parseFloat(solidEdge.style.strokeWidth)).toBeGreaterThan(2);

    const retraceEdges = svg.querySelectorAll<SVGPathElement>(
      ".scribdown-mermaid-pencil-edge-retrace"
    );
    expect(retraceEdges).toHaveLength(1);
    expect(retraceEdges[0].getAttribute("marker-end")).toBeNull();
    expect(retraceEdges[0].getAttribute("filter")).toBe("url(#flow-edge-1-pencil-line-tooth)");

    // 虚线连线应获得铅笔滤镜但不叠复描（避免糊掉虚线间隔）。
    const dottedEdge = svg.querySelector<SVGPathElement>("#L_B_C_0")!;
    expect(dottedEdge.getAttribute("filter")).toBe("url(#flow-edge-1-pencil-line-tooth)");
  });
});
