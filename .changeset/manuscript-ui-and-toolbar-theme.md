---
"@scribdown/browser-extension": major
"scribdown-markdown-preview": major
"@scribdown/markdown-renderer": major
"@scribdown/shared": major
"@scribdown/ui-handdrawn": major
---

全面重构「手稿（Manuscript）」视觉画风并增强工具栏与全屏阅读体验：

- 统一钢笔、铅笔、蜡笔与纸纹画材资产及手绘 UI 图标，上线日间「柔和宣纸」与夜间「月夜森林」护眼双主题，正文纸张挂载定位孔与四角构图角线，引入统一确定性随机因子驱动边框、列表、语言标签、图片胶带与失败图标的手绘自然扰动。
- 重构代码块、表格、引用块、GitHub 提示块、手绘 Mermaid 铅笔节点与主题色蜡笔滚动条，行内装饰改用零 JS 纯 CSS 跨行渲染，并同步对齐浏览器插件 Popup 手稿样式。
- 浮动工具栏新增「主题切换（跟随系统 / 浅色 / 深色）」与「最小化菜单」能力并实现浏览器插件、VS Code 扩展与文档预览页三端同步，精简紧凑度滑块交互。
- 优化图片与 Mermaid 全屏查看器为紧凑单行顶栏与极窄 8px 视口留白，全屏支持 1.0 贴边撑满（纯矢量 Mermaid 无损放大，图片小图最高 2x 防止模糊）。
