/**
 * 文档站内的渲染预览页主体（支持中英文双语）。
 *
 * 直接消费 `@scribdown/markdown-renderer`，与浏览器插件 / VS Code Webview 走同一条
 * 「渲染 HTML → 注入容器 → 绑定交互 → 挂载工具栏」链路，因此改动 `packages/*` 源码后
 * 在本页即可看到真实效果，无需再维护单独的预览沙盒应用。
 *
 * 渲染链路依赖 DOM 与动态 import（mermaid / shiki 体积较大），故整段逻辑放在 effect 中，
 * 既跳过 SSG 阶段，也让渲染器代码从文档站主包里拆出去，只有访问本页时才加载。
 */

import { useLang, withBase } from "@rspress/core/runtime";
import { LocaleType, ThemePreference } from "@scribdown/shared";
import { useEffect, useRef, useState } from "react";

import "@scribdown/markdown-renderer/styles.css";

/** Rspress 暗色模式挂在文档根元素上的类名，与 ThemeSync 保持一致。 */
const RSPRESS_DARK_CLASS_NAME = "rp-dark";

/**
 * 将工具栏选择的主题偏好同步到 Rspress 根元素类名，避免与全局 ThemeSync 冲突。
 * @param preference 目标主题偏好。
 */
function syncDocsThemePreference(preference: ThemePreference): void {
  /** 文档根元素节点。 */
  const rootElement = document.documentElement;
  if (preference === ThemePreference.Dark) {
    rootElement.classList.add(RSPRESS_DARK_CLASS_NAME);
    return;
  }
  if (preference === ThemePreference.Light) {
    rootElement.classList.remove(RSPRESS_DARK_CLASS_NAME);
    return;
  }
  /** 系统当前是否处于深色偏好。 */
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  rootElement.classList.toggle(RSPRESS_DARK_CLASS_NAME, prefersDark);
}

/** 预览页在单一语言下的静态资源路径与提示文案。 */
interface RenderPreviewLocaleConfig {
  /** 对应语言的 fixture Markdown 静态资源路径（站点根起算）。 */
  fixturePath: string;
  /** 返回文档站点的目标路由。 */
  backHref: string;
  /** 返回链接文案。 */
  backLabel: string;
  /** 加载中占位提示。 */
  loadingText: string;
  /** 渲染失败提示。 */
  errorText: string;
  /** 透传给共享渲染器的语言枚举值。 */
  rendererLocale: LocaleType;
}

/** 预览页中文与英文配置映射。 */
const PREVIEW_LOCALE_CONFIG: Record<"zh" | "en", RenderPreviewLocaleConfig> = {
  zh: {
    fixturePath: "/fixtures/markdown-fixture.md",
    backHref: "/ui-design/overview",
    backLabel: "← 返回文档",
    loadingText: "正在渲染 Markdown 样例…",
    errorText: "渲染失败，详情见浏览器控制台。",
    rendererLocale: LocaleType.SimplifiedChinese
  },
  en: {
    fixturePath: "/fixtures/markdown-fixture.en.md",
    backHref: "/en/ui-design/overview",
    backLabel: "← Back to Docs",
    loadingText: "Rendering Markdown sample…",
    errorText: "Failed to render preview. Check the browser console for details.",
    rendererLocale: LocaleType.English
  }
};

/** 预览页的加载状态。 */
type PreviewStatus = "loading" | "ready" | "error";

/**
 * 用真实渲染器渲染 fixture 文档的预览页。
 * @returns 预览页 DOM。
 */
export default function RenderPreview(): React.ReactElement {
  /** 当前 Rspress 页面语言。 */
  const currentLang = useLang();
  /** 当前语言对应的预览配置。 */
  const localeConfig =
    currentLang === LocaleType.English ? PREVIEW_LOCALE_CONFIG.en : PREVIEW_LOCALE_CONFIG.zh;
  /** 满宽外壳节点：工具栏与目录侧栏的挂载点，与各宿主的结构保持一致。 */
  const shellRef = useRef<HTMLDivElement>(null);
  /** Markdown 渲染产物的挂载容器。 */
  const outputRef = useRef<HTMLElement>(null);
  /** 当前加载状态，用于展示占位与失败提示。 */
  const [status, setStatus] = useState<PreviewStatus>("loading");

  useEffect(() => {
    /** 组件是否仍处于挂载状态，避免异步链路回写到已卸载的 DOM。 */
    let isActive = true;

    /** 拉取对应语言 fixture 并按宿主一致的顺序完成渲染与交互绑定。 */
    const renderFixture = async (): Promise<void> => {
      /** 外壳容器节点。 */
      const shellElement = shellRef.current;
      /** 正文挂载容器节点。 */
      const outputElement = outputRef.current;
      if (!shellElement || !outputElement) {
        return;
      }

      try {
        // 关键步骤：动态 import 让渲染器（含 mermaid / shiki）单独分包，只在本页加载。
        /** 延迟加载的渲染器和界面语言函数，仅在预览页使用。 */
        const [renderer, { setActiveLocaleFromHost }] = await Promise.all([
          import("@scribdown/markdown-renderer"),
          import("@scribdown/shared")
        ]);

        // 关键步骤：fixture 从站点静态资源读取而非打进 bundle，
        // 这样直接编辑 public 下的 Markdown 就能刷新看到效果。
        /** fixture 请求响应。 */
        const fixtureResponse = await fetch(withBase(localeConfig.fixturePath));
        if (!fixtureResponse.ok) {
          throw new Error(`fixture 加载失败：HTTP ${fixtureResponse.status}`);
        }
        // 关键步骤：路径写错时开发服务器会回落到 SPA 的 index.html 并同样返回 200，
        // 仅靠 response.ok 判断会把 HTML 外壳当 Markdown 渲染，故按 content-type 再拦一道。
        if (fixtureResponse.headers.get("content-type")?.includes("html")) {
          throw new Error(`fixture 路径未命中静态资源，收到的是 HTML：${fixtureResponse.url}`);
        }
        /** fixture 的 Markdown 源文本。 */
        const markdownSource = await fixtureResponse.text();
        if (!isActive) {
          return;
        }

        // 关键步骤：按当前文档页语言同步渲染器与工具栏文案，保持站内语言一致。
        setActiveLocaleFromHost(localeConfig.rendererLocale);

        /** 本地存储中显式保存的主题偏好；未设置时延续文档站当前明暗状态。 */
        const storedThemePreference = renderer.readStoredThemePreference(document);
        if (storedThemePreference !== undefined) {
          syncDocsThemePreference(storedThemePreference);
        }

        outputElement.innerHTML = await renderer.renderMarkdown(markdownSource);
        if (!isActive) {
          return;
        }
        renderer.hydrateMarkdown(outputElement);
        renderer.mountMarkdownToolbar(shellElement, {
          hostLocale: localeConfig.rendererLocale,
          themePreference: storedThemePreference,
          onThemeChange: (preference) => {
            renderer.saveThemePreference(document, preference);
            syncDocsThemePreference(preference);
          },
          onExportPdf: () => renderer.withPreparedMarkdownForPrint(outputElement)
        });
        setStatus("ready");
      } catch (error) {
        if (isActive) {
          setStatus("error");
        }
        console.error("[scribdown] 渲染预览失败", error);
      }
    };

    void renderFixture();

    return () => {
      isActive = false;
    };
  }, [localeConfig.fixturePath, localeConfig.rendererLocale]);

  return (
    <div className="scribdown-page render-preview">
      {/* 关键步骤：blank 页没有 Rspress 顶栏，需自带返回入口；
          固定在左上角，与右上角的渲染器工具栏错开。 */}
      <a className="render-preview__back" href={withBase(localeConfig.backHref)}>
        {localeConfig.backLabel}
      </a>
      {status !== "ready" && (
        <p className="render-preview__status" role="status">
          {status === "loading" ? localeConfig.loadingText : localeConfig.errorText}
        </p>
      )}
      {/* 关键步骤：外壳与正文的层级同各宿主保持一致 —— 工具栏挂在外壳上建立 flex 布局根，
          正文单独一层，第三方临时节点（如 mermaid 测量 div）不会成为 flex item 挤压正文。 */}
      <div ref={shellRef}>
        <main className="scribdown-app">
          <article className="scribdown-markdown" ref={outputRef} />
        </main>
      </div>
    </div>
  );
}
