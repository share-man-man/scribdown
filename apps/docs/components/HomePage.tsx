/**
 * Scribdown 文档站首页主体组件（支持中英文双语）。
 *
 * 以直观的视觉与交互体验为核心：
 * 1. 首屏左侧简洁表达产品价值，右侧直接循环展示完整交互动图；
 * 2. 第二屏提供左右分栏实时手绘渲染试玩区，并统一采用自定义手绘滚动条与手绘按钮；
 * 3. 底部以 4 张极简手绘卡片与双语页脚收束核心阅读体验。
 */

import { useLang } from "@rspress/core/runtime";
import {
  CHROME_WEB_STORE_URL,
  FRAME_CLASS_NAME,
  LocaleType,
  PROJECT_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME,
  VSCODE_MARKETPLACE_URL
} from "@scribdown/shared";
import { useEffect, useRef, useState } from "react";

import "@scribdown/markdown-renderer/styles.css";

/** 首页支持的语言键。 */
type HomeLangKey = "zh" | "en";

/** 首页实时试玩区的预置样例结构。 */
interface PlaygroundPreset {
  /** 样例唯一标识。 */
  id: string;
  /** 标签页显示名称。 */
  label: string;
  /** 源码区顶栏展示的示例文件名。 */
  fileName: string;
  /** 初始 Markdown 源文本。 */
  markdown: string;
}

/** 首页底部精简亮点卡片定义。 */
interface HighlightItem {
  /** 卡片唯一标识。 */
  id: string;
  /** 简短标题。 */
  title: string;
  /** 一句话产品体验说明。 */
  description: string;
  /** 对应手绘边框与图标的语义墨色 CSS 变量。 */
  inkToken: string;
  /** 20x20 线条图标路径。 */
  iconPaths: readonly string[];
}

/** 单个语言下的首页全部文案、链接与预置试玩内容。 */
interface HomeLocaleCopy {
  /** 透传给共享渲染器的语言枚举。 */
  rendererLocale: LocaleType;
  /** 首屏区块无障碍标签。 */
  heroAriaLabel: string;
  /** 首屏主标题第一行。 */
  titleLine1: string;
  /** 首屏主标题第二行（配手绘荧光笔底纹）。 */
  titleLine2: string;
  /** 首屏一句核心体验导语。 */
  lead: string;
  /** Chrome 商店安装按钮文案。 */
  chromeStoreLabel: string;
  /** VS Code 商店安装按钮文案。 */
  vscodeStoreLabel: string;
  /** 首屏动图替代文本。 */
  demoAlt: string;
  /** 试玩区标题。 */
  stageTitle: string;
  /** 试玩区标签栏无障碍标签。 */
  tabsAriaLabel: string;
  /** 试玩区容器无障碍标签。 */
  playgroundAriaLabel: string;
  /** 试玩区源码输入框无障碍标签。 */
  editorAriaLabel: string;
  /** 源码区默认提示文案。 */
  editHint: string;
  /** 恢复样例按钮文案。 */
  resetLabel: string;
  /** 渲染加载中文案。 */
  loadingText: string;
  /** 渲染失败提示文案。 */
  errorText: string;
  /** 亮点区块无障碍标签。 */
  highlightsAriaLabel: string;
  /** 页脚说明文案。 */
  footerMessage: string;
  /** 4 组试玩预置样例。 */
  presets: readonly PlaygroundPreset[];
  /** 4 张底部产品亮点卡片。 */
  highlights: readonly HighlightItem[];
}

/** 首屏右侧展示的完整交互演示动图地址（GitHub user-attachments 托管）。 */
const HERO_DEMO_GIF_URL =
  "https://github.com/user-attachments/assets/60ee09ac-24d7-4e89-8854-400656c713ec";

/** 实时试玩区的编辑防抖时长（毫秒）。 */
const PLAYGROUND_RENDER_DEBOUNCE_MS = 160;

/** 4 张亮点卡片共用的图标路径与语义墨色配置（避免中英文重复定义视觉元数据）。 */
const HIGHLIGHT_VISUALS: Record<
  "themes" | "visuals" | "reading" | "everywhere",
  { inkToken: string; iconPaths: readonly string[] }
> = {
  themes: {
    inkToken: "var(--scribdown-color-accent)",
    iconPaths: ["M12 3a6.5 6.5 0 1 0 9 9 7.5 7.5 0 1 1-9-9Z", "M17.5 4.5v3M16 6h3"]
  },
  visuals: {
    inkToken: "var(--scribdown-color-diagram-ink)",
    iconPaths: [
      "M3 5h6v5H3z",
      "M15 4h6v5h-6z",
      "M15 15h6v5h-6z",
      "M9 7.5h3.5V6.5H15",
      "M12.5 7.5v10H15"
    ]
  },
  reading: {
    inkToken: "var(--scribdown-color-code-ink)",
    iconPaths: ["M4 6h16", "M4 12h11", "M4 18h14", "M18 11v6"]
  },
  everywhere: {
    inkToken: "var(--scribdown-color-link)",
    iconPaths: ["M4 5h16v11H4z", "M9 19h6", "M12 16v3"]
  }
};

/** 中英文首页文案、样例与亮点配置映射。 */
const HOME_COPY: Record<HomeLangKey, HomeLocaleCopy> = {
  zh: {
    rendererLocale: LocaleType.SimplifiedChinese,
    heroAriaLabel: `${PROJECT_NAME} 首页导览`,
    titleLine1: "让 Markdown",
    titleLine2: "如手绘笔记般好读",
    lead: "暖纸质感搭配手绘排版，让每一次阅读与记录都更专注。",
    chromeStoreLabel: "Chrome 商店安装",
    vscodeStoreLabel: "VS Code 商店安装",
    demoAlt: "Scribdown 完整交互演示动图",
    stageTitle: "写下即所见，亲手试试手绘排版",
    tabsAriaLabel: "选择实时预览样例",
    playgroundAriaLabel: "Scribdown 实时渲染试玩",
    editorAriaLabel: "编辑 Markdown 源码",
    editHint: "可直接在左侧编辑",
    resetLabel: "恢复样例",
    loadingText: "正在渲染…",
    errorText: "预览加载失败，请刷新重试。",
    highlightsAriaLabel: "核心阅读体验",
    footerMessage: "Scribdown — 手绘风格的 Markdown 渲染器",
    presets: [
      {
        id: "editorial",
        label: "纸感排版",
        fileName: "notes.md",
        markdown: [
          "---",
          "title: 周末读书笔记",
          "style: 暖纸 · 护眼阅读",
          "---",
          "",
          "## 像翻开素描本一样读文档",
          "",
          "支持 ==荧光标记==、`重点词`、~~旧想法~~ 与手绘提示块，久读柔和不刺眼。",
          "",
          "> [!TIP]",
          "> 点击右上角明暗按钮，即可一键切换夜读暗色主题。",
          "",
          "- [x] 暖米纸底色与柔和墨色",
          "- [x] 目录侧栏快速定位章节",
          "- [ ] 试着在左侧改几个字看看"
        ].join("\n")
      },
      {
        id: "code",
        label: "代码高亮",
        fileName: "snippets.md",
        markdown: [
          "## 清晰着色与一键复制",
          "",
          "固定行号搭配语言标签，点击右上角即可复制代码：",
          "",
          "```ts",
          "/** 计算阅读进度百分比。 */",
          "export function progress(done: number, total: number) {",
          "  const ratio = total ? done / total : 0;",
          "  return `${Math.round(ratio * 100)}%`;",
          "}",
          "```",
          "",
          "```diff",
          "- 冰冷枯燥的纯文本页面",
          "+ 柔和耐看的手绘笔记体验",
          "```"
        ].join("\n")
      },
      {
        id: "diagram",
        label: "图表与公式",
        fileName: "flow.md",
        markdown: [
          "## 流程图与数学公式",
          "",
          "图表支持缩放、拖拽与全屏查看，公式清晰排版：",
          "",
          "```mermaid",
          "flowchart LR",
          "  A[写下灵感] --> B[打开预览]",
          "  B --> C[手绘呈现]",
          "  C --> D[导出分享]",
          "```",
          "",
          "$$",
          "e^{i\\pi} + 1 = 0, \\qquad \\int_{-\\infty}^{+\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}",
          "$$"
        ].join("\n")
      },
      {
        id: "table",
        label: "表格与折叠",
        fileName: "plan.md",
        markdown: [
          "## 表格与折叠清单",
          "",
          "| 使用场景 | 阅读体验 |",
          "| :--- | :--- |",
          "| 浏览网页文档 | 自动美化，打开即读 |",
          "| 编辑器写作 | 实时同步，顺滑跟随 |",
          "| 归档与分享 | 一键导出干净 PDF |",
          "",
          "::: details 点击展开更多",
          "日常阅读保持清爽收起，导出 PDF 时自动展开全部内容。",
          ":::"
        ].join("\n")
      }
    ],
    highlights: [
      {
        id: "themes",
        title: "暖纸与夜读",
        description: "明暗双主题，久读更护眼。",
        ...HIGHLIGHT_VISUALS.themes
      },
      {
        id: "visuals",
        title: "代码、图表与公式",
        description: "高亮、图表与公式清晰呈现。",
        ...HIGHLIGHT_VISUALS.visuals
      },
      {
        id: "reading",
        title: "目录导览与 PDF",
        description: "目录快速定位，导出干净 PDF。",
        ...HIGHLIGHT_VISUALS.reading
      },
      {
        id: "everywhere",
        title: "浏览器 & VS Code",
        description: "网页与编辑器，体验始终如一。",
        ...HIGHLIGHT_VISUALS.everywhere
      }
    ]
  },
  en: {
    rendererLocale: LocaleType.English,
    heroAriaLabel: `${PROJECT_NAME} homepage overview`,
    titleLine1: "Read Markdown",
    titleLine2: "Like Sketchbook Notes",
    lead: "Warm paper texture and hand-drawn typography for calm, focused reading.",
    chromeStoreLabel: "Install for Chrome",
    vscodeStoreLabel: "Install for VS Code",
    demoAlt: "Scribdown interactive walkthrough animation",
    stageTitle: "Try Hand-Drawn Markdown Live",
    tabsAriaLabel: "Choose a live preview sample",
    playgroundAriaLabel: "Scribdown live Markdown playground",
    editorAriaLabel: "Edit Markdown source",
    editHint: "Edit directly on the left",
    resetLabel: "Reset",
    loadingText: "Rendering…",
    errorText: "Failed to load preview. Please refresh.",
    highlightsAriaLabel: "Core reading experience",
    footerMessage: "Scribdown — Hand-Drawn Markdown Renderer",
    presets: [
      {
        id: "editorial",
        label: "Paper Notes",
        fileName: "notes.md",
        markdown: [
          "---",
          "title: Weekend Reading Notes",
          "style: Warm Paper · Calm Focus",
          "---",
          "",
          "## Read docs like opening a sketchbook",
          "",
          "Enjoy ==highlighter marks==, `key terms`, ~~old drafts~~, and sketched callouts built for long reading.",
          "",
          "> [!TIP]",
          "> Toggle the theme switch in the top-right bar to preview dark paper mode.",
          "",
          "- [x] Warm cream paper with soft ink contrast",
          "- [x] Outline drawer to jump across sections",
          "- [ ] Try editing a few words on the left"
        ].join("\n")
      },
      {
        id: "code",
        label: "Code Blocks",
        fileName: "snippets.md",
        markdown: [
          "## Crisp Highlighting & One-Click Copy",
          "",
          "Fixed line numbers with a language ribbon and instant copy button:",
          "",
          "```ts",
          "/** Format reading progress percentage. */",
          "export function progress(done: number, total: number) {",
          "  const ratio = total ? done / total : 0;",
          "  return `${Math.round(ratio * 100)}%`;",
          "}",
          "```",
          "",
          "```diff",
          "- Harsh plain-text Markdown tabs",
          "+ Warm, calm hand-drawn reading notes",
          "```"
        ].join("\n")
      },
      {
        id: "diagram",
        label: "Diagrams & Math",
        fileName: "flow.md",
        markdown: [
          "## Interactive Diagrams & Equations",
          "",
          "Zoom, pan, or expand diagrams to fullscreen alongside crisp equations:",
          "",
          "```mermaid",
          "flowchart LR",
          "  A[Draft Idea] --> B[Open Preview]",
          "  B --> C[Sketch Layout]",
          "  C --> D[Export PDF]",
          "```",
          "",
          "$$",
          "e^{i\\pi} + 1 = 0, \\qquad \\int_{-\\infty}^{+\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}",
          "$$"
        ].join("\n")
      },
      {
        id: "table",
        label: "Tables & Details",
        fileName: "plan.md",
        markdown: [
          "## Tables & Collapsible Notes",
          "",
          "| Scenario | Experience |",
          "| :--- | :--- |",
          "| Web Markdown docs | Styled automatically as you open |",
          "| Writing in VS Code | Live sync that follows your cursor |",
          "| Sharing & archiving | Clean one-click PDF export |",
          "",
          "::: details Click to expand",
          "Stays tidy while reading and automatically expands when exporting to PDF.",
          ":::"
        ].join("\n")
      }
    ],
    highlights: [
      {
        id: "themes",
        title: "Paper & Night Mode",
        description: "Light and dark themes gentle on the eyes.",
        ...HIGHLIGHT_VISUALS.themes
      },
      {
        id: "visuals",
        title: "Code, Diagrams & Math",
        description: "Syntax highlighting, flowcharts, and equations.",
        ...HIGHLIGHT_VISUALS.visuals
      },
      {
        id: "reading",
        title: "TOC Drawer & PDF",
        description: "Jump by outline and export crisp PDFs.",
        ...HIGHLIGHT_VISUALS.reading
      },
      {
        id: "everywhere",
        title: "Browser & VS Code",
        description: "One unified reading feel across hosts.",
        ...HIGHLIGHT_VISUALS.everywhere
      }
    ]
  }
};

/** Chrome 应用商店按钮使用的极简线条图标路径（24x24）。 */
const CHROME_ICON_PATHS: readonly string[] = [
  "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Z",
  "M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4Z",
  "M12 8h8.6",
  "M8.5 14 4.2 6.6",
  "M15.5 14 11.2 21.4"
];

/** VS Code 商店按钮使用的极简线条图标路径（24x24）。 */
const VSCODE_ICON_PATHS: readonly string[] = [
  "M16.5 3.5 21 5.8v12.4l-4.5 2.3-8.6-6.7L4.4 16.5 3 15.3l3.3-3.3L3 8.7l1.4-1.2 3.5 2.7 8.6-6.7Z",
  "M16.5 8.3v7.4L11.8 12l4.7-3.7Z"
];

/**
 * 渲染首页按钮与亮点卡片使用的轻量线条 SVG 图标。
 * @param props 图标属性（SVG path 列表、可选尺寸与类名）。
 * @returns 装饰性线条 SVG 图标。
 */
function SketchIcon({
  paths,
  size = 20,
  className = "home-highlight-card__svg"
}: {
  paths: readonly string[];
  size?: number;
  className?: string;
}): React.ReactElement {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((pathData, index) => (
        <path key={index} d={pathData} />
      ))}
    </svg>
  );
}

/**
 * 实时手绘试玩舞台：左侧输入 Markdown，右侧即时呈现真实手绘排版。
 * @param props 组件属性（当前语言的全部文案与预置样例）。
 * @returns 左右分栏交互试玩组件。
 */
function HomeLivePlaygroundStage({ copy }: { copy: HomeLocaleCopy }): React.ReactElement {
  /** 当前选中的预置样例 ID。 */
  const [activePresetId, setActivePresetId] = useState<string>(copy.presets[0].id);
  /** 当前编辑器中的 Markdown 源码文本。 */
  const [markdownText, setMarkdownText] = useState<string>(copy.presets[0].markdown);
  /** 渲染状态：loading / ready / error。 */
  const [renderStatus, setRenderStatus] = useState<"loading" | "ready" | "error">("loading");
  /** 承载真实渲染结果的正文节点引用。 */
  const previewArticleRef = useRef<HTMLElement>(null);

  /** 当前激活的预置样例元数据。 */
  const activePreset =
    copy.presets.find((preset) => preset.id === activePresetId) ?? copy.presets[0];
  /** 当前源码是否被用户修改过。 */
  const isModified = markdownText !== activePreset.markdown;

  /**
   * 切换预置样例并同步重置源码内容。
   * @param preset 目标预置样例。
   */
  const handleSelectPreset = (preset: PlaygroundPreset): void => {
    setActivePresetId(preset.id);
    setMarkdownText(preset.markdown);
  };

  useEffect(() => {
    /** 当前 effect 是否仍有效，避免异步竞态覆盖更新后的输入。 */
    let isActive = true;
    /** 防抖计时器句柄。 */
    const timerId = window.setTimeout(async () => {
      /** 正文挂载容器。 */
      const articleElement = previewArticleRef.current;
      if (!articleElement) {
        return;
      }
      try {
        // 关键步骤：仅在客户端动态加载渲染器，确保 Rspress SSG 构建安全通过。
        /** 动态加载的渲染器与语言同步函数。 */
        const [renderer, { setActiveLocaleFromHost }] = await Promise.all([
          import("@scribdown/markdown-renderer"),
          import("@scribdown/shared")
        ]);
        if (!isActive) {
          return;
        }
        // 关键步骤：试玩区内的复制提示与图表控件语言跟随当前文档语言。
        setActiveLocaleFromHost(copy.rendererLocale);
        /** 经安全清洗与渲染处理后的 HTML。 */
        const renderedHtml = await renderer.renderMarkdown(markdownText);
        if (!isActive) {
          return;
        }
        articleElement.innerHTML = renderedHtml;
        renderer.hydrateMarkdown(articleElement);
        setRenderStatus("ready");
      } catch (error) {
        if (isActive) {
          setRenderStatus("error");
        }
        console.error("[scribdown] 首页实时渲染舞台加载失败", error);
      }
    }, PLAYGROUND_RENDER_DEBOUNCE_MS);

    return () => {
      isActive = false;
      window.clearTimeout(timerId);
    };
  }, [markdownText, copy.rendererLocale]);

  return (
    <section className="home-section home-stage" aria-labelledby="home-stage-heading">
      <div className="home-section__header">
        <h2 id="home-stage-heading" className="home-section__title">
          {copy.stageTitle}
        </h2>
      </div>

      <div className="home-stage__tabs" role="tablist" aria-label={copy.tabsAriaLabel}>
        {copy.presets.map((preset) => {
          /** 该标签是否为当前激活样例。 */
          const isSelected = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`home-sketch-btn home-stage__tab${isSelected ? " home-sketch-btn--primary is-active" : ""}`}
              onClick={() => handleSelectPreset(preset)}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className={`${FRAME_CLASS_NAME} home-playground`} aria-label={copy.playgroundAriaLabel}>
        <div className="home-playground__bar">
          <div className="home-playground__bar-left">
            <span className="home-stage__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="home-playground__file">{activePreset.fileName}</span>
          </div>
          <div className="home-playground__bar-right">
            {isModified ? (
              <button
                type="button"
                className="home-sketch-btn home-sketch-btn--sm home-playground__reset"
                onClick={() => setMarkdownText(activePreset.markdown)}
              >
                {copy.resetLabel}
              </button>
            ) : (
              <span className="home-playground__hint">{copy.editHint}</span>
            )}
          </div>
        </div>

        <div className="home-playground__split">
          <div className="home-playground__editor">
            <textarea
              className={`home-playground__textarea ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`}
              value={markdownText}
              onChange={(event) => setMarkdownText(event.target.value)}
              spellCheck={false}
              aria-label={copy.editorAriaLabel}
            />
          </div>

          <div className={`home-playground__preview ${SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME}`}>
            {renderStatus === "loading" && (
              <p className="home-playground__status" role="status">
                {copy.loadingText}
              </p>
            )}
            {renderStatus === "error" && (
              <p className="home-playground__status" role="status">
                {copy.errorText}
              </p>
            )}
            <article
              ref={previewArticleRef}
              className={`${SCRIBDOWN_MARKDOWN_CLASS_NAME} home-playground__article`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * 文档站首页完整视图（根据 Rspress 当前语言自动切换中英文）。
 * @returns 精简、以视觉与交互体验为核心的双语首页组件。
 */
export default function HomePage(): React.ReactElement {
  /** 当前文档站语言代码。 */
  const currentLang = useLang();
  /** 归一化后的语言键（`en` 或默认 `zh`）。 */
  const langKey: HomeLangKey = currentLang === LocaleType.English ? "en" : "zh";
  /** 当前语言的全部首页配置。 */
  const copy = HOME_COPY[langKey];

  useEffect(() => {
    // 关键步骤：首页挂载时让页面级滚动条沿用 Scribdown 自定义手绘滚动条样式，离开首页时恢复。
    /** 文档根节点。 */
    const rootElement = document.documentElement;
    rootElement.classList.add(SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME);
    return () => {
      rootElement.classList.remove(SCRIBDOWN_THIN_SCROLLBAR_CLASS_NAME);
    };
  }, []);

  return (
    <div className="home-page">
      {/* ── 首屏：极简产品主张 + 右侧完整交互动图 ── */}
      <section className="home-hero" aria-label={copy.heroAriaLabel}>
        <div className="home-hero__intro">
          <h1 className="home-hero__title">
            <span className="home-hero__title-line">{copy.titleLine1}</span>
            <span className="home-hero__title-line">
              <span className="home-hero__mark">{copy.titleLine2}</span>
            </span>
          </h1>

          <p className="home-hero__lead">{copy.lead}</p>

          <div className="home-hero__actions">
            <a
              className="home-sketch-btn home-sketch-btn--primary home-sketch-btn--lg"
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <SketchIcon paths={CHROME_ICON_PATHS} size={17} className="home-sketch-btn__icon" />
              <span>{copy.chromeStoreLabel}</span>
            </a>
            <a
              className="home-sketch-btn home-sketch-btn--lg"
              href={VSCODE_MARKETPLACE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <SketchIcon paths={VSCODE_ICON_PATHS} size={17} className="home-sketch-btn__icon" />
              <span>{copy.vscodeStoreLabel}</span>
            </a>
          </div>
        </div>

        <figure className={`${FRAME_CLASS_NAME} home-hero-demo`}>
          <div className="home-hero-demo__chrome" aria-hidden="true">
            <span className="home-stage__dots">
              <i />
              <i />
              <i />
            </span>
            <span className="home-hero-demo__address">{PROJECT_NAME}</span>
            <span className="home-hero-demo__spacer" />
          </div>
          <div className="home-hero-demo__viewport">
            <img
              className="home-hero-demo__media"
              src={HERO_DEMO_GIF_URL}
              alt={copy.demoAlt}
              loading="eager"
            />
          </div>
        </figure>
      </section>

      {/* ── 第二屏：左右分栏实时手绘渲染体验 ── */}
      <HomeLivePlaygroundStage key={langKey} copy={copy} />

      {/* ── 底部：4 张极简体验亮点卡 ── */}
      <section className="home-section home-highlights" aria-label={copy.highlightsAriaLabel}>
        <div className="home-highlight-grid">
          {copy.highlights.map((item) => (
            <article
              key={item.id}
              className={`${FRAME_CLASS_NAME} home-highlight-card`}
              style={{ ["--home-card-ink" as string]: item.inkToken }}
            >
              <div className="home-highlight-card__icon">
                <SketchIcon paths={item.iconPaths} />
              </div>
              <h3 className="home-highlight-card__title">{item.title}</h3>
              <p className="home-highlight-card__desc">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── 双语页脚（Rspress 内置 HomeFooter 不区分语言，此处随当前语言渲染） ── */}
      <footer className="home-footer">
        <p className="home-footer__message">{copy.footerMessage}</p>
      </footer>
    </div>
  );
}
