import {
  MERMAID_FIGURE_LOADING_CLASS_NAME,
  PRINT_RESOURCE_TIMEOUT_MS,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  type MarkdownPreviewThemeClassName,
  t
} from "@scribdown/shared";

/** 正在准备打印的正文；同一篇预览连续点击时共用本轮任务。 */
const pendingPrints = new WeakMap<HTMLElement, Promise<void>>();

/**
 * 读取预览主题，宿主显式选择的主题优先于系统偏好。
 * @param ownerDocument 当前屏幕预览所属的文档。
 * @returns 当前生效的明暗主题类名。
 */
export function resolveMarkdownPreviewThemeClass(
  ownerDocument: Document
): MarkdownPreviewThemeClassName {
  /** 外观与主题样式表都以根元素上的主题类为准。 */
  const classes = ownerDocument.documentElement.classList;
  if (classes.contains(SCRIBDOWN_THEME_DARK_CLASS_NAME)) return SCRIBDOWN_THEME_DARK_CLASS_NAME;
  if (classes.contains(SCRIBDOWN_THEME_LIGHT_CLASS_NAME)) return SCRIBDOWN_THEME_LIGHT_CLASS_NAME;
  return ownerDocument.defaultView?.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? SCRIBDOWN_THEME_DARK_CLASS_NAME
    : SCRIBDOWN_THEME_LIGHT_CLASS_NAME;
}

/**
 * 等待正文中已有的图片完成加载或切换到其错误占位。
 * @param image 正文图片元素。
 * @param signal 本轮准备结束时移除仍未触发的监听。
 */
function waitForImage(image: HTMLImageElement, signal: AbortSignal): Promise<void> | undefined {
  if (image.complete) return;
  return new Promise((resolve) => {
    /** load 和 error 都代表图片已得到确定的输出。 */
    const settle = (): void => resolve();
    image.addEventListener("load", settle, { once: true, signal });
    image.addEventListener("error", settle, { once: true, signal });
  });
}

/**
 * 等待 hydration 将正文中正在渲染的 Mermaid 切换为图表或可读的失败态。
 * @param article 包含已挂载图表的正文。
 * @param signal 本轮准备结束时断开观察器。
 */
function waitForDiagrams(article: HTMLElement, signal: AbortSignal): Promise<void> | undefined {
  /** 渲染器在图表和错误说明写入 DOM 后均会移除该类。 */
  const selector = `.${MERMAID_FIGURE_LOADING_CLASS_NAME}`;
  /** 只观察正在渲染的图表，忽略正文无关的样式和子节点变化。 */
  const pendingDiagrams = article.querySelectorAll(selector);
  if (!pendingDiagrams.length) return;
  return new Promise((resolve) => {
    /** 图表状态观察器，在资源就绪或宿主取消时解除。 */
    const observer = new MutationObserver(() => {
      if (!article.querySelector(selector)) {
        observer.disconnect();
        resolve();
      }
    });
    pendingDiagrams.forEach((figure) => observer.observe(figure, { attributeFilter: ["class"] }));
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  });
}

/**
 * 展开折叠内容并加载屏幕外资源，在打印对话框关闭（含取消）后还原阅读状态。
 * @param article 正在阅读的正文。
 * @param onReady 资源就绪后由宿主同步调用系统打印。
 * @param onTimeout 加载超时后由宿主询问用户是否按当前内容打印。
 */
async function prepareAndPrint(
  article: HTMLElement,
  onReady: () => void,
  onTimeout: () => boolean
): Promise<void> {
  /** 预览所属的文档，字体就绪状态以该文档为准。 */
  const ownerDocument = article.ownerDocument;
  /** 导出前由读者收起的折叠块（含嵌套项）。 */
  const closedDetails = article.querySelectorAll<HTMLDetailsElement>("details:not([open])");
  /** 正文中的所有图片，含用户在 HTML 中写入的图片。 */
  const images = Array.from(article.querySelectorAll("img"));
  /** 用户指定延迟加载的图片，需提前加载以覆盖不在屏幕内的页。 */
  const lazyImages = images.filter((image) => image.getAttribute("loading") === "lazy");
  /** 统一清理超时或打印完成后残留的资源监听。 */
  const controller = new AbortController();
  /** 资源等待的总时限，及时完成后取消计时。 */
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    closedDetails.forEach((details) => {
      details.open = true;
    });
    lazyImages.forEach((image) => {
      image.loading = "eager";
    });

    /** 先等图表及图片落定，再等字体，以涵盖新生成或刚展开内容引用的字体。 */
    const resourcesReady = Promise.all([
      waitForDiagrams(article, controller.signal),
      ...images.map((image) => waitForImage(image, controller.signal))
    ]).then(async () => {
      if (controller.signal.aborted) return false;
      // 关键步骤：触发布局，确保新显示内容用到的字体进入浏览器的加载队列。
      article.getBoundingClientRect();
      await ownerDocument.fonts?.ready;
      return true;
    });
    /** 超时后允许用户继续或返回文档，慢资源不会永久锁定入口。 */
    const expired = new Promise<false>((resolve) => {
      timeout = setTimeout(() => resolve(false), PRINT_RESOURCE_TIMEOUT_MS);
    });
    /** 在宿主仍显示当前正文时请求打印，已离开的预览不能触发对话框。 */
    const ready = await Promise.race([resourcesReady, expired]);
    if (article.isConnected && (ready || onTimeout())) onReady();
  } finally {
    clearTimeout(timeout);
    controller.abort();
    lazyImages.forEach((image) => {
      image.loading = "lazy";
    });
    closedDetails.forEach((details) => {
      details.open = false;
    });
  }
}

/**
 * 等待当前正文完成排版后执行宿主打印操作，同一篇正文同时只打开一个对话框。
 * @param article 已完成 Markdown hydration 的正文节点。
 * @param onReady 资源就绪时的打印操作，默认打开正文所属窗口的打印对话框。
 * @param onTimeout 加载超时时是否继续打印，默认在正文所属窗口询问用户。
 * @returns 打印返回、取消或预览关闭并完成阅读状态恢复后结束的任务。
 */
export function withPreparedMarkdownForPrint(
  article: HTMLElement,
  onReady: () => void = () => article.ownerDocument.defaultView?.print(),
  onTimeout: () => boolean = () =>
    article.ownerDocument.defaultView?.confirm(t("toolbar.exportPdfIncomplete")) ?? false
): Promise<void> {
  /** 同一篇正文可能同时从多个宿主入口请求打印。 */
  const existing = pendingPrints.get(article);
  if (existing) return existing;
  /** 新一轮准备，任何退出路径均释放本轮条目。 */
  const pending = prepareAndPrint(article, onReady, onTimeout).finally(() => {
    pendingPrints.delete(article);
  });
  pendingPrints.set(article, pending);
  return pending;
}
