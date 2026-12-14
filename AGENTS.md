# Scribdown

## 项目定位

Scribdown 提供统一的 Markdown 渲染体验，覆盖浏览器插件与 VS Code 插件，复用同一套渲染核心与视觉组件。

## 仓库结构

```text
.
├── apps/
│   ├── browser-extension/        # 浏览器插件（WXT + React + Vite）
│   ├── docs/                     # Rspress 文档站点（中英文双语 + 渲染预览页）
│   └── vscode-extension/         # VS Code 预览插件
├── packages/
│   ├── markdown-renderer/        # Markdown → 安全 HTML 渲染核心与交互 hydration
│   ├── ui-handdrawn/             # 手绘风格视觉组件、Token 与 SVG 资产
│   └── shared/                   # 常量、枚举、跨端命名与多语言文案目录
├── scripts/                      # 自动化脚本（图标、i18n 清单同步、演示录制）
├── tests/e2e/                    # Playwright E2E
├── design/source/                # 设计源文件（.pen，仅通过 Pencil MCP 读写）
├── turbo.json
└── pnpm-workspace.yaml
```

## 环境基线

- Node.js：`24.18.0`（`mise.toml`）
- pnpm：`11.4.0`

```bash
mise install   # 安装固定工具链（Node 24.18.0 / pnpm 11.4.0）
pnpm install   # 安装工作区依赖
```

## 常用命令

```bash
pnpm run dev            # 并行启动所有 apps dev
pnpm run build          # 全工作区构建
pnpm run test           # 单元测试（Vitest）
pnpm run e2e            # Playwright E2E（首次需 pnpm exec playwright install）
pnpm run lint           # ESLint 检查
pnpm run typecheck      # TypeScript 类型检查
pnpm run format         # Prettier 格式检查
pnpm run demo:record    # 自动录制 README 演示 MP4 与 GIF（支持 --locale=zh-CN）
```

> `packages/*` 为 Just-in-Time 内部包，`exports` 直接指向 `src` 的 TS/CSS 源码，无构建步骤；`dev` 可直接启动，无需先 `build`。其余脚本（`clean` / `changeset` / `version-packages` / `release`）见根 `package.json`。

## 本地调试

- **浏览器插件**：执行 `pnpm run dev` 后，打开 `chrome://extensions`，开启「开发者模式」，加载 `apps/browser-extension/.output/chrome-mv3-dev` 目录。
- **VS Code 插件**：在 VS Code 中打开仓库根目录，按 `F5` 启动扩展开发宿主，在新窗口执行命令 `Scribdown: Open Scribdown Preview`。
- **文档站**：执行 `pnpm --filter @scribdown/docs dev` 单独启动本地文档服务（端口 `9174`）。

## 架构约束

- **应用层优先依赖 `packages/*`**，不在 `apps/*` 中重复实现渲染或组件逻辑。
- **常量和枚举必须复用 `@scribdown/shared`**，禁止硬编码或在其他包重新定义。
- **平台差异仅在 `apps/*` 落地**，`packages/markdown-renderer` 保持跨端一致。
- **渲染安全默认可开关**：用户输入内容渲染时统一开启 `sanitizeHtml`；Webview / 浏览器宿主中不直接拼接不可信 HTML。

## UI 验证约定

改动可能影响渲染效果时，进入文档站的渲染预览页 http://127.0.0.1:9174/scribdown/ui-design/render-preview，
如果没有启动，则在根目录执行 `pnpm run dev` 启动验证。

> 该页用真实渲染器（`@scribdown/markdown-renderer`）渲染 `apps/docs/public/fixtures/markdown-fixture.md`（英文页 `/en/ui-design/render-preview` 渲染 `markdown-fixture.en.md`），
> 与浏览器插件 / VS Code Webview 走同一条渲染链路；改动 `packages/*` 源码后由 dev server 直接热更新。

## 技术栈与参考文档

- **技术栈**：`TypeScript` · `React` · `remark` / `rehype` · `Shiki` · `Mermaid` · `KaTeX` · `WXT` · `Rspress` · `Vitest` · `Playwright` · `pnpm workspace` · `Turborepo`
- **架构与模块**：[`apps/docs/dev/architecture.md`](./apps/docs/dev/architecture.md) · [`apps/docs/dev/modules.md`](./apps/docs/dev/modules.md)
- **快速上手与排错**：[`apps/docs/guide/quick-start.md`](./apps/docs/guide/quick-start.md)
- **设计资产**：[`design/README.md`](./design/README.md)
- **内部工程笔记**：[`wiki/Home.md`](./wiki/Home.md)
