import { defineConfig, type UserConfig } from "@rspress/core";

/** 主题同步组件路径：把 Rspress 的 rp-dark 同步成 Scribdown 的主题 class。 */
const themeSyncComponentPath = new URL("./components/ThemeSync.tsx", import.meta.url).pathname;

/**
 * 文档站配置：
 * - 默认语言为简体中文（`zh`，挂载于站点根路径 `/scribdown/`，保持已有页面链接稳定）；
 * - 英文版本（`en`）挂载于 `/scribdown/en/`，与中文文档一一对应。
 */
const docsConfig: UserConfig = {
  root: ".",
  outDir: "dist",
  title: "Scribdown",
  description: "手绘风格 Markdown 渲染器",
  lang: "zh",
  base: "/scribdown/",
  logo: "/logo.svg",
  locales: [
    {
      lang: "zh",
      label: "简体中文",
      title: "Scribdown",
      description: "手绘风格 Markdown 渲染器"
    },
    {
      lang: "en",
      label: "English",
      title: "Scribdown",
      description: "Hand-drawn Markdown renderer for browsers and VS Code"
    }
  ],
  route: {
    cleanUrls: true,
    // 文档根目录即当前应用目录，排除站点配置、组件、样式与静态资源目录，避免误识别成路由页面。
    exclude: [
      "rspress.config.ts",
      "dist/**",
      ".rspress/**",
      "styles/**",
      "components/**",
      "public/**"
    ]
  },
  // 关键步骤：以全局 UI 组件形式挂载主题同步，使明暗切换对文档正文与渲染预览页同时生效。
  plugins: [
    {
      name: "scribdown-theme-sync",
      globalUIComponents: [themeSyncComponentPath]
    }
  ],
  globalStyles: new URL("./styles/index.css", import.meta.url).pathname,
  i18nSource: {
    languagesText: { zh: "语言", en: "Languages" },
    versionsText: { zh: "版本", en: "Versions" },
    themeText: { zh: "主题", en: "Theme" },
    copyMarkdownText: { zh: "复制 Markdown", en: "Copy Markdown" },
    copyMarkdownLinkText: { zh: "复制页面链接", en: "Copy Page Link" },
    openInText: { zh: "打开方式", en: "Open in" },
    menuTitle: { zh: "菜单", en: "Menu" },
    outlineTitle: { zh: "本页内容", en: "On This Page" },
    scrollToTopText: { zh: "回到顶部", en: "Scroll to Top" },
    lastUpdatedText: { zh: "最后更新", en: "Last Updated" },
    lastUpdatedAuthorText: { zh: "更新者", en: "Author" },
    prevPageText: { zh: "上一页", en: "Previous Page" },
    nextPageText: { zh: "下一页", en: "Next Page" },
    editLinkText: { zh: "编辑此页", en: "Edit This Page" },
    sourceCodeText: { zh: "源码", en: "Source" },
    searchPlaceholderText: { zh: "搜索文档", en: "Search Docs" },
    searchPanelCancelText: { zh: "取消", en: "Cancel" },
    searchNoResultsText: { zh: "未找到结果", en: "No results found" },
    searchSuggestedQueryText: { zh: "建议搜索", en: "Try searching for" },
    "overview.filterNameText": { zh: "筛选", en: "Filter" },
    "overview.filterPlaceholderText": { zh: "筛选内容", en: "Filter content" },
    "overview.filterNoResultText": { zh: "没有匹配结果", en: "No matching results" },
    codeButtonGroupCopyButtonText: { zh: "复制代码", en: "Copy Code" },
    codeButtonGroupWrapButtonText: { zh: "自动换行", en: "Wrap Lines" },
    notFoundText: { zh: "页面未找到", en: "Page Not Found" },
    takeMeHomeText: { zh: "返回首页", en: "Take Me Home" },
    promptCopyText: { zh: "复制", en: "Copy" },
    promptCopiedText: { zh: "已复制", en: "Copied" },
    promptExpandText: { zh: "展开", en: "Expand" },
    promptCollapseText: { zh: "收起", en: "Collapse" }
  },
  markdown: {
    link: {
      // Markdown fixture 中的 URL 编码脚注由渲染器原样保留，不应当作为站内页面校验。
      // 手稿画风原型是 public/ 下的静态页（由 scripts/build-manuscript-prototype.mjs 生成），不是路由页面。
      checkDeadLinks: {
        excludes: ["./%E", "/ui-design/manuscript-prototype.html"]
      }
    }
  },
  themeConfig: {
    locales: [
      {
        lang: "zh",
        label: "简体中文",
        nav: [
          { text: "指南", link: "/guide/introduction" },
          { text: "UI设计", link: "/ui-design/overview" },
          { text: "开发文档", link: "/dev/architecture" }
        ],
        sidebar: {
          "/guide/": [
            {
              text: "指南",
              items: [
                { text: "产品介绍", link: "/guide/introduction" },
                { text: "快速上手", link: "/guide/quick-start" }
              ]
            }
          ],
          "/ui-design/": [
            {
              text: "总览",
              items: [
                { text: "设计导览", link: "/ui-design/overview" },
                { text: "手稿画风", link: "/ui-design/manuscript" }
              ]
            },
            {
              text: "设计基础",
              items: [{ text: "Token 系统", link: "/ui-design/tokens" }]
            },
            {
              text: "组件与交互",
              items: [{ text: "组件规范", link: "/ui-design/components" }]
            },
            {
              text: "设计执行",
              items: [
                { text: "Pencil 执行规范", link: "/ui-design/pencil-guide" },
                { text: "渲染预览", link: "/ui-design/render-preview" }
              ]
            }
          ],
          "/dev/": [
            {
              text: "开发文档",
              items: [
                { text: "架构设计", link: "/dev/architecture" },
                { text: "模块说明", link: "/dev/modules" }
              ]
            }
          ]
        }
      },
      {
        lang: "en",
        label: "English",
        nav: [
          { text: "Guide", link: "/en/guide/introduction" },
          { text: "UI Design", link: "/en/ui-design/overview" },
          { text: "Development", link: "/en/dev/architecture" }
        ],
        sidebar: {
          "/en/guide/": [
            {
              text: "Guide",
              items: [
                { text: "Introduction", link: "/en/guide/introduction" },
                { text: "Quick Start", link: "/en/guide/quick-start" }
              ]
            }
          ],
          "/en/ui-design/": [
            {
              text: "Overview",
              items: [
                { text: "Design Overview", link: "/en/ui-design/overview" },
                { text: "Manuscript Style", link: "/en/ui-design/manuscript" }
              ]
            },
            {
              text: "Foundations",
              items: [{ text: "Design Tokens", link: "/en/ui-design/tokens" }]
            },
            {
              text: "Components & Interaction",
              items: [{ text: "Component Spec", link: "/en/ui-design/components" }]
            },
            {
              text: "Execution",
              items: [
                { text: "Pencil Guide", link: "/en/ui-design/pencil-guide" },
                { text: "Live Render Preview", link: "/en/ui-design/render-preview" }
              ]
            }
          ],
          "/en/dev/": [
            {
              text: "Development",
              items: [
                { text: "Architecture", link: "/en/dev/architecture" },
                { text: "Modules", link: "/en/dev/modules" }
              ]
            }
          ]
        }
      }
    ],
    socialLinks: [
      {
        icon: "github",
        mode: "link",
        content: "https://github.com/share-man-man/scribdown"
      }
    ]
  }
};

export default defineConfig(docsConfig);
