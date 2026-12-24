---
"@scribdown/browser-extension": minor
"scribdown-markdown-preview": minor
"@scribdown/markdown-renderer": minor
"@scribdown/shared": minor
"@scribdown/ui-handdrawn": minor
---

升级 1–5 级标题手绘视觉样式并完成跨包架构整理：

- 为 1–5 级标题统一增加落在文字下方的递进变细蜡笔下划线（麦穗 → 草地 → 天空 → 暮紫 → 陶土），并在标题右侧新增随字号等比缩放且带确定性随机旋转的三道手绘短直线高光（`crayon-heading-sparks.svg`），6 级标题保持素净；同步适配打印导出与日夜双主题。
- 整理 `@scribdown/ui-handdrawn` 四层样式目录并抽离可复用手绘 CSS 原语（新增 `./styles/primitives.css` 导出，兼容原有 `./styles/tokens.css` 与 `./styles/brushes.css` 入口）。
- 重构 `@scribdown/markdown-renderer` 为 `pipeline / hydrate / shell / shared` 四层结构，新增 `@scribdown/markdown-renderer/pipeline` 子路径导出与 `patchMarkdownHtml`、`findAnchorTargetElement` 公共能力，拆分 `@scribdown/shared` 类名契约并整理浏览器扩展与 VS Code 扩展的协议与控制器模块。
