// @vitest-environment jsdom
import {
  CONTENT_DENSITY_MIN,
  LocalePreference,
  SCRIBDOWN_THEME_DARK_CLASS_NAME,
  SCRIBDOWN_THEME_LIGHT_CLASS_NAME,
  t
} from "@scribdown/shared";
import { expect, it, vi } from "vitest";
import { mountPrintPage } from "./print-page";
import {
  bootstrapVscodePreviewRuntime,
  type VscodePreviewRuntimeBootstrapOptions
} from "./runtime";

it("exports the displayed revision and keeps one request pending across toolbar remounts", async () => {
  /** 独立测试面板，由运行时正常注册菜单并处理宿主消息。 */
  const options: VscodePreviewRuntimeBootstrapOptions = {
    locale: "en",
    localePreference: LocalePreference.System,
    previewRootElementId: "article",
    previewBaseElementId: "base",
    previewShellElementId: "shell",
    renderContentMessageType: "content",
    setPreviewScrollMessageType: "scroll",
    setPreviewCursorMessageType: "cursor",
    clearPreviewCursorMessageType: "clear",
    scrollPreviewToAnchorMessageType: "anchor",
    previewReadyMessageType: "ready",
    previewScrollChangedMessageType: "scrolled",
    previewOpenLinkMessageType: "link",
    previewSetLocalePreferenceMessageType: "set-locale",
    setPreviewLocalePreferenceMessageType: "locale",
    previewExportPdfMessageType: "print",
    previewExportPdfFinishedMessageType: "printed"
  };
  document.head.innerHTML = '<base id="base">';
  document.body.innerHTML = '<div id="shell"><main><article id="article"></article></main></div>';
  /** 模拟宿主接收消息，仅记录由真实菜单发出的请求。 */
  const postMessage = vi.fn();
  vi.stubGlobal("acquireVsCodeApi", () => ({ postMessage }));
  // Webview 默认用媒体查询跟随系统，切换显式主题时仍以页面正在显示的主题为准。
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: true }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
    }
  );
  /** 注入一条宿主消息。 @param data 消息体。 */
  const receive = (data: object): void => {
    window.dispatchEvent(new MessageEvent("message", { data }));
  };
  /** 按当前生效的界面语言获取导出按钮。 */
  const exportButton = (): HTMLButtonElement | undefined =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')).find(
      (button) => button.textContent === t("toolbar.exportPdf")
    );

  try {
    bootstrapVscodePreviewRuntime(options);
    receive({
      type: options.renderContentMessageType,
      renderedHtml: "<h1>First</h1>",
      renderId: 1
    });
    expect(exportButton()).toBeDefined();
    /** 将正文切到紧凑排版，导出时以滑块生效值为准。 */
    const slider = document.querySelector<HTMLInputElement>('input[type="range"]')!;
    slider.valueAsNumber = CONTENT_DENSITY_MIN;
    slider.dispatchEvent(new Event("input"));
    slider.dispatchEvent(new Event("change"));
    exportButton()!.click();
    expect(postMessage).toHaveBeenLastCalledWith({
      type: options.previewExportPdfMessageType,
      renderId: 1,
      density: CONTENT_DENSITY_MIN,
      themeClassName: SCRIBDOWN_THEME_DARK_CLASS_NAME
    });

    // 通知语言及编辑器内容变化后，另一个菜单实例复用尚未完成的请求。
    receive({
      type: options.setPreviewLocalePreferenceMessageType,
      localePreference: LocalePreference.SimplifiedChinese
    });
    receive({
      type: options.renderContentMessageType,
      renderedHtml: "<h1>Second</h1>",
      renderId: 2
    });
    expect(exportButton()!.textContent).toBe("导出 PDF");
    postMessage.mockClear();
    exportButton()!.click();
    expect(postMessage).not.toHaveBeenCalled();

    receive({ type: options.previewExportPdfFinishedMessageType });
    await vi.waitFor(() => expect(exportButton()!.disabled).toBe(false));
    document.documentElement.classList.add(SCRIBDOWN_THEME_LIGHT_CLASS_NAME);
    exportButton()!.click();
    expect(postMessage).toHaveBeenCalledWith({
      type: options.previewExportPdfMessageType,
      renderId: 2,
      density: CONTENT_DENSITY_MIN,
      themeClassName: SCRIBDOWN_THEME_LIGHT_CLASS_NAME
    });
    receive({ type: options.previewExportPdfFinishedMessageType });

    // 渲染失败时只有错误占位内容，后续语言同步同样不能为错误页提供导出。
    receive({ type: options.renderContentMessageType, renderedHtml: "<p>Error</p>" });
    receive({
      type: options.setPreviewLocalePreferenceMessageType,
      localePreference: LocalePreference.English
    });
    expect(exportButton()).toBeUndefined();
  } finally {
    document.documentElement.classList.remove(SCRIBDOWN_THEME_LIGHT_CLASS_NAME);
    vi.unstubAllGlobals();
  }
});

it("opens the system print dialog and keeps the standalone page available for retry", async () => {
  /** 使用与宿主打印页同样的正文节点。 */
  const article = document.createElement("article");
  document.body.replaceChildren(article);
  /** 模拟浏览器打印对话框正常关闭。 */
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  try {
    mountPrintPage(article);
    await vi.waitFor(() => expect(print).toHaveBeenCalledOnce());
    /** 自动打印返回后，读者可在同一页重新打开打印对话框。 */
    const button = document.querySelector<HTMLButtonElement>("button")!;
    expect(button.textContent).toBe(t("toolbar.exportPdf"));
    button.click();
    await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(2));
  } finally {
    print.mockRestore();
    document.body.replaceChildren();
  }
});
