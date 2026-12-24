// @vitest-environment jsdom
import {
  MERMAID_FIGURE_LOADING_CLASS_NAME,
  PRINT_RESOURCE_TIMEOUT_MS,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  t
} from "@scribdown/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveMarkdownPreviewThemeClass, withPreparedMarkdownForPrint } from "./print";

afterEach(() => {
  document.documentElement.classList.remove(
    SCRIBDOWN_THEME_DARK_CLASS_NAME,
    SCRIBDOWN_THEME_LIGHT_CLASS_NAME
  );
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("独立打印页读取来源预览的主题，宿主显式选择优先", () => {
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
  expect(resolveMarkdownPreviewThemeClass(document)).toBe(SCRIBDOWN_THEME_DARK_CLASS_NAME);
  document.documentElement.classList.add(SCRIBDOWN_THEME_LIGHT_CLASS_NAME);
  expect(resolveMarkdownPreviewThemeClass(document)).toBe(SCRIBDOWN_THEME_LIGHT_CLASS_NAME);
});

describe("withPreparedMarkdownForPrint", () => {
  it("等待图表及其字体，打印完整的折叠正文，并恢复原始展开状态", async () => {
    /** 已挂载的正文，含正在加载的 Mermaid 与两种折叠状态。 */
    const article = document.body.appendChild(document.createElement("article"));
    article.innerHTML = `<details><summary>A</summary><details open>B</details></details>
      <figure class="${MERMAID_FIGURE_LOADING_CLASS_NAME}"></figure>`;
    /** 初始折叠的外层及读者已展开的内层。 */
    const [outer, inner] = Array.from(article.querySelectorAll("details"));
    /** 测试控制的字体加载任务，在图表完成后再加载成功。 */
    let finishFonts!: () => void;
    /** 浏览器字体接口的 ready 属性。 */
    const fonts = {
      ready: new Promise<void>((resolve) => {
        finishFonts = resolve;
      })
    };
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    /** 以同步回调模拟浏览器抓取当前打印布局。 */
    const print = vi.fn(() => expect(outer.open && inner.open).toBe(true));
    /** 所有资源都会及时就绪，不应出现慢资源询问。 */
    const onTimeout = vi.fn(() => false);
    try {
      /** 同一篇文档重复导出的请求共用一次打印。 */
      const pending = withPreparedMarkdownForPrint(article, print, onTimeout);
      expect(withPreparedMarkdownForPrint(article, print, onTimeout)).toBe(pending);
      article.querySelector("figure")!.classList.remove(MERMAID_FIGURE_LOADING_CLASS_NAME);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(print).not.toHaveBeenCalled();
      finishFonts();
      await pending;
      expect(print).toHaveBeenCalledOnce();
      expect(onTimeout).not.toHaveBeenCalled();
      expect(outer.open).toBe(false);
      expect(inner.open).toBe(true);
    } finally {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("慢图超时由正文所属窗口确认，取消后可在同一窗口再次导出", async () => {
    vi.useFakeTimers();
    /** 将正文挂在子窗口，以区分发起调用的窗口与应显示对话框的窗口。 */
    const frame = document.body.appendChild(document.createElement("iframe"));
    /** 正文及两个系统对话框所属的窗口。 */
    const view = frame.contentWindow!;
    /** 没有完成加载的图片，放在读者折叠的段落中。 */
    const article = view.document.body.appendChild(view.document.createElement("article"));
    article.innerHTML = '<details><img src="slow.png" loading="lazy"></details>';
    /** 记录系统对话框是否在该子窗口打开。 */
    const print = vi.spyOn(view, "print").mockImplementation(() => {});
    /** 首次取消，第二次允许按现状输出。 */
    const confirm = vi.spyOn(view, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    /** 尚无图片结果的首次请求。 */
    const first = withPreparedMarkdownForPrint(article);
    expect(article.querySelector("img")!.loading).toBe("eager");
    await vi.advanceTimersByTimeAsync(PRINT_RESOURCE_TIMEOUT_MS);
    await first;
    expect(print).not.toHaveBeenCalled();
    expect(article.querySelector("details")!.open).toBe(false);
    expect(article.querySelector("img")!.loading).toBe("lazy");

    /** 重试时已释放前一次任务，用户可以决定继续输出。 */
    const second = withPreparedMarkdownForPrint(article);
    await vi.advanceTimersByTimeAsync(PRINT_RESOURCE_TIMEOUT_MS);
    await second;
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(confirm).toHaveBeenCalledWith(t("toolbar.exportPdfIncomplete"));
    expect(print).toHaveBeenCalledOnce();
  });
});
