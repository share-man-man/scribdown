import {
  applyContentDensity,
  hydrateMarkdown,
  withPreparedMarkdownForPrint
} from "@scribdown/markdown-renderer";
import {
  FRAME_CLASS_NAME,
  SCRIBDOWN_MARKDOWN_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_CLASS_NAME,
  SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME,
  setActiveLocaleFromHost,
  t
} from "@scribdown/shared";

/**
 * 在独立浏览器页面中排版文档并打开打印对话框，取消后可用同一按钮重试。
 * @param article 扩展宿主渲染并清洗过的 Markdown 正文。
 */
export function mountPrintPage(article: HTMLElement): void {
  setActiveLocaleFromHost(document.documentElement.lang);
  applyContentDensity(document, Number(document.documentElement.dataset.scribdownDensity));
  // 关键步骤：先挂载图表、代码块和宽表的 beforeprint 分组，再等待资源就绪。
  hydrateMarkdown(article);
  /** 使用共享工具栏外壳，让打印样式自动隐藏此页的操作控件。 */
  const toolbar = document.createElement("div");
  toolbar.classList.add(SCRIBDOWN_TOOLBAR_CLASS_NAME, FRAME_CLASS_NAME);
  /** 浏览器阻止自动打印或用户取消后，保留一个手动打印入口。 */
  const button = document.createElement("button");
  button.type = "button";
  button.className = SCRIBDOWN_TOOLBAR_MENU_ITEM_CLASS_NAME;
  toolbar.append(button);
  document.body.prepend(toolbar);

  /** 等待图片、字体及图表完成后打印，离开对话框时恢复按钮。 */
  async function printArticle(): Promise<void> {
    button.disabled = true;
    button.textContent = t("toolbar.exportPdfPreparing");
    try {
      await withPreparedMarkdownForPrint(article);
    } finally {
      button.textContent = t("toolbar.exportPdf");
      button.disabled = false;
    }
  }

  button.addEventListener("click", printArticle);
  void printArticle();
}

// 仅宿主打印页的外部 defer 脚本带有此标记，共用该脚本的编辑器预览按原入口启动。
if (document.currentScript?.hasAttribute("data-scribdown-print")) {
  /** 页面框架内的正文节点，与用户在 Markdown 中写入的元素分开定位。 */
  const article = document.querySelector<HTMLElement>(
    `body > main > article.${SCRIBDOWN_MARKDOWN_CLASS_NAME}`
  );
  if (article) mountPrintPage(article);
}
