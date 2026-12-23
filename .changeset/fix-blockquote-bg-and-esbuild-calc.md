---
"@scribdown/ui-handdrawn": patch
"@scribdown/browser-extension": patch
"scribdown-markdown-preview": patch
---

修复 VS Code 预览中引用块透出宿主深色背景的问题，并调整 `calc()` 单位乘法顺序以规避 esbuild 压缩导致照片胶带与任务复选框随机旋转失效。
