# @scribdown/browser-extension

## 1.1.0

### Minor Changes

- 3025a05: 升级 1–5 级标题手绘视觉样式并完成跨包架构整理：

  - 为 1–5 级标题统一增加落在文字下方的递进变细蜡笔下划线（麦穗 → 草地 → 天空 → 暮紫 → 陶土），并在标题右侧新增随字号等比缩放且带确定性随机旋转的三道手绘短直线高光（`crayon-heading-sparks.svg`），6 级标题保持素净；同步适配打印导出与日夜双主题。
  - 整理 `@scribdown/ui-handdrawn` 四层样式目录并抽离可复用手绘 CSS 原语（新增 `./styles/primitives.css` 导出，兼容原有 `./styles/tokens.css` 与 `./styles/brushes.css` 入口）。
  - 重构 `@scribdown/markdown-renderer` 为 `pipeline / hydrate / shell / shared` 四层结构，新增 `@scribdown/markdown-renderer/pipeline` 子路径导出与 `patchMarkdownHtml`、`findAnchorTargetElement` 公共能力，拆分 `@scribdown/shared` 类名契约并整理浏览器扩展与 VS Code 扩展的协议与控制器模块。

### Patch Changes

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

## 0.8.1

### Patch Changes

- eb4e434: 修复正文内联宽幅横向 Mermaid 图表出现大块上下留白的问题，容器高度现按图表适配宽度后的实际高度自适应收缩。
- Updated dependencies [eb4e434]
  - @scribdown/markdown-renderer@0.10.1
  - @scribdown/shared@0.9.1
  - @scribdown/ui-handdrawn@0.8.1

## 0.8.0

### Minor Changes

- b3d6dde: 浏览器扩展与 VS Code 预览新增「导出 PDF」入口，沿用当前主题与阅读密度。打印时会展开折叠内容，等待图片、字体和 Mermaid 图表就绪，并为宽表、长代码和大图调整分页布局。

### Patch Changes

- Updated dependencies [b3d6dde]
  - @scribdown/markdown-renderer@0.10.0
  - @scribdown/shared@0.9.0
  - @scribdown/ui-handdrawn@0.8.0

## 0.7.0

### Minor Changes

- d9a93c4: 新增阅读紧凑程度滑块，与页面宽度统一归入“排版”分组。支持在 75%–150% 范围内按 5% 步进实时调整正文行距和内容间距，并记住选择。

  滑块复用手绘 SVG 轨道与涂鸦手柄，菜单、目录和折叠块箭头改用 Rough.js 重绘的单色双线图标，保持跨端视觉一致。

### Patch Changes

- Updated dependencies [d9a93c4]
  - @scribdown/markdown-renderer@0.9.0
  - @scribdown/shared@0.8.0
  - @scribdown/ui-handdrawn@0.7.0

## 0.6.0

### Minor Changes

- b843d66: 新增数学公式渲染：基于 remark-math 与 KaTeX 支持 `$…$` 行内公式、`$$…$$` 块级公式与 ` ```math ` 围栏，KaTeX 样式与字体随包离线加载；按 Pandoc 规则避免把货币金额识别为公式，非法公式保留原文并局部提示，块级公式支持横向滚动与复制原文，选中公式复制时写入 TeX 源码。

### Patch Changes

- Updated dependencies [b843d66]
  - @scribdown/shared@0.7.0
  - @scribdown/markdown-renderer@0.8.0
  - @scribdown/ui-handdrawn@0.6.0

## 0.5.0

### Minor Changes

- cdf8600: 新增提示块渲染：支持 GitHub `> [!NOTE]` 等五种引用提示与 `::: tip` 冒号容器（含自定义标题和 `::: details` 折叠块），并提供手绘边框、语义色与明暗主题样式；普通引用的侧边笔触改为随主题强调色着色。

### Patch Changes

- ae5e095: 用 Rough.js 重绘多处图标，手绘感更强：无序列表圆点按嵌套层级在墨点、圆圈、方块之间循环切换，任务列表复选框及勾选标记、GitHub 提示块图标、目录折叠箭头均重新绘制；图片、视频、Mermaid 渲染失败时改用统一的「破损画框」图标；`<details>` 与 `::: details` 折叠块的标题复用目录的手绘展开 / 收起箭头。
- Updated dependencies [ae5e095]
- Updated dependencies [cdf8600]
  - @scribdown/shared@0.6.0
  - @scribdown/markdown-renderer@0.7.0
  - @scribdown/ui-handdrawn@0.5.0

## 0.4.7

### Patch Changes

- 02323d5: 按 URL 协议拆分 content script，http(s) 页面的注入脚本从 7.70MB 降至 6.1KB。

  MV3 声明式 content script 只能是单文件、无法按需分包，此前 file:// 与 http(s):// 共用一个入口，导致每个 http(s) 的 `.md` 页面都要下载并解析整份渲染核心，而这条路径实际只需要跳转到扩展 viewer。现拆为两个入口：`file.content.ts` 保留就地渲染，`web.content.ts` 仅做跳转。

- Updated dependencies [02323d5]
  - @scribdown/ui-handdrawn@0.4.0
  - @scribdown/markdown-renderer@0.6.7

## 0.4.6

### Patch Changes

- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
  - @scribdown/ui-handdrawn@0.3.4
  - @scribdown/markdown-renderer@0.6.6

## 0.4.5

### Patch Changes

- Updated dependencies [d8dca11]
  - @scribdown/ui-handdrawn@0.3.3
  - @scribdown/markdown-renderer@0.6.5

## 0.4.4

### Patch Changes

- Updated dependencies [b472972]
  - @scribdown/markdown-renderer@0.6.4
  - @scribdown/shared@0.5.2
  - @scribdown/ui-handdrawn@0.3.2

## 0.4.3

### Patch Changes

- 66cf3ad: 修正弹窗说明气泡的三角指向：三角现在稳定对齐到 `?` 按钮中心，不再随 label 文案长度偏移。
- 7293500: 修复浏览器插件在文档内容更新后重新渲染时，阅读位置跳回顶部、Mermaid 全屏与图片放大失效的问题。插件改为与 VS Code 预览一致的 morphdom 增量更新，未变化的内容原地保留；全屏查看器在宿主重建页面后也能自动恢复可用。
- Updated dependencies [7293500]
  - @scribdown/markdown-renderer@0.6.3

## 0.4.2

### Patch Changes

- ccd56f4: 更新 Chrome 应用商店摘要文案：10 种语言的扩展描述由只讲视觉风格改为说明实际能力（就地渲染 .md 网页与本地 Markdown 文件、代码高亮、Mermaid 图表、目录导航），各语言均控制在商店 132 字符上限内。VS Code 插件描述未改动。
- Updated dependencies [0824a4b]
- Updated dependencies [ccd56f4]
  - @scribdown/markdown-renderer@0.6.2
  - @scribdown/shared@0.5.1

## 0.4.1

### Patch Changes

- Updated dependencies [9fbad1f]
  - @scribdown/markdown-renderer@0.6.1
  - @scribdown/ui-handdrawn@0.3.1

## 0.4.0

### Minor Changes

- 2374a9b: 目录侧栏支持拖拽调整宽度：侧栏与正文之间新增调宽手柄，支持鼠标 / 触摸拖拽、键盘方向键微调、双击恢复默认宽度，结果按 localStorage 持久化，窗口缩放时按宿主宽度占比自动夹取。

### Patch Changes

- 21eb8d3: 工具栏目录按钮区分展开与收起态：展开时图标切换为带左向箭头的收起图标，按钮底色加深、着强调色并显示一条下划线，tooltip 与 `aria-label` 同步切换为「关闭目录」，`aria-expanded` 反映当前状态。展开态样式由「更多」按钮一并复用。
- Updated dependencies [d1f1d10]
- Updated dependencies [21eb8d3]
- Updated dependencies [2374a9b]
- Updated dependencies [21eb8d3]
- Updated dependencies [b25f0b8]
  - @scribdown/markdown-renderer@0.6.0
  - @scribdown/ui-handdrawn@0.3.0
  - @scribdown/shared@0.5.0

## 0.3.0

### Minor Changes

- 1757947: Scribdown 界面新增繁体中文、日语、韩语、西班牙语、法语、德语、巴西葡萄牙语与俄语支持。语言选择器仅展示显式语言，未设置偏好时自动跟随宿主应用语言；同时修复多语言列表的视口适配、光标状态与开合动画。
- 194b3b4: 浏览器插件迁移至 WXT 构建体系，并支持按网站分别保存界面语言偏好。VS Code 预览新增语言设置；共享 i18n 与 Markdown 工具栏新增语言偏好解析、切换及宿主同步接口。

### Patch Changes

- Updated dependencies [1757947]
- Updated dependencies [194b3b4]
- Updated dependencies [35e7035]
- Updated dependencies [646e7ca]
  - @scribdown/shared@0.4.0
  - @scribdown/markdown-renderer@0.5.0
  - @scribdown/ui-handdrawn@0.2.2

## 0.2.1

### Patch Changes

- d40ff16: 修复 Chrome 发布流程（V2 上传状态判断）后重新发布浏览器插件。

## 0.2.0

### Minor Changes

- f07b8eb: 引入 shared/i18n 统一文案，浏览器插件与 VS Code 插件接入多语言，manifest 文案由 sync:i18n 生成，默认兜底 en。

### Patch Changes

- Updated dependencies [f07b8eb]
  - @scribdown/shared@0.3.0
  - @scribdown/markdown-renderer@0.4.1

## 0.1.4

### Patch Changes

- 7571ec3: 发布流程改用 Google Service Account 鉴权，弃用 OAuth refresh_token。

## 0.1.3

### Patch Changes

- Updated dependencies [06611b0]
  - @scribdown/markdown-renderer@0.4.0

## 0.1.2

### Patch Changes

- Updated dependencies [085661e]
- Updated dependencies [085661e]
  - @scribdown/markdown-renderer@0.3.0
  - @scribdown/ui-handdrawn@0.2.1

## 0.1.1

### Patch Changes

- 3a0f949: 修复渲染器静态资源未随插件暴露及相对路径 URL 解析问题；修复文件轮询可能产生重复定时器的问题。源码目录按功能重组，行为不变。
- Updated dependencies [3a0f949]
- Updated dependencies [3a0f949]
  - @scribdown/markdown-renderer@0.2.0
  - @scribdown/shared@0.2.0
  - @scribdown/ui-handdrawn@0.2.0

## 0.1.0

### Minor Changes

- 26c2bea: 首个公开发布。渲染核心、共享常量与手绘视觉组件以公共包形式发布到 npm；浏览器插件与 VS Code 插件接入统一的版本编排与发布流程。

### Patch Changes

- Updated dependencies [26c2bea]
  - @scribdown/markdown-renderer@0.1.0
  - @scribdown/ui-handdrawn@0.1.0
  - @scribdown/shared@0.1.0
