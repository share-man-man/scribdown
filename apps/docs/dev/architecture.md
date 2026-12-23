# 架构设计

## Monorepo 结构

```text
.
├── apps/
│   ├── browser-extension/        # 浏览器插件宿主（WXT + React Popup + 原生 DOM 预览）
│   ├── vscode-extension/         # VS Code 插件宿主（Node 扩展进程 + Webview 运行时）
│   └── docs/                     # Rspress 文档站（中英文双语 + 真实渲染预览页）
├── packages/
│   ├── markdown-renderer/        # Markdown 渲染管线、DOM hydration 与浮动工具栏
│   ├── ui-handdrawn/             # 四层手绘 CSS 视觉系统、Token 与 SVG 笔触资产
│   └── shared/                   # 跨端 DOM 契约、常量、枚举与多语言文案目录
├── scripts/                      # 图标构建、i18n 清单同步、演示录制与打包脚本
├── tests/e2e/                    # Playwright 端到端回归测试
└── design/                       # 手绘设计资产与源文件
```

## 包依赖关系

```mermaid
flowchart LR
  BE["apps/browser-extension"] --> MR["packages/markdown-renderer"]
  BE --> UI["packages/ui-handdrawn"]
  BE --> SH["packages/shared"]
  VS_HOST["apps/vscode-extension (Node 宿主)"] --> MR_PIPE["packages/markdown-renderer/pipeline"]
  VS_HOST --> SH
  VS_WEB["apps/vscode-extension (Webview)"] --> MR
  VS_WEB --> UI
  VS_WEB --> SH
  DOCS["apps/docs"] --> MR
  DOCS --> UI
  DOCS --> SH
  MR --> SH
  MR_PIPE --> SH
  UI --> SH
```

- **Node 宿主与浏览器运行时解耦**：`@scribdown/markdown-renderer/pipeline` 仅包含纯文本到安全 HTML 的转换逻辑，不含任何 DOM hydration、工具栏、Mermaid 或 `morphdom` 代码，供 VS Code 扩展主进程按需引入。
- **样式按需分层引入**：`@scribdown/ui-handdrawn/styles.css` 提供完整正文、工具栏与浮层样式；`@scribdown/ui-handdrawn/styles/primitives.css` 仅提供设计 Token 与基础手绘原语，供扩展 Popup 等轻量页面复用。

## 渲染与交互管线

```mermaid
flowchart TD
  MD["Markdown 文本"] --> REMARK["remark 插件链 (GFM / Math / Callout / TOC / SourceLine)"]
  REMARK --> REHYPE["remark-rehype + rehype-raw + rehype-sanitize"]
  REHYPE --> PURIFY["DOMPurify 双重安全清洗"]
  PURIFY --> TYPESET["KaTeX 公式排版 + Shiki 语法高亮"]
  TYPESET --> HTML["安全 HTML 输出"]
  HTML --> PATCH["patchMarkdownHtml (morphdom 增量合并)"]
  PATCH --> HYDRATE["hydrateMarkdown (代码块 / 表格 / 媒体 / Mermaid / 数学 / 打印)"]
  HYDRATE --> SHELL["mountMarkdownToolbar (浮动工具栏 + 目录侧栏)"]
```

## 分层职责

| 层级         | 路径                         | 职责                                                                                                       |
| ------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 应用宿主层   | `apps/*`                     | 宿主生命周期接入、扩展配置与存储、跨进程消息桥接与平台差异适配                                             |
| 渲染与交互层 | `packages/markdown-renderer` | `pipeline/` 纯渲染管线、`hydrate/` DOM 交互增强、`shell/` 浮动工具栏、`shared/` 通用运行时工具             |
| 视觉样式层   | `packages/ui-handdrawn`      | `base/` 基础 Token 与壳层、`primitives/` 可复用手绘原语、`content/` 正文块样式、`overlays/` 浮层与打印样式 |
| 基础契约层   | `packages/shared`            | 跨端 DOM class/data 属性契约、常量、枚举、主题/紧凑度校验与多语言文案目录                                  |

## 关键架构约束

- **应用层优先复用 `packages/*`**：不在 `apps/*` 中重复实现渲染、DOM 增量更新、缩放查看器或样式原语逻辑。
- **DOM 与常量单一真源**：所有跨端 class 名、`data-*` 属性、CSS 自定义属性、常量与枚举统一定义在 `@scribdown/shared`，禁止在其他包硬编码或重复声明。
- **平台差异下沉到宿主**：平滑滚动、文件链接路由、本地存储同步与独立打印页托管等平台差异通过注入选项或宿主模块落地，渲染核心保持跨端一致。
- **默认双重清洗**：`renderMarkdown` 固定开启 `rehype-sanitize` 结构白名单与 `DOMPurify` 字符串清洗，防止不可信 Markdown 注入脚本。
- **JIT 内部源码包**：`packages/*` 的 `exports` 直接指向 `src/` 源码，开发态无需预构建即可由各宿主 dev server 直接热更新；对外发包时再由 `tsup` 产出构建产物。

## 工程化

| 工具              | 职责                                               |
| ----------------- | -------------------------------------------------- |
| mise              | 锁定 Node.js 与 pnpm 版本基线                      |
| pnpm workspace    | 工作区依赖管理                                     |
| Turborepo         | 任务编排与构建缓存                                 |
| WXT + Vite        | 浏览器插件多入口构建与开发热重载                   |
| tsup + esbuild    | 共享包发包产物与 VS Code 扩展主进程 / Webview 打包 |
| Rspress           | 双语文档站与真实渲染预览页                         |
| Changesets        | 版本管理与发布变更记录                             |
| Vitest            | 单元测试                                           |
| Playwright        | 浏览器与打印端到端测试                             |
| ESLint + Prettier | 代码质量检查与格式化                               |
