/* global document, requestAnimationFrame */
/**
 * 自动化录制 Scribdown 浏览器插件的功能演示视频（MP4）与动图（GIF）。
 *
 * 工作流：
 * 1. 复用浏览器扩展构建产物（apps/browser-extension/.output/chrome-mv3）与共享 fixture 文档，注入 chrome-shim 与 seed；
 * 2. 拉起临时静态服务器与无头 Playwright Chromium，按分镜执行真实目录跳转、代码复制、Mermaid 全屏缩放、密度调节与暗色切换；
 * 3. 通过 CDP Page.startScreencast 录制无损 PNG 帧序列并按时间戳采样；
 * 4. 输出高清 MP4（优先 ffmpeg，macOS 自动回退 AVFoundation Swift 编码器）与轻量 GIF（优先 ffmpeg，回退 ImageMagick）。
 *
 * 用法：
 *   mise exec -- pnpm run demo:record
 *   mise exec -- node scripts/record-readme-demo.mjs --locale=zh-CN
 *   mise exec -- node scripts/record-readme-demo.mjs --doc=path/to/custom.md --no-captions
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  createReadStream,
  existsSync,
  linkSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

import {
  CALLOUT_CLASS_NAME,
  CODE_BLOCK_CLASS_NAME,
  CODE_BLOCK_COPY_CLASS_NAME,
  DEFAULT_LOCALE,
  LocaleType,
  MERMAID_FIGURE_LOADED_CLASS_NAME,
  MERMAID_FULLSCREEN_BUTTON_CLASS_NAME,
  MERMAID_VIEWER_CLOSE_BUTTON_CLASS_NAME,
  MERMAID_VIEWER_DIALOG_CLASS_NAME,
  SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME,
  TOC_LINK_CLASS_NAME
} from "../packages/shared/dist/index.js";

/** 当前脚本所在目录。 */
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
/** 仓库根目录。 */
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
/** 浏览器扩展构建产物目录。 */
const EXTENSION_BUILD_DIR = resolve(REPO_ROOT, "apps/browser-extension/.output/chrome-mv3");
/** 默认演示录制输出目录（落在 .gitignore 忽略路径内）。 */
const DEFAULT_OUT_DIR = resolve(REPO_ROOT, "apps/browser-extension/.output/readme-demo");
/** 共享语法预览 fixture 目录。 */
const FIXTURES_DIR = resolve(REPO_ROOT, "apps/docs/public/fixtures");
/** store-assets 提供的 chrome.* 运行时垫片路径。 */
const CHROME_SHIM_PATH = resolve(REPO_ROOT, ".agents/skills/store-assets/assets/chrome-shim.js");
/** 演示页面使用的种子脚本路径。 */
const SEED_SCRIPT_PATH = resolve(REPO_ROOT, ".store-assets/seed.js");
/** macOS 原生 MP4 Swift 编码器脚本路径。 */
const SWIFT_MP4_ENCODER_PATH = resolve(SCRIPT_DIR, "readme-demo/encode-mp4.swift");

/** 录制视口宽度（px）。 */
const VIEWPORT_WIDTH = 1280;
/** 录制视口高度（px）。 */
const VIEWPORT_HEIGHT = 800;
/** 默认 MP4 输出帧率。 */
const DEFAULT_MP4_FPS = 24;
/** 默认 GIF 输出帧率。 */
const DEFAULT_GIF_FPS = 10;
/** 默认 GIF 缩放宽度（px）。 */
const DEFAULT_GIF_WIDTH = 840;
/** GIF 调色板最大颜色数（平衡手绘纸感色彩与文件体积）。 */
const GIF_MAX_COLORS = 96;
/** 默认演示语言（复用 @scribdown/shared 的默认英文兜底语言）。 */
const DEFAULT_DEMO_LOCALE = DEFAULT_LOCALE;
/** 虚拟鼠标叠加层 DOM ID。 */
const DEMO_CURSOR_ID = "scribdown-demo-cursor";
/** 虚拟鼠标点击波纹 DOM ID。 */
const DEMO_RIPPLE_ID = "scribdown-demo-ripple";
/** 底部场景说明胶囊 DOM ID。 */
const DEMO_CAPTION_ID = "scribdown-demo-caption";

/** 按语言映射的共享 fixture Markdown 路径。 */
const FIXTURE_BY_LOCALE = {
  [LocaleType.English]: resolve(FIXTURES_DIR, "markdown-fixture.en.md"),
  [LocaleType.SimplifiedChinese]: resolve(FIXTURES_DIR, "markdown-fixture.md")
};

/** 静态文件扩展名对应的 Content-Type 映射。 */
const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8"
};

/** 按语言区分的底部场景说明文案。 */
const SCENE_CAPTIONS = {
  [LocaleType.English]: {
    handdrawn: "Manuscript Paper Aesthetic · Frontmatter · Inline TOC",
    toc: "Collapsible Multi-level TOC · Scrollspy Navigation",
    code: "Shiki Syntax Highlighting · Line Numbers · One-click Copy",
    mermaid: "Inline Hand-drawn Mermaid Diagrams",
    mermaidFullscreen: "Fullscreen Diagram Viewer · Crisp Vector Zoom",
    calloutsAndLayout: "Rich Callouts · Live Reading Density & Theme Controls",
    darkMode: "Moonlit Forest Dark Mode · One-Click Theme Switching"
  },
  [LocaleType.SimplifiedChinese]: {
    handdrawn: "手稿宣纸质感 · 元数据卡片 · 行内目录",
    toc: "多级可折叠目录侧栏 · 章节联动跳转",
    code: "Shiki 语法高亮 · 固定行号 · 一键复制代码",
    mermaid: "Mermaid 流程图手绘铅笔就地渲染",
    mermaidFullscreen: "图表全屏查看器 · 无损矢量撑满与缩放",
    calloutsAndLayout: "多彩提示块 · 浮动工具栏实时调节密度与主题",
    darkMode: "月夜森林暗色主题 · 支持菜单一键切换明暗"
  }
};

/**
 * 解析命令行参数。
 * @param {string[]} argv 命令行参数数组（不含 node 与脚本路径）。
 * @returns {{
 *   locale: string;
 *   docPath: string | null;
 *   outDir: string;
 *   forceBuild: boolean;
 *   showCaptions: boolean;
 *   mp4Fps: number;
 *   gifFps: number;
 *   gifWidth: number;
 *   keepFrames: boolean;
 * }} 解析后的运行选项。
 */
function parseCliArgs(argv) {
  /** 解析后的默认选项对象。 */
  const options = {
    locale: DEFAULT_DEMO_LOCALE,
    docPath: null,
    outDir: DEFAULT_OUT_DIR,
    forceBuild: false,
    showCaptions: true,
    mp4Fps: DEFAULT_MP4_FPS,
    gifFps: DEFAULT_GIF_FPS,
    gifWidth: DEFAULT_GIF_WIDTH,
    keepFrames: false
  };

  for (const arg of argv) {
    if (arg === "--build") {
      options.forceBuild = true;
    } else if (arg === "--no-captions") {
      options.showCaptions = false;
    } else if (arg === "--keep-frames") {
      options.keepFrames = true;
    } else if (arg.startsWith("--locale=")) {
      options.locale = arg.slice("--locale=".length);
    } else if (arg.startsWith("--doc=")) {
      options.docPath = resolve(REPO_ROOT, arg.slice("--doc=".length));
    } else if (arg.startsWith("--out-dir=")) {
      options.outDir = resolve(REPO_ROOT, arg.slice("--out-dir=".length));
    } else if (arg.startsWith("--fps=")) {
      /** 解析得到的 MP4 帧率数值。 */
      const parsedFps = Number(arg.slice("--fps=".length));
      if (Number.isFinite(parsedFps) && parsedFps > 0) {
        options.mp4Fps = Math.round(parsedFps);
      }
    } else if (arg.startsWith("--gif-fps=")) {
      /** 解析得到的 GIF 帧率数值。 */
      const parsedGifFps = Number(arg.slice("--gif-fps=".length));
      if (Number.isFinite(parsedGifFps) && parsedGifFps > 0) {
        options.gifFps = Math.round(parsedGifFps);
      }
    } else if (arg.startsWith("--gif-width=")) {
      /** 解析得到的 GIF 宽度像素值。 */
      const parsedGifWidth = Number(arg.slice("--gif-width=".length));
      if (Number.isFinite(parsedGifWidth) && parsedGifWidth > 0) {
        options.gifWidth = Math.round(parsedGifWidth);
      }
    }
  }

  return options;
}

/**
 * 等待指定毫秒数。
 * @param {number} durationMs 等待时长（毫秒）。
 * @returns {Promise<void>} 计时完成后兑现的 Promise。
 */
function sleep(durationMs) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, durationMs));
}

/**
 * 检测指定外部命令是否可用。
 * @param {string} command 可执行文件名或绝对路径。
 * @param {string[]} args 检测用参数。
 * @returns {boolean} 命令存在且退出码为 0 时返回 true。
 */
function isCommandAvailable(command, args = ["-version"]) {
  try {
    execFileSync(command, args, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * 检测系统 PATH 中是否存在支持 libx264 与调色板滤镜的完整版 ffmpeg。
 * @returns {boolean} 完整版 ffmpeg 可用时返回 true。
 */
function hasFullFfmpeg() {
  try {
    /** ffmpeg 支持的编码器列表输出。 */
    const encodersOutput = execFileSync("ffmpeg", ["-encoders"], {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"]
    });
    return encodersOutput.includes("libx264") && encodersOutput.includes("gif");
  } catch {
    return false;
  }
}

/**
 * 格式化文件体积为人类可读字符串。
 * @param {number} bytes 文件字节数。
 * @returns {string} 格式化后的体积文本（KB 或 MB）。
 */
function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * 解析本次录制使用的 Markdown 源文件路径。
 * @param {string} locale 目标语言代码。
 * @param {string | null} customDocPath 用户通过 --doc 指定的自定义文档路径。
 * @returns {string} 存在的 Markdown 文件绝对路径。
 */
function resolveDemoMarkdownPath(locale, customDocPath) {
  /** 待校验的目标文档路径。 */
  const candidatePath =
    customDocPath ?? FIXTURE_BY_LOCALE[locale] ?? FIXTURE_BY_LOCALE[DEFAULT_DEMO_LOCALE];
  if (!existsSync(candidatePath)) {
    throw new Error(`演示 Markdown 文件不存在：${candidatePath}`);
  }
  return candidatePath;
}

/**
 * 组装可供普通浏览器访问的扩展演示站点目录。
 * @param {string} siteDir 目标站点目录路径。
 * @param {string} demoMarkdownPath 选用的演示 Markdown 文件路径。
 * @param {boolean} forceBuild 是否强制重新构建浏览器扩展。
 */
function prepareDemoSite(siteDir, demoMarkdownPath, forceBuild) {
  /** 扩展清单文件路径，用于判断是否已有构建产物。 */
  const manifestPath = join(EXTENSION_BUILD_DIR, "manifest.json");
  if (forceBuild || !existsSync(manifestPath)) {
    console.log("==> 构建浏览器扩展...");
    execFileSync("pnpm", ["--filter", "@scribdown/browser-extension", "build"], {
      cwd: REPO_ROOT,
      stdio: "inherit"
    });
  }

  // 关键步骤：清空并重建临时演示站点，拷入构建产物、chrome-shim、seed 与共享 fixture 文档。
  rmSync(siteDir, { recursive: true, force: true });
  mkdirSync(join(siteDir, "fixtures"), { recursive: true });
  execFileSync("cp", ["-R", `${EXTENSION_BUILD_DIR}/.`, siteDir]);
  copyFileSync(CHROME_SHIM_PATH, join(siteDir, "chrome-shim.js"));
  copyFileSync(SEED_SCRIPT_PATH, join(siteDir, "seed.js"));
  copyFileSync(demoMarkdownPath, join(siteDir, "fixtures/demo.md"));

  /** 注入垫片后的 viewer.html 路径。 */
  const viewerHtmlPath = join(siteDir, "viewer.html");
  /** 原始 viewer.html 文本。 */
  const viewerHtml = readFileSync(viewerHtmlPath, "utf-8");
  /** 需在入口模块前加载的种子与垫片脚本标签。 */
  const injectionSnippet =
    '    <script src="/seed.js"></script>\n    <script src="/chrome-shim.js"></script>\n    ';
  /** 注入完成后的 HTML 内容。 */
  const patchedHtml = viewerHtml.includes("chrome-shim.js")
    ? viewerHtml
    : viewerHtml.replace(/<script/, `${injectionSnippet}<script`);
  writeFileSync(viewerHtmlPath, patchedHtml, "utf-8");
}

/**
 * 启动托管演示站点的临时 HTTP 静态服务器。
 * @param {string} siteRoot 站点根目录。
 * @returns {Promise<{ server: import("node:http").Server; port: number }>} 服务器实例与分配端口。
 */
function startStaticServer(siteRoot) {
  /** 临时静态文件服务器实例。 */
  const server = createServer((req, res) => {
    /** 解析后的请求路径。 */
    const requestPath = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
    /** 规范化后的磁盘文件路径，避免目录穿越。 */
    const filePath = join(siteRoot, normalize(requestPath).replace(/^(\.\.[/\\])+/, ""));
    if (!existsSync(filePath) || filePath.endsWith("/")) {
      res.writeHead(404).end("not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": CONTENT_TYPES[extname(filePath)] ?? "application/octet-stream",
      "Cache-Control": "no-store"
    });
    createReadStream(filePath).pipe(res);
  });

  return new Promise((resolvePromise, rejectPromise) => {
    server.on("error", rejectPromise);
    server.listen(0, "127.0.0.1", () => {
      /** 系统实际分配的监听地址信息。 */
      const address = server.address();
      if (!address || typeof address === "string") {
        rejectPromise(new Error("无法获取静态服务器端口"));
        return;
      }
      resolvePromise({ server, port: address.port });
    });
  });
}

/**
 * 在页面中注入虚拟鼠标指针、点击波纹与可选的底部场景说明胶囊。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {boolean} showCaptions 是否展示底部场景说明。
 * @returns {Promise<void>} 注入完成后兑现。
 */
async function injectDemoOverlay(page, showCaptions) {
  await page.evaluate(
    ({ cursorId, rippleId, captionId, captionsEnabled }) => {
      /** 演示叠加层样式节点。 */
      const styleElement = document.createElement("style");
      styleElement.textContent = `
        #${cursorId} {
          position: fixed;
          top: 0;
          left: 0;
          width: 28px;
          height: 28px;
          pointer-events: none;
          z-index: 2147483647;
          transform: translate3d(-100px, -100px, 0);
          filter: drop-shadow(0 3px 6px rgba(34, 24, 16, 0.28));
          transition: opacity 180ms ease;
        }
        #${rippleId} {
          position: fixed;
          top: 0;
          left: 0;
          width: 34px;
          height: 34px;
          margin-left: -17px;
          margin-top: -17px;
          border-radius: 999px;
          border: 2.5px solid #4a6e55;
          background: rgba(74, 110, 85, 0.2);
          pointer-events: none;
          z-index: 2147483646;
          opacity: 0;
          transform: translate3d(-100px, -100px, 0) scale(0.4);
        }
        #${rippleId}.is-pulsing {
          animation: scribdown-demo-ripple 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes scribdown-demo-ripple {
          0% { opacity: 0.95; transform: translate3d(var(--rx), var(--ry), 0) scale(0.35); }
          100% { opacity: 0; transform: translate3d(var(--rx), var(--ry), 0) scale(1.65); }
        }
        #${captionId} {
          position: fixed;
          left: 50%;
          bottom: 22px;
          transform: translateX(-50%) translateY(8px);
          padding: 8px 18px;
          border-radius: 999px;
          background: rgba(241, 236, 223, 0.94);
          color: #3a352e;
          border: 1.5px solid rgba(74, 110, 85, 0.45);
          box-shadow: 0 10px 26px rgba(58, 53, 46, 0.16);
          font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
          font-size: 14px;
          font-weight: 600;
          letter-spacing: 0.01em;
          white-space: nowrap;
          pointer-events: none;
          z-index: 2147483645;
          opacity: 0;
          transition: opacity 240ms ease, transform 240ms ease, background-color 240ms ease, color 240ms ease;
        }
        #${captionId}.is-visible {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
        @media (prefers-color-scheme: dark) {
          #${rippleId} {
            border-color: #8fc2a3;
            background: rgba(143, 194, 163, 0.22);
          }
          #${captionId} {
            background: rgba(23, 32, 36, 0.94);
            color: #d7ded6;
            border-color: rgba(143, 194, 163, 0.48);
            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48);
          }
        }
      `;
      document.head.appendChild(styleElement);

      /** 虚拟指针容器。 */
      const cursorElement = document.createElement("div");
      cursorElement.id = cursorId;
      cursorElement.innerHTML =
        '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M5.5 3.5L22.5 14.2L14.8 15.9L11.2 23.2L5.5 3.5Z" fill="#231c18" stroke="#fffdf9" stroke-width="2" stroke-linejoin="round"/>' +
        "</svg>";
      document.body.appendChild(cursorElement);

      /** 点击波纹元素。 */
      const rippleElement = document.createElement("div");
      rippleElement.id = rippleId;
      document.body.appendChild(rippleElement);

      if (captionsEnabled) {
        /** 底部场景说明胶囊元素。 */
        const captionElement = document.createElement("div");
        captionElement.id = captionId;
        document.body.appendChild(captionElement);
      }
    },
    {
      cursorId: DEMO_CURSOR_ID,
      rippleId: DEMO_RIPPLE_ID,
      captionId: DEMO_CAPTION_ID,
      captionsEnabled: showCaptions
    }
  );
}

/**
 * 将演示叠加层（虚拟鼠标、点击波纹、底部说明胶囊）临时挂载到指定容器（如打开的模态 dialog），
 * 避免原生 top-layer 对话框遮挡光标与说明。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {string | null} hostSelector 目标挂载容器选择器；为 null 时恢复挂回 document.body。
 * @returns {Promise<void>} 迁移完成后兑现。
 */
async function reparentDemoOverlay(page, hostSelector) {
  await page.evaluate(
    ({ cursorId, rippleId, captionId, selector }) => {
      /** 目标宿主节点，找不到时兜底使用 document.body。 */
      const hostElement = (selector ? document.querySelector(selector) : null) ?? document.body;
      for (const elementId of [captionId, rippleId, cursorId]) {
        /** 待迁移的叠加层节点。 */
        const element = document.getElementById(elementId);
        if (element && element.parentElement !== hostElement) {
          hostElement.appendChild(element);
        }
      }
    },
    {
      cursorId: DEMO_CURSOR_ID,
      rippleId: DEMO_RIPPLE_ID,
      captionId: DEMO_CAPTION_ID,
      selector: hostSelector
    }
  );
}

/**
 * 更新底部场景说明文案。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {string} text 说明文本；为空字符串时隐藏。
 * @returns {Promise<void>} 更新完成后兑现。
 */
async function setCaption(page, text) {
  await page.evaluate(
    ({ captionId, captionText }) => {
      /** 底部说明胶囊元素。 */
      const element = document.getElementById(captionId);
      if (!element) return;
      if (!captionText) {
        element.classList.remove("is-visible");
        return;
      }
      element.textContent = captionText;
      element.classList.add("is-visible");
    },
    { captionId: DEMO_CAPTION_ID, captionText: text }
  );
}

/**
 * 控制虚拟鼠标与真实 Playwright 鼠标平滑移动到目标坐标。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {{ x: number; y: number }} state 当前虚拟鼠标坐标状态对象。
 * @param {number} targetX 目标 X 坐标（px）。
 * @param {number} targetY 目标 Y 坐标（px）。
 * @param {number} durationMs 移动动画时长（毫秒）。
 * @returns {Promise<void>} 移动完成后兑现。
 */
async function moveCursor(page, state, targetX, targetY, durationMs = 420) {
  /** 起始 X 坐标。 */
  const startX = state.x;
  /** 起始 Y 坐标。 */
  const startY = state.y;
  /** 插值步数（按约 45Hz 步进）。 */
  const steps = Math.max(8, Math.round(durationMs / 22));
  /** 单步间隔时长（毫秒）。 */
  const stepDelayMs = durationMs / steps;

  for (let stepIndex = 1; stepIndex <= steps; stepIndex += 1) {
    /** 归一化进度（0 到 1）。 */
    const progress = stepIndex / steps;
    /** 三次缓入缓出曲线值。 */
    const eased =
      progress < 0.5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    /** 当前帧插值 X 坐标。 */
    const currentX = startX + (targetX - startX) * eased;
    /** 当前帧插值 Y 坐标。 */
    const currentY = startY + (targetY - startY) * eased;

    state.x = currentX;
    state.y = currentY;
    await page.mouse.move(currentX, currentY);
    await page.evaluate(
      ({ cursorId, x, y }) => {
        /** 虚拟指针 DOM 元素。 */
        const cursor = document.getElementById(cursorId);
        if (cursor) {
          cursor.style.transform = `translate3d(${x - 5}px, ${y - 3}px, 0)`;
        }
      },
      { cursorId: DEMO_CURSOR_ID, x: currentX, y: currentY }
    );
    await sleep(stepDelayMs);
  }
}

/**
 * 在当前坐标触发点击波纹动画并执行真实点击。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {{ x: number; y: number }} state 当前虚拟鼠标坐标状态对象。
 * @returns {Promise<void>} 点击完成后兑现。
 */
async function clickWithRipple(page, state) {
  await page.evaluate(
    ({ rippleId, x, y }) => {
      /** 波纹 DOM 元素。 */
      const ripple = document.getElementById(rippleId);
      if (!ripple) return;
      ripple.style.setProperty("--rx", `${x}px`);
      ripple.style.setProperty("--ry", `${y}px`);
      ripple.classList.remove("is-pulsing");
      // 强制回流以重新触发动画。
      void ripple.offsetWidth;
      ripple.classList.add("is-pulsing");
    },
    { rippleId: DEMO_RIPPLE_ID, x: state.x, y: state.y }
  );
  await page.mouse.click(state.x, state.y);
}

/**
 * 获取定位器中心坐标，并将鼠标平滑移动过去执行点击。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {{ x: number; y: number }} cursorState 虚拟鼠标坐标状态对象。
 * @param {import("@playwright/test").Locator} locator 目标 Playwright 定位器。
 * @param {number} moveMs 移动动画时长（毫秒）。
 * @returns {Promise<void>} 点击完成后兑现。
 */
async function moveAndClickLocator(page, cursorState, locator, moveMs = 420) {
  /** 目标元素的视口边界框。 */
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error("目标交互元素不可见或未布局，无法点击");
  }
  /** 目标中心 X 坐标。 */
  const centerX = box.x + box.width / 2;
  /** 目标中心 Y 坐标。 */
  const centerY = box.y + box.height / 2;
  await moveCursor(page, cursorState, centerX, centerY, moveMs);
  await sleep(100);
  await clickWithRipple(page, cursorState);
}

/**
 * 平滑滚动正文滚动容器到指定像素位置（为 0 时回到顶部）。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {number} targetTopPx 目标 scrollTop 像素值。
 * @param {number} durationMs 滚动动画时长（毫秒）。
 * @returns {Promise<void>} 滚动动画结束后兑现。
 */
async function smoothScrollToTop(page, targetTopPx, durationMs = 700) {
  await page.evaluate(
    ({ scrollClassName, targetTop, duration }) => {
      return new Promise((resolvePromise) => {
        /** 正文滚动容器节点。 */
        const scrollContainer = document.querySelector(`.${scrollClassName}`);
        if (!scrollContainer) {
          resolvePromise();
          return;
        }
        /** 起始滚动距离。 */
        const startTop = scrollContainer.scrollTop;
        /** 允许的最大滚动偏移。 */
        const maxTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
        /** 夹取后的目标滚动偏移。 */
        const clampedTarget = Math.min(maxTop, Math.max(0, targetTop));
        /** 动画起始时间戳。 */
        const startTime = performance.now();

        /**
         * 逐帧推进三次缓动滚动。
         * @param {number} now 当前 rAF 时间戳。
         */
        function tick(now) {
          /** 归一化进度。 */
          const progress = Math.min(1, (now - startTime) / duration);
          /** 缓动比例。 */
          const eased =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          scrollContainer.scrollTop = startTop + (clampedTarget - startTop) * eased;
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            resolvePromise();
          }
        }

        requestAnimationFrame(tick);
      });
    },
    {
      scrollClassName: SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
      targetTop: targetTopPx,
      duration: durationMs
    }
  );
}

/**
 * 平滑滚动正文滚动容器到指定元素顶部留白处。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {string} targetSelector 需要滚动对准的目标元素选择器。
 * @param {number} topOffsetPx 目标元素距离视口顶部的留白像素。
 * @param {number} durationMs 滚动动画时长（毫秒）。
 * @returns {Promise<void>} 滚动动画结束后兑现。
 */
async function smoothScrollToElement(page, targetSelector, topOffsetPx, durationMs = 750) {
  await page.evaluate(
    ({ scrollClassName, selector, offsetPx, duration }) => {
      return new Promise((resolvePromise) => {
        /** 正文滚动容器节点。 */
        const scrollContainer = document.querySelector(`.${scrollClassName}`);
        /** 需要滚入视口的目标节点。 */
        const targetElement = document.querySelector(selector);
        if (!scrollContainer || !targetElement) {
          resolvePromise();
          return;
        }
        /** 起始滚动距离。 */
        const startTop = scrollContainer.scrollTop;
        /** 容器相对视口顶部的坐标。 */
        const containerRect = scrollContainer.getBoundingClientRect();
        /** 目标元素相对视口顶部的坐标。 */
        const targetRect = targetElement.getBoundingClientRect();
        /** 允许的最大滚动偏移。 */
        const maxTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
        /** 目标滚动偏移量。 */
        const targetTop = Math.min(
          maxTop,
          Math.max(0, startTop + (targetRect.top - containerRect.top) - offsetPx)
        );
        /** 动画起始时间戳。 */
        const startTime = performance.now();

        /**
         * 逐帧推进三次缓动滚动。
         * @param {number} now 当前 rAF 时间戳。
         */
        function tick(now) {
          /** 归一化进度。 */
          const progress = Math.min(1, (now - startTime) / duration);
          /** 缓动比例。 */
          const eased =
            progress < 0.5
              ? 4 * progress * progress * progress
              : 1 - Math.pow(-2 * progress + 2, 3) / 2;
          scrollContainer.scrollTop = startTop + (targetTop - startTop) * eased;
          if (progress < 1) {
            requestAnimationFrame(tick);
          } else {
            resolvePromise();
          }
        }

        requestAnimationFrame(tick);
      });
    },
    {
      scrollClassName: SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
      selector: targetSelector,
      offsetPx: topOffsetPx,
      duration: durationMs
    }
  );
}

/**
 * 依据正文中的目标组件选择器，反查其所属章节在左侧目录侧栏中的链接下标，
 * 并确保该目录链接在侧栏可视区内。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {string} contentSelector 正文内代表该章节的组件选择器。
 * @returns {Promise<number>} 目录侧栏中对应链接的索引（从 0 起算）；未命中时返回 -1。
 */
async function resolveTocLinkIndexForElement(page, contentSelector) {
  return page.evaluate(
    ({ markdownClassName, tocPanelClassName, tocLinkClassName, selector }) => {
      /** 正文根节点。 */
      const articleElement = document.querySelector(`.${markdownClassName}`);
      /** 正文内的目标特征组件。 */
      const targetElement = articleElement?.querySelector(selector);
      if (!articleElement || !targetElement) {
        return -1;
      }

      // 关键步骤：先沿父链上升到 article 的直接子节点，再向前查找最近的 h2[id]（兜底 h1[id]）。
      /** 当前回溯中的正文顶级块元素。 */
      let topLevelNode = targetElement;
      while (topLevelNode.parentElement && topLevelNode.parentElement !== articleElement) {
        topLevelNode = topLevelNode.parentElement;
      }
      /** 目标组件所属的章节标题 ID。 */
      let sectionHeadingId = "";
      /** 向前遍历的兄弟节点游标。 */
      let cursorNode = topLevelNode;
      while (cursorNode) {
        if (/^H[12]$/.test(cursorNode.tagName) && cursorNode.id) {
          sectionHeadingId = cursorNode.id;
          break;
        }
        cursorNode = cursorNode.previousElementSibling;
      }
      if (!sectionHeadingId) {
        return -1;
      }

      /** 左侧目录侧栏中的全部章节跳转链接。 */
      const tocLinks = Array.from(
        document.querySelectorAll(`.${tocPanelClassName} a.${tocLinkClassName}`)
      );
      /** 命中的目录链接下标。 */
      const matchedIndex = tocLinks.findIndex((linkElement) => {
        /** 链接目标锚点（去掉前导 #）。 */
        const rawTarget = (linkElement.getAttribute("href") ?? "").slice(1);
        if (rawTarget === sectionHeadingId) {
          return true;
        }
        try {
          return decodeURIComponent(rawTarget) === sectionHeadingId;
        } catch {
          return false;
        }
      });

      if (matchedIndex >= 0) {
        tocLinks[matchedIndex].scrollIntoView({ block: "center" });
      }
      return matchedIndex;
    },
    {
      markdownClassName: SCRIBDOWN_MARKDOWN_CLASS_NAME,
      tocPanelClassName: SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME,
      tocLinkClassName: TOC_LINK_CLASS_NAME,
      selector: contentSelector
    }
  );
}

/**
 * 通过左侧目录侧栏点击进入目标组件所在章节（找不到对应目录项时退回平滑滚动）。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {{ x: number; y: number }} cursorState 虚拟鼠标坐标状态对象。
 * @param {string} contentSelector 目标章节内的特征组件选择器。
 * @returns {Promise<void>} 跳转完成后兑现。
 */
async function navigateViaTocToElementSection(page, cursorState, contentSelector) {
  /** 目录侧栏中对应的链接下标。 */
  const tocIndex = await resolveTocLinkIndexForElement(page, contentSelector);
  if (tocIndex >= 0) {
    /** 目录侧栏中的目标章节链接定位器。 */
    const tocLink = page
      .locator(`.${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME} a.${TOC_LINK_CLASS_NAME}`)
      .nth(tocIndex);
    await moveAndClickLocator(page, cursorState, tocLink, 420);
    // 关键步骤：等待原生目录平滑滚动彻底静止，再继续后续精准对齐，避免两段滚动互相抢占。
    await page.evaluate((scrollClassName) => {
      return new Promise((resolvePromise) => {
        /** 正文滚动容器节点。 */
        const scrollContainer = document.querySelector(`.${scrollClassName}`);
        if (!scrollContainer) {
          resolvePromise();
          return;
        }
        /** 上一帧观测到的滚动偏移。 */
        let previousTop = scrollContainer.scrollTop;
        /** 连续未变化的帧计数。 */
        let stableFrames = 0;
        /** 最长等待截止时间戳。 */
        const deadline = performance.now() + 1400;

        /**
         * 检测滚动容器是否已停止滚动。
         */
        function check() {
          /** 当前滚动偏移。 */
          const currentTop = scrollContainer.scrollTop;
          if (Math.abs(currentTop - previousTop) < 0.5) {
            stableFrames += 1;
          } else {
            stableFrames = 0;
            previousTop = currentTop;
          }
          if (stableFrames >= 6 || performance.now() >= deadline) {
            resolvePromise();
            return;
          }
          requestAnimationFrame(check);
        }

        requestAnimationFrame(check);
      });
    }, SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME);
    return;
  }
  await smoothScrollToElement(page, contentSelector, 56, 750);
}

/**
 * 创建基于 CDP Screencast 的无损 PNG 帧录制器。
 * @param {import("@playwright/test").CDPSession} cdpSession CDP 会话实例。
 * @param {string} rawFramesDir 存放原始唯一 PNG 帧的目录。
 * @returns {{
 *   start: () => Promise<void>;
 *   snapshot: () => Promise<void>;
 *   stop: () => Promise<{ frames: Array<{ timeMs: number; filePath: string; hash: string }>; totalDurationMs: number }>;
 * }} 录制控制器。
 */
function createScreencastRecorder(cdpSession, rawFramesDir) {
  mkdirSync(rawFramesDir, { recursive: true });

  /** 已记录的时间戳帧列表。 */
  const recordedFrames = [];
  /** 按内容 SHA-1 去重后的文件路径缓存。 */
  const filePathByHash = new Map();
  /** 唯一 PNG 文件自增编号。 */
  let uniqueFileCounter = 0;
  /** 录制起始时间戳（ms）。 */
  let startTimeMs = 0;
  /** 当前是否处于录制状态。 */
  let isRecording = false;

  /**
   * 将一帧 base64 PNG 数据写入缓存并追加到时间线。
   * @param {string} base64Data PNG 的 base64 编码字符串。
   * @param {number} timeMs 相对录制起点的毫秒时间戳。
   */
  function appendFrame(base64Data, timeMs) {
    /** 解码后的 PNG 二进制数据。 */
    const buffer = Buffer.from(base64Data, "base64");
    /** 该帧内容摘要，用于复用完全相同的静态帧文件。 */
    const hash = createHash("sha1").update(buffer).digest("hex");
    /** 该帧对应的磁盘 PNG 路径。 */
    let filePath = filePathByHash.get(hash);
    if (!filePath) {
      uniqueFileCounter += 1;
      filePath = join(rawFramesDir, `raw-${String(uniqueFileCounter).padStart(5, "0")}.png`);
      writeFileSync(filePath, buffer);
      filePathByHash.set(hash, filePath);
    }
    recordedFrames.push({ timeMs, filePath, hash });
  }

  /**
   * 处理 Chromium 推送的 screencast 帧事件。
   * @param {{ data: string; sessionId: number }} event CDP 帧事件负载。
   */
  const handleScreencastFrame = (event) => {
    // 关键步骤：先立即确认帧，保证合成器持续以高帧率推送后续动画帧。
    void cdpSession.send("Page.screencastFrameAck", { sessionId: event.sessionId }).catch(() => {});
    if (!isRecording) {
      return;
    }
    appendFrame(event.data, Math.max(0, performance.now() - startTimeMs));
  };

  cdpSession.on("Page.screencastFrame", handleScreencastFrame);

  return {
    /** 启动录制并抓取第 0ms 基准帧。 */
    async start() {
      startTimeMs = performance.now();
      isRecording = true;
      /** 起始时刻的无损截图，保证时间线从 0ms 就有稳定画面。 */
      const initialShot = await cdpSession.send("Page.captureScreenshot", { format: "png" });
      appendFrame(initialShot.data, 0);
      await cdpSession.send("Page.startScreencast", {
        format: "png",
        everyNthFrame: 1,
        maxWidth: VIEWPORT_WIDTH,
        maxHeight: VIEWPORT_HEIGHT
      });
    },

    /** 主动补拍一帧（用于静止停留或关键转场后的画面对齐）。 */
    async snapshot() {
      if (!isRecording) return;
      /** 主动抓取的当前视口无损截图。 */
      const shot = await cdpSession.send("Page.captureScreenshot", { format: "png" });
      appendFrame(shot.data, Math.max(0, performance.now() - startTimeMs));
    },

    /** 停止录制并返回有序帧序列与总时长。 */
    async stop() {
      /** 结束时刻的无损截图。 */
      const finalShot = await cdpSession.send("Page.captureScreenshot", { format: "png" });
      /** 总录制时长（毫秒）。 */
      const totalDurationMs = Math.max(100, performance.now() - startTimeMs);
      appendFrame(finalShot.data, totalDurationMs);
      isRecording = false;
      await cdpSession.send("Page.stopScreencast");
      cdpSession.off("Page.screencastFrame", handleScreencastFrame);
      recordedFrames.sort((left, right) => left.timeMs - right.timeMs);
      return { frames: recordedFrames, totalDurationMs };
    }
  };
}

/**
 * 按固定帧率对变帧率录制序列进行重采样。
 * @param {Array<{ timeMs: number; filePath: string; hash: string }>} recordedFrames 原始时间戳帧序列。
 * @param {number} totalDurationMs 总录制时长（毫秒）。
 * @param {number} fps 目标帧率。
 * @returns {Array<{ filePath: string; hash: string }>} 等间隔采样后的帧列表。
 */
function sampleTimeline(recordedFrames, totalDurationMs, fps) {
  /** 采样后总帧数。 */
  const totalFrames = Math.max(1, Math.round((totalDurationMs / 1000) * fps));
  /** 采样输出列表。 */
  const sampled = [];
  /** 当前扫描到的原始帧游标。 */
  let cursor = 0;

  for (let frameIndex = 0; frameIndex < totalFrames; frameIndex += 1) {
    /** 当前采样时刻（毫秒）。 */
    const sampleTimeMs = (frameIndex / fps) * 1000;
    while (
      cursor + 1 < recordedFrames.length &&
      recordedFrames[cursor + 1].timeMs <= sampleTimeMs
    ) {
      cursor += 1;
    }
    sampled.push({
      filePath: recordedFrames[cursor].filePath,
      hash: recordedFrames[cursor].hash
    });
  }

  return sampled;
}

/**
 * 把采样后的固定帧率序列编码为高清 H.264 MP4 视频。
 * @param {Array<{ filePath: string; hash: string }>} sampledFrames 固定帧率采样帧列表。
 * @param {number} fps 视频帧率。
 * @param {string} workDir 中间工作目录。
 * @param {string} outputMp4Path 输出 MP4 路径。
 */
function encodeMp4(sampledFrames, fps, workDir, outputMp4Path) {
  /** 供编码器按序读取的硬链接帧目录。 */
  const mp4FramesDir = join(workDir, "mp4-frames");
  rmSync(mp4FramesDir, { recursive: true, force: true });
  mkdirSync(mp4FramesDir, { recursive: true });

  // 关键步骤：使用硬链接映射有序帧名，避免重复拷贝数百张 PNG。
  sampledFrames.forEach((frame, index) => {
    /** 有序帧文件名。 */
    const linkedPath = join(mp4FramesDir, `frame-${String(index + 1).padStart(5, "0")}.png`);
    linkSync(frame.filePath, linkedPath);
  });

  if (hasFullFfmpeg()) {
    console.log("==> 使用 ffmpeg (libx264) 编码 MP4...");
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(fps),
        "-i",
        join(mp4FramesDir, "frame-%05d.png"),
        "-c:v",
        "libx264",
        "-crf",
        "18",
        "-preset",
        "slow",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outputMp4Path
      ],
      { stdio: "inherit" }
    );
    return;
  }

  if (process.platform === "darwin" && isCommandAvailable("swift", ["--version"])) {
    console.log("==> 使用 macOS AVFoundation (H.264) 编码 MP4...");
    execFileSync("swift", [SWIFT_MP4_ENCODER_PATH, mp4FramesDir, String(fps), outputMp4Path], {
      stdio: "inherit"
    });
    return;
  }

  throw new Error("未找到可用的 MP4 编码器（请安装 ffmpeg 或在 macOS 上使用内置 Swift）。");
}

/**
 * 把采样后的帧序列编码为轻量优化 GIF（优先 ffmpeg 双步调色板，回退 ImageMagick 变延迟合并）。
 * @param {Array<{ filePath: string; hash: string }>} sampledFrames GIF 帧率采样列表。
 * @param {number} gifFps GIF 帧率。
 * @param {number} gifWidth GIF 目标宽度（px）。
 * @param {string} workDir 中间工作目录。
 * @param {string} outputGifPath 输出 GIF 路径。
 */
function encodeGif(sampledFrames, gifFps, gifWidth, workDir, outputGifPath) {
  if (hasFullFfmpeg()) {
    /** 供 ffmpeg 读取的有序 GIF 帧目录。 */
    const gifFramesDir = join(workDir, "gif-frames");
    rmSync(gifFramesDir, { recursive: true, force: true });
    mkdirSync(gifFramesDir, { recursive: true });
    sampledFrames.forEach((frame, index) => {
      linkSync(
        frame.filePath,
        join(gifFramesDir, `frame-${String(index + 1).padStart(5, "0")}.png`)
      );
    });

    /** 调色板文件路径。 */
    const palettePath = join(workDir, "palette.png");
    console.log("==> 使用 ffmpeg（两步调色板）编码 GIF...");
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(gifFps),
        "-i",
        join(gifFramesDir, "frame-%05d.png"),
        "-vf",
        `scale=${gifWidth}:-1:flags=lanczos,palettegen=max_colors=${GIF_MAX_COLORS}:stats_mode=diff`,
        palettePath
      ],
      { stdio: "inherit" }
    );
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(gifFps),
        "-i",
        join(gifFramesDir, "frame-%05d.png"),
        "-i",
        palettePath,
        "-lavfi",
        `scale=${gifWidth}:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=floyd_steinberg:diff_mode=rectangle`,
        outputGifPath
      ],
      { stdio: "inherit" }
    );
    return;
  }

  if (isCommandAvailable("magick", ["-version"])) {
    // 关键步骤：合并连续完全相同的静态帧为单帧 + 对应 centiseconds 延迟，大幅提速并减小 GIF 体积。
    /** 合并连续重复帧后的变延迟帧列表。 */
    const runs = [];
    for (const frame of sampledFrames) {
      /** 上一个合并段。 */
      const previousRun = runs[runs.length - 1];
      if (previousRun && previousRun.hash === frame.hash) {
        previousRun.count += 1;
      } else {
        runs.push({ filePath: frame.filePath, hash: frame.hash, count: 1 });
      }
    }

    /** ImageMagick 命令行参数数组。 */
    const magickArgs = [];
    for (const run of runs) {
      /** 当前帧停留时长（单位：1/100 秒）。 */
      const delayCentiseconds = Math.max(4, Math.round((run.count / gifFps) * 100));
      magickArgs.push("-delay", String(delayCentiseconds), run.filePath);
    }
    magickArgs.push(
      "-resize",
      `${gifWidth}x`,
      "-dither",
      "None",
      "-colors",
      String(GIF_MAX_COLORS),
      "-fuzz",
      "1.5%",
      "-layers",
      "OptimizeTransparency",
      "-layers",
      "Optimize",
      "-loop",
      "0",
      outputGifPath
    );

    console.log(
      `==> 使用 ImageMagick 编码 GIF（${runs.length} 个去重关键帧，宽 ${gifWidth}px）...`
    );
    execFileSync("magick", magickArgs, { stdio: "inherit" });
    return;
  }

  throw new Error("未找到可用的 GIF 编码器（请安装 ffmpeg 或 ImageMagick）。");
}

/**
 * 执行基于通用语义选择器的完整演示分镜（适配中/英文共享 fixture 与任意自定义文档）。
 * @param {import("@playwright/test").Page} page Playwright 页面实例。
 * @param {{ snapshot: () => Promise<void> }} recorder 录制器实例。
 * @param {Record<string, string>} captions 当前语言的场景说明文案表。
 * @returns {Promise<void>} 剧本执行完毕后兑现。
 */
async function runDemoChoreography(page, recorder, captions) {
  /** 虚拟鼠标实时坐标（初始停在画面右侧中段，避免遮挡标题）。 */
  const cursorState = { x: 960, y: 260 };
  /** TypeScript 代码块选择器（优先定位带语言的 Shiki 代码块，兜底任意代码块）。 */
  const tsCodeSelector = `.${CODE_BLOCK_CLASS_NAME}[data-scribdown-code-lang="ts"]`;
  /** 实际命中的代表性代码块选择器。 */
  const codeBlockSelector =
    (await page.locator(tsCodeSelector).count()) > 0 ? tsCodeSelector : `.${CODE_BLOCK_CLASS_NAME}`;
  /** 已完成渲染的 Mermaid 图表选择器。 */
  const mermaidBlockSelector = `.${MERMAID_FIGURE_LOADED_CLASS_NAME}`;
  /** 已完成渲染的 Mermaid 图表定位器（优先选第 2 个宽幅序列图以适配 16:10 视口，不足则用第 1 个）。 */
  const loadedMermaidCount = await page.locator(mermaidBlockSelector).count();
  /** 本次演示聚焦的 Mermaid 图表下标。 */
  const targetMermaidIndex = loadedMermaidCount >= 2 ? 1 : 0;
  /** 目标 Mermaid 图表定位器。 */
  const targetMermaidLocator = page.locator(mermaidBlockSelector).nth(targetMermaidIndex);
  /** 提示块选择器。 */
  const calloutSelector = `.${CALLOUT_CLASS_NAME}`;

  // ── 场景 1：文档首屏总览（Frontmatter 元数据卡 + 手绘标题高亮 + 引用 + 行内 [TOC]）──
  await setCaption(page, captions.handdrawn);
  await moveCursor(page, cursorState, 880, 290, 340);
  await sleep(1250);

  // ── 场景 2：展开左侧多级可折叠目录侧栏，点击「Code Blocks」章节跳转 ──
  await setCaption(page, captions.toc);
  /** 工具栏目录开关按钮定位器（排除更多与最小化恢复按钮）。 */
  const tocToggleButton = page
    .locator(
      `.${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}:not(.${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}--more, .${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}--restore)`
    )
    .first();
  await moveAndClickLocator(page, cursorState, tocToggleButton, 420);
  await page
    .locator(`.${SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME}.is-open`)
    .waitFor({ state: "visible" });
  await sleep(600);

  await navigateViaTocToElementSection(page, cursorState, codeBlockSelector);

  // ── 场景 3：精准对齐 TypeScript 代码块，演示 Shiki 语法高亮与一键复制反馈 ──
  await setCaption(page, captions.code);
  await smoothScrollToElement(page, codeBlockSelector, 72, 650);
  await sleep(240);

  /** 目标代码块右上角复制按钮定位器。 */
  const codeCopyButton = page
    .locator(`${codeBlockSelector} .${CODE_BLOCK_COPY_CLASS_NAME}`)
    .first();
  await moveAndClickLocator(page, cursorState, codeCopyButton, 420);
  await recorder.snapshot();
  await sleep(950);

  // ── 场景 4：通过目录跳转到 Mermaid 章节，打开全屏查看器并矢量放大 ──
  await setCaption(page, captions.mermaid);
  await navigateViaTocToElementSection(page, cursorState, mermaidBlockSelector);
  await targetMermaidLocator.scrollIntoViewIfNeeded();
  await page.evaluate(
    ({ scrollClassName, mermaidSelector, targetIndex }) => {
      /** 正文滚动容器节点。 */
      const scrollContainer = document.querySelector(`.${scrollClassName}`);
      /** 目标 Mermaid 图表节点。 */
      const figureElement = document.querySelectorAll(mermaidSelector)[targetIndex];
      if (!scrollContainer || !figureElement) return;
      /** 容器相对视口顶部的坐标。 */
      const containerRect = scrollContainer.getBoundingClientRect();
      /** 图表相对视口顶部的坐标。 */
      const figureRect = figureElement.getBoundingClientRect();
      scrollContainer.scrollTop = Math.max(
        0,
        scrollContainer.scrollTop + (figureRect.top - containerRect.top) - 48
      );
    },
    {
      scrollClassName: SCRIBDOWN_CONTENT_SCROLL_CLASS_NAME,
      mermaidSelector: mermaidBlockSelector,
      targetIndex: targetMermaidIndex
    }
  );
  await sleep(800);

  await setCaption(page, captions.mermaidFullscreen);
  /** Mermaid 图表全屏按钮定位器。 */
  const mermaidFullscreenButton = targetMermaidLocator
    .locator(`.${MERMAID_FULLSCREEN_BUTTON_CLASS_NAME}`)
    .first();
  await moveAndClickLocator(page, cursorState, mermaidFullscreenButton, 420);
  /** 打开态的 Mermaid 全屏对话框选择器。 */
  const openMermaidDialogSelector = `.${MERMAID_VIEWER_DIALOG_CLASS_NAME}[open]`;
  await page.locator(openMermaidDialogSelector).waitFor({ state: "visible" });
  // 关键步骤：原生 showModal() 会把 dialog 放进浏览器 top-layer，将虚拟鼠标与说明临时迁入 dialog 内保持可见。
  await reparentDemoOverlay(page, openMermaidDialogSelector);
  await sleep(380);

  /** Mermaid 全屏查看器内的放大按钮定位器。 */
  const mermaidZoomInButton = page
    .locator(`${openMermaidDialogSelector} [data-scribdown-mermaid-action="zoom-in"]`)
    .first();
  await moveAndClickLocator(page, cursorState, mermaidZoomInButton, 380);
  await recorder.snapshot();
  await sleep(850);

  /** Mermaid 全屏查看器关闭按钮定位器。 */
  const mermaidCloseButton = page.locator(`.${MERMAID_VIEWER_CLOSE_BUTTON_CLASS_NAME}`).first();
  await moveAndClickLocator(page, cursorState, mermaidCloseButton, 360);
  await reparentDemoOverlay(page, null);
  await sleep(280);

  // ── 场景 5：跳到多彩提示块，用「更多」菜单实时拖动紧凑度滑块，最后回顶部切暗色主题收尾 ──
  await setCaption(page, captions.calloutsAndLayout);
  if ((await page.locator(calloutSelector).count()) > 0) {
    await navigateViaTocToElementSection(page, cursorState, calloutSelector);
    // 关键步骤：把第一个提示块对齐到视口上方留白处，确保上一章节内容完全滚出视野。
    await smoothScrollToElement(page, calloutSelector, 110, 560);
    await sleep(320);
  }

  /** 工具栏「更多」菜单按钮定位器。 */
  const moreMenuButton = page.locator(`.${SCRIBDOWN_TOOLBAR_BTN_CLASS_NAME}--more`).first();
  await moveAndClickLocator(page, cursorState, moreMenuButton, 420);
  await page.locator(`.${SCRIBDOWN_TOOLBAR_MENU_CLASS_NAME}.is-open`).waitFor({ state: "visible" });
  await sleep(340);

  /** 紧凑度滑块定位器。 */
  const densitySlider = page
    .locator(`.${SCRIBDOWN_TOOLBAR_DENSITY_SLIDER_CLASS_NAME} input[type="range"]`)
    .first();
  /** 紧凑度滑块视口边界框。 */
  const sliderBox = await densitySlider.boundingBox();
  if (sliderBox) {
    /** 滑块轨道中心 Y 坐标。 */
    const sliderCenterY = sliderBox.y + sliderBox.height / 2;
    /** 滑块偏左侧位置（更紧凑）。 */
    const compactX = sliderBox.x + sliderBox.width * 0.18;
    /** 滑块居中标准位置。 */
    const standardX = sliderBox.x + sliderBox.width * 0.5;
    await moveCursor(page, cursorState, standardX, sliderCenterY, 320);
    await page.mouse.down();
    await moveCursor(page, cursorState, compactX, sliderCenterY, 460);
    await sleep(420);
    await moveCursor(page, cursorState, standardX, sliderCenterY, 380);
    await page.mouse.up();
    await sleep(260);
  }

  // 点击正文空白处收起「更多」菜单，准备回到顶部展示暗色主题。
  await moveCursor(page, cursorState, 720, 420, 300);
  await clickWithRipple(page, cursorState);
  await sleep(220);

  // 平滑回到文档顶部（Frontmatter + 标题 + 引用 + 行内目录），同步复位目录侧栏滚动条，切换暗色墨纸主题收尾。
  await setCaption(page, captions.darkMode);
  await smoothScrollToTop(page, 0, 700);
  await page.evaluate((tocPanelClassName) => {
    /** 左侧目录侧栏容器。 */
    const tocPanel = document.querySelector(`.${tocPanelClassName}`);
    if (tocPanel) {
      tocPanel.scrollTop = 0;
    }
  }, SCRIBDOWN_TOOLBAR_TOC_PANEL_CLASS_NAME);
  await sleep(240);
  await page.emulateMedia({ colorScheme: "dark" });
  await recorder.snapshot();
  await sleep(1500);
}

/**
 * 自动化演示录制主入口。
 */
async function main() {
  /** 解析后的 CLI 配置项。 */
  const options = parseCliArgs(process.argv.slice(2));
  /** 当前语言的场景说明文案表。 */
  const captions = SCENE_CAPTIONS[options.locale] ?? SCENE_CAPTIONS[DEFAULT_DEMO_LOCALE];
  /** 本次录制选用的 Markdown 源文件路径。 */
  const demoMarkdownPath = resolveDemoMarkdownPath(options.locale, options.docPath);
  /** 临时演示站点目录。 */
  const siteDir = join(options.outDir, "site");
  /** 原始无损帧目录。 */
  const rawFramesDir = join(options.outDir, "raw-frames");
  /** 输出高清 MP4 文件路径。 */
  const outputMp4Path = join(options.outDir, "scribdown-demo.mp4");
  /** 输出轻量 GIF 文件路径。 */
  const outputGifPath = join(options.outDir, "scribdown-demo.gif");

  mkdirSync(options.outDir, { recursive: true });
  prepareDemoSite(siteDir, demoMarkdownPath, options.forceBuild);

  /** 临时静态服务器实例与监听端口。 */
  const { server, port } = await startStaticServer(siteDir);
  /** 演示站点根地址。 */
  const baseUrl = `http://127.0.0.1:${port}`;
  /** 浏览器实例句柄。 */
  let browser;

  try {
    console.log(
      `==> 启动无头浏览器并加载演示文档：${demoMarkdownPath.replace(`${REPO_ROOT}/`, "")}`
    );
    browser = await chromium.launch({
      headless: true,
      ignoreDefaultArgs: ["--hide-scrollbars"]
    });
    /** 独立浏览器上下文（固定 1280x800，初始浅色外观，授予剪贴板权限）。 */
    const context = await browser.newContext({
      viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
      deviceScaleFactor: 1,
      colorScheme: "light",
      locale: options.locale,
      permissions: ["clipboard-read", "clipboard-write"]
    });
    /** 演示页面实例。 */
    const page = await context.newPage();
    // 关键步骤：拦截 fixture 中用于回归测试的无效外链域名，避免无谓的 DNS 等待。
    await page.route("**://example.invalid/**", (route) => route.abort());

    /** 完整演示 URL（由 viewer.html 拉取同源 fixture 并按指定语言渲染）。 */
    const demoUrl = `${baseUrl}/viewer.html?src=${encodeURIComponent(`${baseUrl}/fixtures/demo.md`)}&locale=${encodeURIComponent(options.locale)}`;

    await page.goto(demoUrl, { waitUntil: "domcontentloaded" });
    // 关键步骤：等待 Markdown 正文、Mermaid SVG 与字体全部稳定后再开始录制。
    await page.locator(`.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`).waitFor({ state: "visible" });
    await page
      .locator(`.${MERMAID_FIGURE_LOADED_CLASS_NAME}`)
      .first()
      .waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    await sleep(500);

    await injectDemoOverlay(page, options.showCaptions);

    /** CDP 会话实例。 */
    const cdpSession = await context.newCDPSession(page);
    /** 无损 PNG 帧录制器。 */
    const recorder = createScreencastRecorder(cdpSession, rawFramesDir);

    console.log("==> 开始按分镜自动录制...");
    await recorder.start();
    await runDemoChoreography(page, recorder, captions);
    /** 录制完成的原始帧序列与总时长。 */
    const { frames, totalDurationMs } = await recorder.stop();
    await browser.close();
    browser = undefined;

    console.log(
      `==> 录制完成：时长 ${(totalDurationMs / 1000).toFixed(2)}s，捕获 ${frames.length} 个原始帧。`
    );

    /** 供 MP4 编码的固定帧率采样帧列表。 */
    const mp4SampledFrames = sampleTimeline(frames, totalDurationMs, options.mp4Fps);
    encodeMp4(mp4SampledFrames, options.mp4Fps, options.outDir, outputMp4Path);

    /** 供 GIF 编码的固定帧率采样帧列表。 */
    const gifSampledFrames = sampleTimeline(frames, totalDurationMs, options.gifFps);
    encodeGif(gifSampledFrames, options.gifFps, options.gifWidth, options.outDir, outputGifPath);

    if (!options.keepFrames) {
      rmSync(rawFramesDir, { recursive: true, force: true });
      rmSync(join(options.outDir, "mp4-frames"), { recursive: true, force: true });
      rmSync(join(options.outDir, "gif-frames"), { recursive: true, force: true });
      rmSync(siteDir, { recursive: true, force: true });
    }

    /** 产出 MP4 文件大小（字节）。 */
    const mp4Size = statSync(outputMp4Path).size;
    /** 产出 GIF 文件大小（字节）。 */
    const gifSize = statSync(outputGifPath).size;

    console.log("\n✓ 演示素材已生成：");
    console.log(`  MP4: ${outputMp4Path} (${formatFileSize(mp4Size)})`);
    console.log(`  GIF: ${outputGifPath} (${formatFileSize(gifSize)})`);
  } finally {
    if (browser) {
      await browser.close();
    }
    server.close();
  }
}

await main();
