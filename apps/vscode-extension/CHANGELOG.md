# scribdown-markdown-preview

## 1.1.0

### Minor Changes

- 3025a05: 升级 1–5 级标题手绘视觉样式并完成跨包架构整理：

  - 为 1–5 级标题统一增加落在文字下方的递进变细蜡笔下划线（麦穗 → 草地 → 天空 → 暮紫 → 陶土），并在标题右侧新增随字号等比缩放且带确定性随机旋转的三道手绘短直线高光（`crayon-heading-sparks.svg`），6 级标题保持素净；同步适配打印导出与日夜双主题。
  - 整理 `@scribdown/ui-handdrawn` 四层样式目录并抽离可复用手绘 CSS 原语（新增 `./styles/primitives.css` 导出，兼容原有 `./styles/tokens.css` 与 `./styles/brushes.css` 入口）。
  - 重构 `@scribdown/markdown-renderer` 为 `pipeline / hydrate / shell / shared` 四层结构，新增 `@scribdown/markdown-renderer/pipeline` 子路径导出与 `patchMarkdownHtml`、`findAnchorTargetElement` 公共能力，拆分 `@scribdown/shared` 类名契约并整理浏览器扩展与 VS Code 扩展的协议与控制器模块。

### Patch Changes

- 8e9d1ba: 更新 VS Code 扩展 README 为 v1.0「手稿」版本（英文主文档并新增简体中文版本），同步最新核心特性、配置说明与界面预览图，并清理过期的旧版截图。
- Updated dependencies [3025a05]
  - @scribdown/markdown-renderer@1.1.0
  - @scribdown/shared@1.1.0
  - @scribdown/ui-handdrawn@1.1.0

## 1.0.0

### Major Changes

- ded56fa: 全面重构「手稿（Manuscript）」视觉画风并增强工具栏与全屏阅读体验：

  - 统一钢笔、铅笔、蜡笔与纸纹画材资产及手绘 UI 图标，上线日间「柔和宣纸」与夜间「月夜森林」护眼双主题，正文纸张挂载定位孔与四角构图角线，引入统一确定性随机因子驱动边框、列表、语言标签、图片胶带与失败图标的手绘自然扰动。
  - 重构代码块、表格、引用块、GitHub 提示块、手绘 Mermaid 铅笔节点与主题色蜡笔滚动条，行内装饰改用零 JS 纯 CSS 跨行渲染，并同步对齐浏览器插件 Popup 手稿样式。
  - 浮动工具栏新增「主题切换（跟随系统 / 浅色 / 深色）」与「最小化菜单」能力并实现浏览器插件、VS Code 扩展与文档预览页三端同步，精简紧凑度滑块交互。
  - 优化图片与 Mermaid 全屏查看器为紧凑单行顶栏与极窄 8px 视口留白，全屏支持 1.0 贴边撑满（纯矢量 Mermaid 无损放大，图片小图最高 2x 防止模糊）。

### Patch Changes

- ded56fa: 修复 VS Code 预览中引用块透出宿主深色背景的问题，并调整 `calc()` 单位乘法顺序以规避 esbuild 压缩导致照片胶带与任务复选框随机旋转失效。
- ded56fa: 重构手绘边框为九宫格圆角拼贴并按内容确定性错开四边平铺相位；优化正文纸片载体边缘与贴桌层次，并将引用块与提示块左侧笔触色条改为直角收边。
- Updated dependencies [ded56fa]
- Updated dependencies [ded56fa]
- Updated dependencies [ded56fa]
  - @scribdown/ui-handdrawn@1.0.0
  - @scribdown/markdown-renderer@1.0.0
  - @scribdown/shared@1.0.0

## 0.11.1

### Patch Changes

- eb4e434: 修复正文内联宽幅横向 Mermaid 图表出现大块上下留白的问题，容器高度现按图表适配宽度后的实际高度自适应收缩。
- Updated dependencies [eb4e434]
  - @scribdown/markdown-renderer@0.10.1
  - @scribdown/shared@0.9.1
  - @scribdown/ui-handdrawn@0.8.1

## 0.11.0

### Minor Changes

- b3d6dde: 浏览器扩展与 VS Code 预览新增「导出 PDF」入口，沿用当前主题与阅读密度。打印时会展开折叠内容，等待图片、字体和 Mermaid 图表就绪，并为宽表、长代码和大图调整分页布局。

### Patch Changes

- Updated dependencies [b3d6dde]
  - @scribdown/markdown-renderer@0.10.0
  - @scribdown/shared@0.9.0
  - @scribdown/ui-handdrawn@0.8.0

## 0.10.0

### Minor Changes

- d9a93c4: 新增阅读紧凑程度滑块，与页面宽度统一归入“排版”分组。支持在 75%–150% 范围内按 5% 步进实时调整正文行距和内容间距，并记住选择。

  滑块复用手绘 SVG 轨道与涂鸦手柄，菜单、目录和折叠块箭头改用 Rough.js 重绘的单色双线图标，保持跨端视觉一致。

### Patch Changes

- Updated dependencies [d9a93c4]
  - @scribdown/markdown-renderer@0.9.0
  - @scribdown/shared@0.8.0
  - @scribdown/ui-handdrawn@0.7.0

## 0.9.0

### Minor Changes

- b843d66: 新增数学公式渲染：基于 remark-math 与 KaTeX 支持 `$…$` 行内公式、`$$…$$` 块级公式与 ` ```math ` 围栏，KaTeX 样式与字体随包离线加载；按 Pandoc 规则避免把货币金额识别为公式，非法公式保留原文并局部提示，块级公式支持横向滚动与复制原文，选中公式复制时写入 TeX 源码。

### Patch Changes

- Updated dependencies [b843d66]
  - @scribdown/shared@0.7.0
  - @scribdown/markdown-renderer@0.8.0
  - @scribdown/ui-handdrawn@0.6.0

## 0.8.0

### Minor Changes

- cdf8600: 新增提示块渲染：支持 GitHub `> [!NOTE]` 等五种引用提示与 `::: tip` 冒号容器（含自定义标题和 `::: details` 折叠块），并提供手绘边框、语义色与明暗主题样式；普通引用的侧边笔触改为随主题强调色着色。

### Patch Changes

- ae5e095: 用 Rough.js 重绘多处图标，手绘感更强：无序列表圆点按嵌套层级在墨点、圆圈、方块之间循环切换，任务列表复选框及勾选标记、GitHub 提示块图标、目录折叠箭头均重新绘制；图片、视频、Mermaid 渲染失败时改用统一的「破损画框」图标；`<details>` 与 `::: details` 折叠块的标题复用目录的手绘展开 / 收起箭头。
- Updated dependencies [ae5e095]
- Updated dependencies [cdf8600]
  - @scribdown/shared@0.6.0
  - @scribdown/markdown-renderer@0.7.0
  - @scribdown/ui-handdrawn@0.5.0

## 0.7.7

### Patch Changes

- 02323d5: 修复生产构建未压缩的问题，扩展包体积从 14.34MB 降至 1.82MB。

  构建此前依赖 `NODE_ENV=production` 判定生产模式，但仓库中没有任何脚本设置过该变量，导致发布产物长期未压缩，并且把 8MB 的 sourcemap 一并打进 vsix。现改为默认按生产构建，仅 `tsup --watch`（dev）产出未压缩的调试产物。

- Updated dependencies [02323d5]
  - @scribdown/ui-handdrawn@0.4.0
  - @scribdown/markdown-renderer@0.6.7

## 0.7.6

### Patch Changes

- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
  - @scribdown/ui-handdrawn@0.3.4
  - @scribdown/markdown-renderer@0.6.6

## 0.7.5

### Patch Changes

- Updated dependencies [d8dca11]
  - @scribdown/ui-handdrawn@0.3.3
  - @scribdown/markdown-renderer@0.6.5

## 0.7.4

### Patch Changes

- Updated dependencies [b472972]
  - @scribdown/markdown-renderer@0.6.4
  - @scribdown/shared@0.5.2
  - @scribdown/ui-handdrawn@0.3.2

## 0.7.3

### Patch Changes

- Updated dependencies [7293500]
  - @scribdown/markdown-renderer@0.6.3

## 0.7.2

### Patch Changes

- Updated dependencies [0824a4b]
- Updated dependencies [ccd56f4]
  - @scribdown/markdown-renderer@0.6.2
  - @scribdown/shared@0.5.1

## 0.7.1

### Patch Changes

- ea8155b: 修正 VS Code 插件对内部包的依赖声明（`devDependencies` → `dependencies`），使渲染器 / 视觉包的改动能联动 bump 版本并触发商店发布；同时补发上一轮遗漏的 Mermaid 主题配色与缩放交互优化。

## 0.7.0

### Minor Changes

- 2374a9b: 目录侧栏支持拖拽调整宽度：侧栏与正文之间新增调宽手柄，支持鼠标 / 触摸拖拽、键盘方向键微调、双击恢复默认宽度，结果按 localStorage 持久化，窗口缩放时按宿主宽度占比自动夹取。

### Patch Changes

- 21eb8d3: 工具栏目录按钮区分展开与收起态：展开时图标切换为带左向箭头的收起图标，按钮底色加深、着强调色并显示一条下划线，tooltip 与 `aria-label` 同步切换为「关闭目录」，`aria-expanded` 反映当前状态。展开态样式由「更多」按钮一并复用。

## 0.6.1

### Patch Changes

- f16c649: 修复 Marketplace 页面预览截图 404：vsce 改写 README 相对链接时只认 `repository.url`（仓库根）而忽略 `repository.directory`，`../docs/public/ui-render.png` 拼接后被 URL 归一化吃掉 ref 段。改由 `scripts/vsce.mjs` 从 `repository` 字段推导 `--baseImagesUrl` 与 `--baseContentUrl` 并指向扩展子目录，打包与发布共用同一份基址。

## 0.6.0

### Minor Changes

- 194b3b4: 浏览器插件迁移至 WXT 构建体系，并支持按网站分别保存界面语言偏好。VS Code 预览新增语言设置；共享 i18n 与 Markdown 工具栏新增语言偏好解析、切换及宿主同步接口。

### Patch Changes

- 1757947: Scribdown 界面新增繁体中文、日语、韩语、西班牙语、法语、德语、巴西葡萄牙语与俄语支持。语言选择器仅展示显式语言，未设置偏好时自动跟随宿主应用语言；同时修复多语言列表的视口适配、光标状态与开合动画。

## 0.5.0

### Minor Changes

- f07b8eb: 引入 shared/i18n 统一文案，浏览器插件与 VS Code 插件接入多语言，manifest 文案由 sync:i18n 生成，默认兜底 en。

## 0.4.0

### Minor Changes

- 06611b0: 光标同步高亮支持表格行级粒度：渲染核心为表格行标注 `data-source-line`，光标落在表格内时高亮精确到所在行而非整张表；高亮浮层按祖先横向滚动容器裁剪，宽表格横向滚动时不再溢出边界或错位。

## 0.3.0

### Minor Changes

- 085661e: 预览内跨文件链接支持锚点定位：点击 `foo.md#章节` 打开目标文件后，预览自动平滑滚动到对应标题；同文件带锚点链接同样生效，中文锚点做原文与解码双重匹配。

## 0.2.0

### Minor Changes

- 3a0f949: 预览中的链接点击按类型分流：工作区内文件在编辑器中打开，外部链接交由系统浏览器处理。同时修复 .md 文件被注册为其他 language id 时无法识别预览的问题。

## 0.1.0

### Minor Changes

- 26c2bea: 首个公开发布。渲染核心、共享常量与手绘视觉组件以公共包形式发布到 npm；浏览器插件与 VS Code 插件接入统一的版本编排与发布流程。
