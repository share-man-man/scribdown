<p align="center">
  <img src="./assets/icon.png" width="76" alt="Scribdown logo" />
</p>

<h1 align="center">Scribdown Markdown Preview</h1>

<p align="center">
  在 VS Code 中像手绘笔记般预览 Markdown，与 Scribdown 浏览器插件保持一致的纸感阅读体验。
</p>

<p align="center">
  <a href="./README.md">English</a> | <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://share-man-man.github.io/scribdown/"><strong>在线文档站</strong></a> ·
  <a href="https://chromewebstore.google.com/detail/scribdown/cfdaapmbiekdlifhkikehddnbdppfjoa">Chrome 浏览器插件</a> ·
  <a href="https://github.com/share-man-man/scribdown">GitHub 仓库</a> ·
  <a href="https://github.com/share-man-man/scribdown/issues">问题反馈</a>
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/f37b2c48-38c3-438d-9aaf-960721abe7cb" alt="Scribdown 功能演示动图" width="100%" />
</p>

## 核心特性

- **手稿宣纸与月夜森林双主题**：柔和宣纸纸纹、钢笔/铅笔/蜡笔三笔触体系与月夜森林冷调夜读模式，自动跟随系统并支持在工具栏一键切换。
- **实时预览与编辑联动**：编辑 Markdown 时增量刷新并原地保留滚动位置；支持编辑器与预览双向滚动同步、光标所在内容块与表格行级高亮（视口外给出方向提示），切换 Markdown 标签时自动跟随预览。
- **丰富 Markdown 与图表支持**：表格（含原始 Markdown 一键复制）、六级手绘无序列表、任务清单、脚注、YAML 元数据卡片、GitHub 提示块（`[!NOTE]` 等）与 `::: tip` / `::: details` 折叠容器、蜡笔荧光高亮、相纸胶带图片与全屏查看、Shiki 代码高亮（固定行号与一键复制）、离线 KaTeX 数学公式，以及支持缩放、拖拽和全屏查看的手绘 Mermaid 图表。
- **顺手阅读工具**：可折叠且支持拖拽调宽的多级目录侧栏、页面宽度与阅读紧凑度（75%–150%）调节、工具栏最小化收纳、预览内查找（`Cmd/Ctrl+F`）以及 10 种界面语言。
- **工作区链接与 PDF 导出**：点击相对路径链接直接在编辑器中打开目标文件，支持同文件与跨文件标题锚点定位（如 `foo.md#章节`），外链交由默认浏览器打开；支持干净的分页 PDF 导出，宽表格自动按列分组并重复首列。
- **安全且注重隐私**：内置双层 HTML 安全过滤并配合严格 Webview CSP；完全本地运行，无账号、无埋点、无统计，与 [Scribdown Chrome 插件](https://chromewebstore.google.com/detail/scribdown/cfdaapmbiekdlifhkikehddnbdppfjoa) 共享一致的阅读体验。

## 界面预览

### 暖纸排版与目录导览

柔和纸感底色与手绘边框，配合可折叠、可调宽的多级目录侧栏，长文档也能快速定位章节。

<p align="center">
  <img src="https://github.com/user-attachments/assets/074902ed-b74d-4ad0-9166-5fc9eafa1112" alt="Scribdown 正文排版与目录侧栏" width="100%" />
</p>

### 代码高亮与一键复制

清晰的语法着色搭配固定行号列与手绘语言标签，右上角点击即复制。

<p align="center">
  <img src="https://github.com/user-attachments/assets/c5fd1bec-9df2-44e4-bd00-dbe9fddd9ef7" alt="Scribdown 代码高亮与复制按钮" width="100%" />
</p>

### 图表就地渲染与缩放查看

流程图与序列图直接呈现，内置缩放、拖拽与全屏查看控制。

<p align="center">
  <img src="https://github.com/user-attachments/assets/b577ecd3-bc98-4c7d-ad2d-d5551eacc047" alt="Scribdown Mermaid 图表渲染" width="100%" />
</p>

## 使用方式

1. 在 VS Code 中打开任意 Markdown（`.md`）文件。
2. 通过以下任一入口打开侧边预览：
   - 命令面板执行 **Scribdown: Open Scribdown Preview**（中文界面为 **Scribdown: 打开 Scribdown 预览**）；
   - 点击编辑器右上角标题栏的 Scribdown 预览图标；
   - 在编辑器内右键菜单选择 **Open Scribdown Preview**。
3. 编辑文档即可实时刷新预览；切换到其他 Markdown 文件时，预览会自动跟随绑定。
4. 通过右上角浮动工具栏可展开目录侧栏、调节页面宽度与阅读紧凑度、切换主题或界面语言、最小化工具栏；点击 **更多 → 导出 PDF** 会在默认浏览器打开打印页，选择打印机或 **另存为 PDF** 即可保存。

## 配置项

| 配置项               | 说明                                                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scribdown.language` | 选择界面语言（`en`、`zh-CN`、`zh-TW`、`ja`、`ko`、`es`、`fr`、`de`、`pt-BR`、`ru`）。未设置时自动跟随 VS Code 界面语言，也可在预览工具栏中实时切换。 |

## 环境要求

- VS Code `^1.90.0`

---

基于 [MIT 协议](./LICENSE) 开源。
