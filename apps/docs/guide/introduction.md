# 产品介绍

Scribdown 是一个以**手绘风格**为核心视觉语言的 Markdown 渲染器，可作为浏览器插件与 VS Code 插件运行，为 Markdown 内容提供统一、安全、差异化的阅读体验。

## 产品定位

| 维度     | 说明                                                                           |
| -------- | ------------------------------------------------------------------------------ |
| 阅读体验 | 稳定、清晰地呈现 Markdown 内容，兼顾可读性与视觉表现                           |
| 多端一致 | 浏览器插件与 VS Code 插件共用同一渲染核心，壳层行为差异不影响正文规则          |
| 手绘风格 | 纸感纹理、手绘线条、低饱和配色、克制动效——在保证阅读效率的前提下构建差异化体验 |
| 安全默认 | 原始 HTML 经双层清洗，外链与不可信资源失败时稳定降级                           |

## 适用场景

- 浏览器中的 Markdown 预览
- VS Code 中的 Markdown 预览
- 需要统一视觉语言和安全渲染策略的宿主环境

## 文档入口

- [快速上手](./quick-start.md)：安装、构建、开发与调试流程
- [设计导览](../ui-design/overview.md)：视觉目标、Token、组件规范与出图参考
- [开发文档](../dev/architecture.md)：仓库结构、依赖关系与渲染实现

## 支持平台

- **浏览器插件**：Chrome、Edge、Firefox（基于 WebExtension API）
- **编辑器插件**：VS Code Extension（Webview 预览容器）

## 核心能力

- Markdown 全语法手稿画风渲染（CommonMark、GFM、Frontmatter、提示块、数学公式、手绘 Mermaid 图表）
- 统一确定性随机因子驱动的手绘边框、列表图标、语言标签、图片宽胶带与失败态图标
- 工具栏支持目录侧栏、页面宽度、紧凑度调节、一键切换主题（跟随系统 / 柔和宣纸 / 月夜森林）与最小化收纳
- 图片与 Mermaid 紧凑顶栏全屏查看器（1.0 贴边撑满、纯矢量无损放大）与双层 HTML 安全清洗

## 效果预览

### 手稿宣纸排版与目录侧栏

![手稿宣纸排版与目录侧栏](https://github.com/user-attachments/assets/074902ed-b74d-4ad0-9166-5fc9eafa1112)

### 代码高亮与一键复制

![代码高亮与一键复制](https://github.com/user-attachments/assets/c5fd1bec-9df2-44e4-bd00-dbe9fddd9ef7)

### 手绘 Mermaid 图表

![手绘 Mermaid 图表](https://github.com/user-attachments/assets/b577ecd3-bc98-4c7d-ad2d-d5551eacc047)

### 浏览器插件手稿弹窗

![浏览器插件手稿弹窗](https://github.com/user-attachments/assets/92e94a40-ae73-4987-9329-e46d2c360014)

## 导出 PDF

在浏览器扩展或 VS Code 扩展的 Markdown 预览中，点击右上角的「更多」→「导出 PDF」。浏览器扩展直接打开打印对话框，VS Code 扩展会在默认浏览器打开打印页。在打印对话框中选择打印机即可打印，选择「另存为 PDF」即可保存文件。

打印使用 Markdown 预览的正文样式，按所选纸张和页边距重新排版。折叠内容会展开，长代码可以换行，正文可选中复制。需要印出纸色和纹理时，在浏览器打印对话框中开启「背景图形」。

字段很多的 Markdown 表格会在 PDF 中按原始列序分组。每组都重复第一列，并标明本组包含的列范围。把编号或名称放在第一列，读者就能在不同组里找到同一条记录。
