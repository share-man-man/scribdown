# @scribdown/markdown-renderer

## 1.1.0

### Minor Changes

- 3025a05: 升级 1–5 级标题手绘视觉样式并完成跨包架构整理：

  - 为 1–5 级标题统一增加落在文字下方的递进变细蜡笔下划线（麦穗 → 草地 → 天空 → 暮紫 → 陶土），并在标题右侧新增随字号等比缩放且带确定性随机旋转的三道手绘短直线高光（`crayon-heading-sparks.svg`），6 级标题保持素净；同步适配打印导出与日夜双主题。
  - 整理 `@scribdown/ui-handdrawn` 四层样式目录并抽离可复用手绘 CSS 原语（新增 `./styles/primitives.css` 导出，兼容原有 `./styles/tokens.css` 与 `./styles/brushes.css` 入口）。
  - 重构 `@scribdown/markdown-renderer` 为 `pipeline / hydrate / shell / shared` 四层结构，新增 `@scribdown/markdown-renderer/pipeline` 子路径导出与 `patchMarkdownHtml`、`findAnchorTargetElement` 公共能力，拆分 `@scribdown/shared` 类名契约并整理浏览器扩展与 VS Code 扩展的协议与控制器模块。

### Patch Changes

- Updated dependencies [3025a05]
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

- ded56fa: 重构手绘边框为九宫格圆角拼贴并按内容确定性错开四边平铺相位；优化正文纸片载体边缘与贴桌层次，并将引用块与提示块左侧笔触色条改为直角收边。
- Updated dependencies [ded56fa]
- Updated dependencies [ded56fa]
- Updated dependencies [ded56fa]
  - @scribdown/ui-handdrawn@1.0.0
  - @scribdown/shared@1.0.0

## 0.10.1

### Patch Changes

- eb4e434: 修复正文内联宽幅横向 Mermaid 图表出现大块上下留白的问题，容器高度现按图表适配宽度后的实际高度自适应收缩。
- Updated dependencies [eb4e434]
  - @scribdown/shared@0.9.1
  - @scribdown/ui-handdrawn@0.8.1

## 0.10.0

### Minor Changes

- b3d6dde: 浏览器扩展与 VS Code 预览新增「导出 PDF」入口，沿用当前主题与阅读密度。打印时会展开折叠内容，等待图片、字体和 Mermaid 图表就绪，并为宽表、长代码和大图调整分页布局。

### Patch Changes

- Updated dependencies [b3d6dde]
  - @scribdown/shared@0.9.0
  - @scribdown/ui-handdrawn@0.8.0

## 0.9.0

### Minor Changes

- d9a93c4: 新增阅读紧凑程度滑块，与页面宽度统一归入“排版”分组。支持在 75%–150% 范围内按 5% 步进实时调整正文行距和内容间距，并记住选择。

  滑块复用手绘 SVG 轨道与涂鸦手柄，菜单、目录和折叠块箭头改用 Rough.js 重绘的单色双线图标，保持跨端视觉一致。

### Patch Changes

- Updated dependencies [d9a93c4]
  - @scribdown/shared@0.8.0
  - @scribdown/ui-handdrawn@0.7.0

## 0.8.0

### Minor Changes

- b843d66: 新增数学公式渲染：基于 remark-math 与 KaTeX 支持 `$…$` 行内公式、`$$…$$` 块级公式与 ` ```math ` 围栏，KaTeX 样式与字体随包离线加载；按 Pandoc 规则避免把货币金额识别为公式，非法公式保留原文并局部提示，块级公式支持横向滚动与复制原文，选中公式复制时写入 TeX 源码。

### Patch Changes

- Updated dependencies [b843d66]
  - @scribdown/shared@0.7.0
  - @scribdown/ui-handdrawn@0.6.0

## 0.7.0

### Minor Changes

- ae5e095: 用 Rough.js 重绘多处图标，手绘感更强：无序列表圆点按嵌套层级在墨点、圆圈、方块之间循环切换，任务列表复选框及勾选标记、GitHub 提示块图标、目录折叠箭头均重新绘制；图片、视频、Mermaid 渲染失败时改用统一的「破损画框」图标；`<details>` 与 `::: details` 折叠块的标题复用目录的手绘展开 / 收起箭头。
- cdf8600: 新增提示块渲染：支持 GitHub `> [!NOTE]` 等五种引用提示与 `::: tip` 冒号容器（含自定义标题和 `::: details` 折叠块），并提供手绘边框、语义色与明暗主题样式；普通引用的侧边笔触改为随主题强调色着色。

### Patch Changes

- Updated dependencies [ae5e095]
- Updated dependencies [cdf8600]
  - @scribdown/shared@0.6.0
  - @scribdown/ui-handdrawn@0.5.0

## 0.6.7

### Patch Changes

- Updated dependencies [02323d5]
  - @scribdown/ui-handdrawn@0.4.0

## 0.6.6

### Patch Changes

- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
- Updated dependencies [aa0fa64]
  - @scribdown/ui-handdrawn@0.3.4

## 0.6.5

### Patch Changes

- Updated dependencies [d8dca11]
  - @scribdown/ui-handdrawn@0.3.3

## 0.6.4

### Patch Changes

- b472972: 表格复制保留原始 Markdown 格式，Mermaid 复制包含完整代码围栏。统一正文和全屏图表的拖拽、选择、缩放和复制行为，各场景独立维护状态，并移除 DOM 中重复的 Mermaid 源码与 SVG 缓存。
- Updated dependencies [b472972]
  - @scribdown/shared@0.5.2
  - @scribdown/ui-handdrawn@0.3.2

## 0.6.3

### Patch Changes

- 7293500: 修复浏览器插件在文档内容更新后重新渲染时，阅读位置跳回顶部、Mermaid 全屏与图片放大失效的问题。插件改为与 VS Code 预览一致的 morphdom 增量更新，未变化的内容原地保留；全屏查看器在宿主重建页面后也能自动恢复可用。

## 0.6.2

### Patch Changes

- 0824a4b: 修复 Mermaid 长文案字体测量裁切问题，并区分分组与节点的背景层级。
- Updated dependencies [ccd56f4]
  - @scribdown/shared@0.5.1

## 0.6.1

### Patch Changes

- 9fbad1f: 优化 Mermaid 项目主题配色、指针锚点缩放和拖拽模式滚轮交互。
- Updated dependencies [9fbad1f]
  - @scribdown/ui-handdrawn@0.3.1

## 0.6.0

### Minor Changes

- 2374a9b: 目录侧栏支持拖拽调整宽度：侧栏与正文之间新增调宽手柄，支持鼠标 / 触摸拖拽、键盘方向键微调、双击恢复默认宽度，结果按 localStorage 持久化，窗口缩放时按宿主宽度占比自动夹取。
- 21eb8d3: 工具栏目录按钮区分展开与收起态：展开时图标切换为带左向箭头的收起图标，按钮底色加深、着强调色并显示一条下划线，tooltip 与 `aria-label` 同步切换为「关闭目录」，`aria-expanded` 反映当前状态。展开态样式由「更多」按钮一并复用。
- b25f0b8: 统一图片与 Mermaid 的查看器控件：新增可复用的按钮、连体缩放组与图标，Mermaid 行内及全屏视图支持选择 / 拖拽模式、缩放、重置、源码复制与失败态精简，图片全屏复用同一套缩放交互。同时为表格增加 TSV 复制入口，并仅在 hover、键盘聚焦或触屏场景展示。

### Patch Changes

- d1f1d10: 优化 Mermaid 与图片查看器的缩放体验：Mermaid 根据图表文字和视口尺寸计算自适应放大上限，缩放步进随当前倍率动态变化；全屏与非全屏视图稳定预留滚动条空间，并在达到缩放边界后停止重复焦点修正，避免滚动条闪烁和视图漂移。
- Updated dependencies [d1f1d10]
- Updated dependencies [21eb8d3]
- Updated dependencies [2374a9b]
- Updated dependencies [21eb8d3]
- Updated dependencies [b25f0b8]
  - @scribdown/ui-handdrawn@0.3.0
  - @scribdown/shared@0.5.0

## 0.5.0

### Minor Changes

- 1757947: Scribdown 界面新增繁体中文、日语、韩语、西班牙语、法语、德语、巴西葡萄牙语与俄语支持。语言选择器仅展示显式语言，未设置偏好时自动跟随宿主应用语言；同时修复多语言列表的视口适配、光标状态与开合动画。
- 194b3b4: 浏览器插件迁移至 WXT 构建体系，并支持按网站分别保存界面语言偏好。VS Code 预览新增语言设置；共享 i18n 与 Markdown 工具栏新增语言偏好解析、切换及宿主同步接口。

### Patch Changes

- Updated dependencies [1757947]
- Updated dependencies [194b3b4]
- Updated dependencies [35e7035]
- Updated dependencies [646e7ca]
  - @scribdown/shared@0.4.0
  - @scribdown/ui-handdrawn@0.2.2

## 0.4.1

### Patch Changes

- f07b8eb: 引入 shared/i18n 统一文案，浏览器插件与 VS Code 插件接入多语言，manifest 文案由 sync:i18n 生成，默认兜底 en。
- Updated dependencies [f07b8eb]
  - @scribdown/shared@0.3.0

## 0.4.0

### Minor Changes

- 06611b0: 光标同步高亮支持表格行级粒度：渲染核心为表格行标注 `data-source-line`，光标落在表格内时高亮精确到所在行而非整张表；高亮浮层按祖先横向滚动容器裁剪，宽表格横向滚动时不再溢出边界或错位。

## 0.3.0

### Minor Changes

- 085661e: 标题锚点 slug 换用 github-slugger，与 GitHub / VS Code 内置预览完全对齐：空格逐个替换为连字符、不再合并（如「聊天 / 新建对话首页」→ `聊天--新建对话首页`），按 GitHub 惯例书写的 `#锚点` 均可命中；重复标题去重与空标题回退行为不变。渲染核心内部同步迁移 unified 官方生态（unist-util-visit、mdast-util-to-string、hast-util-classnames、@types/mdast 官方类型与自定义节点注册），渲染输出不变。

### Patch Changes

- 085661e: 工具栏「更多」菜单的「关于」改为原生链接：VS Code Webview 中经链接拦截器转交扩展进程打开系统浏览器（原 window.open 被沙箱禁用而静默失败），浏览器宿主走原生新标签页；菜单项样式兼容链接形态。
- Updated dependencies [085661e]
  - @scribdown/ui-handdrawn@0.2.1

## 0.2.0

### Minor Changes

- 3a0f949: 新增 YAML frontmatter 元数据卡片渲染：渲染核心解析文档头部 frontmatter 并输出元数据卡片，共享包补充相关常量，手绘组件包提供配套卡片样式。同时将渲染核心拆分为按功能划分的模块，行为保持不变。

### Patch Changes

- 3a0f949: Shiki 语法按需懒加载，减小初始加载体积并加快首次渲染。
- Updated dependencies [3a0f949]
  - @scribdown/shared@0.2.0
  - @scribdown/ui-handdrawn@0.2.0

## 0.1.0

### Minor Changes

- 26c2bea: 首个公开发布。渲染核心、共享常量与手绘视觉组件以公共包形式发布到 npm；浏览器插件与 VS Code 插件接入统一的版本编排与发布流程。

### Patch Changes

- Updated dependencies [26c2bea]
  - @scribdown/ui-handdrawn@0.1.0
  - @scribdown/shared@0.1.0
