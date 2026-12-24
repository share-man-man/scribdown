# 模块说明

## packages/markdown-renderer

跨端 Markdown 渲染与交互核心，按生命周期拆分为四个内部层次，并同时提供完整入口与纯 Node 管线子路径入口：

| 目录 / 文件     | 职责                                                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts`  | 完整公共入口：导出 `renderMarkdown`、`hydrateMarkdown`、`patchMarkdownHtml`、`mountMarkdownToolbar`、`withPreparedMarkdownForPrint`、`findAnchorTargetElement`、主题与排版密度工具                                                                                                          |
| `src/pipeline/` | 纯渲染管线（对应 `@scribdown/markdown-renderer/pipeline` 子路径，零 DOM 依赖）：`index.ts`、`sanitize.ts`、`highlight/`（Shiki 代码高亮）、`plugins/`（Callout、数学公式、目录、Frontmatter、媒体图注、源码行标注等 remark/rehype 插件）                                                    |
| `src/hydrate/`  | 浏览器 DOM 交互增强：`code-block.ts`、`frame.ts`、`math.ts`、`tables.ts`、`toc.ts`、`print.ts`、`print-tables.ts`、`media/`（图片/视频降级与图片灯箱查看器）、`mermaid/`（懒加载渲染、手绘节点修饰与缩放查看器）                                                                            |
| `src/shell/`    | 浮动页面工具栏与目录侧栏：`mount.ts`、`toc-drawer.ts`、`toc-resizer.ts`、`scrollspy.ts`、`more-menu.ts`、`popover-select.ts`、`preferences.ts`                                                                                                                                              |
| `src/shared/`   | 跨模块复用的底层基础设施：`patch-dom.ts`（`morphdom` 增量更新封装）、`dialog-host.ts`（模态框宿主）、`pan-zoom-controller.ts`（图片与 Mermaid 共用缩放拖拽控制器）、`copy-control.ts`、`viewer-controls.ts`、`ui-icon.ts`、`anchor.ts`、`content-density.ts`、`theme.ts`、`safe-storage.ts` |

**主要导出**

```ts
// 纯渲染管线（Node 与浏览器通用）
import { renderMarkdown } from "@scribdown/markdown-renderer/pipeline";

// 完整客户端渲染、增量更新与页面交互
import {
  renderMarkdown,
  hydrateMarkdown,
  patchMarkdownHtml,
  mountMarkdownToolbar,
  withPreparedMarkdownForPrint,
  resolveMarkdownPreviewThemeClass,
  findAnchorTargetElement
} from "@scribdown/markdown-renderer";
```

## packages/ui-handdrawn

手绘视觉样式库，采用四层 CSS 架构与显式原语复用模型，不含 React 组件耦合：

| 目录 / 文件                 | 职责                                                                                                                                                                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles.css`            | 完整样式总入口（依次聚合 `base` → `primitives` → `content` → `overlays`）                                                                                                                                                              |
| `src/styles/primitives.css` | 轻量原语入口（仅聚合 `base/tokens.css`、`base/brushes.css` 与 `primitives/*`，供 Popup 等非正文界面按需引入）                                                                                                                          |
| `src/styles/base/`          | 设计 Token、日夜主题色板、画笔纹理变量、宿主重置与页面纸张壳层                                                                                                                                                                         |
| `src/styles/primitives/`    | 可复用手绘原语：九宫格边框（`frame.css`）、直角出头框（`frame-cross.css`）、斜排线顶栏（`chrome-bar.css`）、蜡笔悬停与色带（`crayon-effects.css`）、纸张四角构图线（`sheet-trim.css`）、滚动条、复制按钮、查看器控件与单色 SVG UI 图标 |
| `src/styles/content/`       | 正文排版与各 Markdown 块样式（代码块、表格、引用、提示块、目录、公式、Mermaid、图片/视频、Frontmatter、折叠块等）                                                                                                                      |
| `src/styles/overlays/`      | 浮动工具栏与侧栏（`toolbar.css`）、全屏灯箱查看器（`image-viewer.css`）与打印排版样式（`print.css`）                                                                                                                                   |
| `src/assets/`               | 手绘笔触、边框、图标与错误态 SVG 资产                                                                                                                                                                                                  |

## packages/shared

跨端基础共享层，作为所有 DOM 契约、常量、枚举与多语言文案的单一真源：

| 目录 / 文件                               | 职责                                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/class-names.ts` & `src/class-names/` | 按 `primitives.ts`、`content.ts`、`shell.ts`、`attributes.ts` 分类的 DOM class 名、`data-*` 属性与 CSS 变量契约 |
| `src/constants.ts` & `src/enums.ts`       | 项目名称、命令 ID、语言/平台/渲染安全枚举及通用常量                                                             |
| `src/theme.ts` & `src/density.ts`         | 主题偏好枚举与校验、正文紧凑度档位与步进归一化（`normalizeContentDensity`）                                     |
| `src/callouts.ts` & `src/math.ts`         | 语义提示块类型表与数学公式安全白名单常量                                                                        |
| `src/i18n/`                               | 多语言类型契约、中英文文案目录、语言偏好解析与运行时翻译器 `t()`                                                |

## apps/browser-extension

基于 WXT 的 Manifest V3 浏览器插件宿主：

| 目录 / 文件                     | 职责                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `wxt.config.ts`                 | WXT 构建配置、扩展权限与清单声明                                                                                               |
| `src/entrypoints/`              | WXT 自动识别的扩展入口：`background.ts`、`file.content.ts`、`web.content.ts`、`popup.html`、`viewer.html`                      |
| `src/background/`               | Service Worker 后台逻辑（扩展设置与消息处理）                                                                                  |
| `src/content/`                  | 网页 / 本地 `.md` 文件拦截识别、原地渲染、跳转 Viewer 与源文件轮询热更新                                                       |
| `src/viewer/`                   | 独立预览页运行时（`page.ts`）与源 URL 解析（`source-url.ts`）                                                                  |
| `src/rendering/`                | 浏览器端文档渲染适配层（调用 `renderMarkdown`、`patchMarkdownHtml`、`mountMarkdownToolbar`）                                   |
| `src/popup/`                    | React 编写的扩展弹窗设置界面（`main.tsx`、`Popup.tsx`、`popup.css`，直接复用 `@scribdown/ui-handdrawn/styles/primitives.css`） |
| `src/config/` & `src/messages/` | 扩展存储键、语言/主题同步配置与运行时消息类型                                                                                  |

## apps/vscode-extension

VS Code Markdown 预览插件宿主，明确划分为 Node 扩展主进程、共享消息协议与 Webview 浏览器运行时三部分：

| 目录 / 文件                 | 职责                                                                                                                                                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/extension.ts`          | 插件激活 / 停用入口，注册 `scribdown.openPreview` 命令与配置监听                                                                                                                                                                                                   |
| `src/preview-controller.ts` | 预览面板控制器：调用 `@scribdown/markdown-renderer/pipeline` 渲染、管理双向滚动/光标同步、相对链接与锚点路由及打印快照                                                                                                                                             |
| `src/preview-shell-html.ts` | Webview 固定 HTML 壳层、CSP nonce 策略与精简启动脚本生成                                                                                                                                                                                                           |
| `src/document-utils.ts`     | Markdown 文档识别、语言设置读写、资源根目录解析与编辑器行号换算                                                                                                                                                                                                    |
| `src/preview-assets.ts`     | 预览资源路径与本地链接解析工具                                                                                                                                                                                                                                     |
| `src/print-preview.ts`      | 临时回环 HTTP 服务，托管独立浏览器打印页与受限本地媒体                                                                                                                                                                                                             |
| `src/protocol/messages.ts`  | Extension ↔ Webview 双向消息联合类型、固定节点 ID 常量与共享校验解析器（单一真源）                                                                                                                                                                                 |
| `src/webview/`              | Webview 浏览器运行时：`runtime.ts`（主协调器）、`scroller.ts`（平滑滚动容器抽象）、`source-line-anchors.ts`（源码行锚点索引与插值）、`cursor-highlight.ts`（光标高亮与离屏提示浮层）、`link-interceptor.ts`（捕获阶段链接拦截）、`print-page.ts`（独立打印页挂载） |
| `tsup.config.ts`            | 扩展主进程 CJS 单文件打包 + esbuild 内联 Webview 样式与 IIFE 运行时脚本                                                                                                                                                                                            |

## apps/docs

基于 Rspress 的中英文文档站点，同时承担本地 UI 渲染验证职责：

- `ui-design/render-preview`（中文）与 `en/ui-design/render-preview`（英文）直接加载 `@scribdown/markdown-renderer` 与 `@scribdown/ui-handdrawn`，以真实渲染链路渲染 `public/fixtures/markdown-fixture*.md`。

## scripts 与 tests/e2e

- `scripts/`：包含多端图标生成（`build-icons.sh`）、Chrome/VS Code 多语言清单同步（`sync-i18n-manifests.mjs`）、README 演示录制（`record-readme-demo.mjs`）与 VS Code 打包封装（`vsce.mjs`）。
- `tests/e2e/`：基于 Playwright 的渲染与导出 PDF 打印链路回归测试。
