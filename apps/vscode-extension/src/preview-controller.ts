import * as vscode from "vscode";
import { renderMarkdown } from "@scribdown/markdown-renderer/pipeline";
import { type LocalePreference, t } from "@scribdown/shared";

import {
  applyVscodeLocale,
  createPreviewPanelTitle,
  ensureTrailingSlash,
  getActiveMarkdownDocument,
  getVscodeLocalePreference,
  isMarkdownDocument,
  resolveCursorSourceLine,
  resolveEditorTopLine,
  resolveLocalResourceRoots,
  saveVscodeLocalePreference
} from "./document-utils";
import { escapeHtmlText, resolvePreviewLink } from "./preview-assets";
import { createPreviewShellHtml } from "./preview-shell-html";
import { openMarkdownPrintPreview, type MarkdownPrintSnapshot } from "./print-preview";
import {
  EXTENSION_TO_WEBVIEW_MESSAGE_TYPES,
  WEBVIEW_TO_EXTENSION_MESSAGE_TYPES,
  parseWebviewToExtensionMessage,
  type ExtensionToWebviewMessage
} from "./protocol/messages";

/**
 * Webview 预览面板 ViewType。
 */
const PREVIEW_WEBVIEW_VIEW_TYPE = "scribdownPreview";

/**
 * 匹配带 scheme 的链接（如 `http:`、`https:`、`mailto:`），用于区分外部链接与相对路径文档链接。
 */
const EXTERNAL_LINK_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

/**
 * 滚动同步驱动方枚举。
 */
const SCROLL_SYNC_SOURCE = {
  /** 编辑器驱动预览滚动。 */
  editor: "editor",
  /** 预览驱动编辑器滚动。 */
  preview: "preview"
} as const;

/**
 * 滚动同步驱动方类型。
 */
type ScrollSyncSource = (typeof SCROLL_SYNC_SOURCE)[keyof typeof SCROLL_SYNC_SOURCE];

/**
 * 滚动同步驱动方在无新事件后保留的毫秒数，用于过滤另一侧的回声事件。
 */
const SCROLL_SYNC_SOURCE_RETENTION_MS = 250;

/**
 * 编辑器滚动同步的节流间隔（毫秒），约一帧；高频可视区变化合并到该间隔内发送。
 */
const EDITOR_SCROLL_SYNC_THROTTLE_MS = 16;

/**
 * 预览面板与文档控制器：负责管理 Webview 面板生命周期、Markdown 纯管线渲染、
 * 双向滚动与光标同步、跨文档链接路由、语言设置联动及独立打印页导出。
 */
export class ScribdownPreviewController implements vscode.Disposable {
  /** 当前扩展目录 URI。 */
  private readonly extensionUri: vscode.Uri;

  /** 当前预览面板实例。 */
  private panel: vscode.WebviewPanel | undefined;

  /** 当前绑定文档 URI 字符串。 */
  private previewDocumentUriText: string | undefined;

  /** 最新渲染请求的序号，丢弃切换文档或连续编辑时迟到的渲染结果。 */
  private renderId = 0;

  /** 已下发到面板的原文与 URI，在下一次渲染完成前仍可原样导出。 */
  private displayedRender: (MarkdownPrintSnapshot & { readonly id: number }) | undefined;

  /** 控制器内部订阅集合。 */
  private readonly disposables: vscode.Disposable[] = [];

  /** 当前滚动同步驱动方，用于过滤另一侧的回声事件。 */
  private scrollSyncSource: ScrollSyncSource | undefined;

  /** 滚动同步驱动方过期重置定时器。 */
  private scrollSyncResetTimer: ReturnType<typeof setTimeout> | undefined;

  /** 编辑器滚动同步节流的尾随发送定时器。 */
  private editorScrollThrottleTimer: ReturnType<typeof setTimeout> | undefined;

  /** 编辑器滚动同步上次实际发送的时间戳（毫秒）。 */
  private editorScrollLastSentAt = 0;

  /** 跨文件链接携带的待定位锚点：目标文档渲染完成后滚动到该锚点并清除。 */
  private pendingAnchor: { documentUriText: string; anchorId: string } | undefined;

  /** 编辑器滚动同步节流间隔内待发送的最新源码行号；undefined 表示无待发送值。 */
  private editorScrollPendingLine: number | undefined;

  /**
   * 创建控制器并注册文档与编辑器监听。
   * @param extensionUri 当前扩展目录 URI。
   */
  constructor(extensionUri: vscode.Uri) {
    this.extensionUri = extensionUri;

    // 文档变更监听：命中当前预览文档时刷新内容。
    const changeDocumentDisposable = vscode.workspace.onDidChangeTextDocument(async (event) => {
      // 当前变化文档 URI。
      const changedDocumentUriText = event.document.uri.toString();

      if (!this.panel || changedDocumentUriText !== this.previewDocumentUriText) {
        return;
      }

      await this.renderDocumentToPanel(event.document);
    });

    // 编辑器可视区变化监听：将编辑器滚动同步到预览。
    const changeVisibleRangesDisposable = vscode.window.onDidChangeTextEditorVisibleRanges(
      (event) => {
        // 当前事件编辑器文档 URI。
        const editorDocumentUriText = event.textEditor.document.uri.toString();

        if (!this.panel || editorDocumentUriText !== this.previewDocumentUriText) {
          return;
        }

        this.handleEditorScroll(event);
      }
    );

    // 编辑器光标变化监听：把光标所在源码行同步为预览高亮与定位。
    const changeSelectionDisposable = vscode.window.onDidChangeTextEditorSelection((event) => {
      // 当前事件编辑器文档 URI。
      const editorDocumentUriText = event.textEditor.document.uri.toString();

      if (!this.panel || editorDocumentUriText !== this.previewDocumentUriText) {
        return;
      }

      this.handleEditorCursorChange(event);
    });

    // 激活编辑器变化监听：光标离开绑定文档时清除高亮，切回时按光标重新高亮。
    const changeActiveEditorDisposable = vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (!this.panel) {
        return;
      }

      this.handleActiveEditorChange(editor);
    });

    this.disposables.push(
      changeDocumentDisposable,
      changeVisibleRangesDisposable,
      changeSelectionDisposable,
      changeActiveEditorDisposable
    );
  }

  /**
   * 打开（或复用）当前激活 Markdown 文档的预览面板。
   */
  public async openPreviewForActiveMarkdown(): Promise<void> {
    // 当前激活 Markdown 文档。
    const activeDocument = getActiveMarkdownDocument();

    if (!activeDocument) {
      vscode.window.showWarningMessage(t("vscode.noMarkdownWarning"));
      return;
    }

    if (!this.panel) {
      // 首次打开时创建新面板。
      this.panel = this.createPreviewPanel(activeDocument);
      this.registerPanelListeners(this.panel);
    } else {
      // 已有面板时通过命令显式打开：把焦点带到预览面板。
      this.panel.reveal(vscode.ViewColumn.Beside, true);
    }

    await this.bindPanelToDocument(activeDocument);
  }

  /**
   * 释放控制器资源。
   */
  public dispose(): void {
    this.clearScrollSync();
    this.disposables.forEach((disposable) => disposable.dispose());
    this.panel?.dispose();
    this.panel = undefined;
  }

  /**
   * 将当前 VS Code 设置同步到宿主与已打开的 Webview 预览。
   */
  public syncLocalePreference(): void {
    applyVscodeLocale();
    this.postMessageToPanel({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewLocalePreference,
      localePreference: getVscodeLocalePreference()
    });
  }

  /**
   * 向当前预览面板发送符合协议的类型安全消息。
   * @param message 协议消息对象。
   * @returns Webview `postMessage` 的回执 Promise，无面板时返回 undefined。
   */
  private postMessageToPanel(message: ExtensionToWebviewMessage): Thenable<boolean> | undefined {
    return this.panel?.webview.postMessage(message);
  }

  /**
   * 把当前预览面板绑定到指定 Markdown 文档：更新标题、资源根目录与渲染内容。
   * 仅更新绑定与内容，不调用 `panel.reveal`，避免抢占用户焦点。
   * @param document 目标 Markdown 文档。
   */
  private async bindPanelToDocument(document: vscode.TextDocument): Promise<void> {
    if (!this.panel) {
      return;
    }

    // 关键步骤：切换绑定文档时清理滚动同步状态，避免上一个文档的驱动方残留过滤掉新文档的首次同步。
    this.clearScrollSync();

    // 记录当前预览绑定文档 URI。
    this.previewDocumentUriText = document.uri.toString();
    this.panel.title = createPreviewPanelTitle(document);
    this.panel.webview.options = {
      enableScripts: true,
      localResourceRoots: resolveLocalResourceRoots(document.uri, this.extensionUri)
    };

    await this.renderDocumentToPanel(document);
  }

  /**
   * 创建预览面板与固定 HTML 外壳。
   * @param document 当前 Markdown 文档。
   * @returns Webview 预览面板。
   */
  private createPreviewPanel(document: vscode.TextDocument): vscode.WebviewPanel {
    // 面板标题。
    const panelTitle = createPreviewPanelTitle(document);
    // 面板可访问资源根目录。
    const localResourceRoots = resolveLocalResourceRoots(document.uri, this.extensionUri);

    // 关键步骤：创建独立 Webview 预览面板。
    const panel = vscode.window.createWebviewPanel(
      PREVIEW_WEBVIEW_VIEW_TYPE,
      panelTitle,
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        // 启用 VS Code 内置查找控件，使 Webview 内 Cmd/Ctrl+F 可弹出搜索框。
        enableFindWidget: true,
        retainContextWhenHidden: true,
        localResourceRoots
      }
    );

    panel.webview.html = createPreviewShellHtml(panel.webview, this.extensionUri);

    return panel;
  }

  /**
   * 注册面板销毁与消息监听。
   * @param panel 目标面板。
   */
  private registerPanelListeners(panel: vscode.WebviewPanel): void {
    // 面板销毁监听。
    const panelDisposeDisposable = panel.onDidDispose(() => {
      this.clearScrollSync();
      this.panel = undefined;
      this.previewDocumentUriText = undefined;
      this.renderId++;
      this.displayedRender = undefined;
    });

    /** 同一面板正在准备打印页，菜单重挂载也不重复打开浏览器。 */
    let exporting = false;
    // Webview 消息监听。
    const messageDisposable = panel.webview.onDidReceiveMessage(async (rawMessage: unknown) => {
      // 经统一协议校验并收窄后的 Webview 消息。
      const message = parseWebviewToExtensionMessage(rawMessage);

      if (!message) {
        return;
      }

      switch (message.type) {
        case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf: {
          if (this.panel !== panel || exporting) return;
          exporting = true;
          try {
            // 关键步骤：只允许打印由本面板宿主下发、且点击时仍在显示的渲染版本。
            /** 始终使用已下发的快照，后续编辑不会改写它。 */
            const displayed = this.displayedRender;
            if (displayed && message.renderId === displayed.id) {
              await openMarkdownPrintPreview(
                displayed,
                this.extensionUri,
                message.density,
                message.themeClassName
              );
            } else {
              void vscode.window.showErrorMessage(t("vscode.exportPdfFailed"));
            }
          } catch (error) {
            /** 浏览器拒绝打开或打印页准备失败的原因。 */
            const reason = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(`${t("vscode.exportPdfFailed")} ${reason}`);
          } finally {
            exporting = false;
            if (this.panel === panel) {
              await this.postMessageToPanel({
                type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.previewExportPdfFinished
              });
            }
          }
          return;
        }

        case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewReady: {
          // Webview runtime 就绪后，补发一次当前文档内容，避免首帧竞态。
          const previewDocument = this.getPreviewDocument();
          if (previewDocument) {
            void this.renderDocumentToPanel(previewDocument);
          }
          return;
        }

        case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewScrollChanged: {
          this.handlePreviewScroll(message.sourceLine);
          return;
        }

        case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewOpenLink: {
          void this.handlePreviewLinkOpen(message.href);
          return;
        }

        case WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference: {
          void this.saveLocalePreference(message.localePreference);
          return;
        }
      }
    });

    this.disposables.push(panelDisposeDisposable, messageDisposable);
  }

  /**
   * 读取当前预览绑定文档。
   * @returns 文档对象，不存在时返回 undefined。
   */
  private getPreviewDocument(): vscode.TextDocument | undefined {
    // 当前预览绑定文档 URI。
    const previewDocumentUriText = this.previewDocumentUriText;

    if (!previewDocumentUriText) {
      return undefined;
    }

    return vscode.workspace.textDocuments.find(
      (openedDocument) => openedDocument.uri.toString() === previewDocumentUriText
    );
  }

  /**
   * 渲染文档并把结果推送给 Webview。
   * @param document 待渲染文档。
   */
  private async renderDocumentToPanel(document: vscode.TextDocument): Promise<void> {
    if (!this.panel) {
      return;
    }

    /** 每次重新渲染都取得新的序号；仅最后一次请求可向当前面板发布正文。 */
    const id = ++this.renderId;
    try {
      /** 保留本轮渲染的原文与位置，导出时也使用这份快照。 */
      const render = { id, source: document.getText(), uri: document.uri };
      // 关键步骤：使用纯 Node 渲染管线（@scribdown/markdown-renderer/pipeline）执行 Markdown -> 安全 HTML。
      const renderedHtml = await renderMarkdown(render.source);
      if (this.renderId !== id) return;
      // 当前文档目录在 Webview 中的 base URI。
      const baseUri = this.panel.webview.asWebviewUri(vscode.Uri.joinPath(document.uri, ".."));

      this.panel.title = createPreviewPanelTitle(document);

      this.displayedRender = render;
      await this.postMessageToPanel({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent,
        renderId: render.id,
        renderedHtml,
        baseHref: ensureTrailingSlash(baseUri.toString())
      });

      // 关键步骤：morphdom 增量更新会原地保留预览滚动位置，重渲染后无需再恢复滚动。
      // 首次打开预览时需把预览对齐到编辑器顶部可见行，并按光标位置重新应用高亮。
      const previewEditor = this.getPreviewEditor();

      if (previewEditor) {
        this.postEditorScrollSync(resolveEditorTopLine(previewEditor));
        this.postPreviewCursorSync(resolveCursorSourceLine(previewEditor));
      }

      // 关键步骤：本次渲染命中跨文件链接的目标文档时，在滚动/光标同步之后下发锚点定位，
      // 保证 Webview 按消息顺序最后执行锚点滚动、不被顶部对齐覆盖；无论命中与否都清空，
      // 避免过期锚点在后续切换文档时误触发。
      if (this.pendingAnchor) {
        if (this.pendingAnchor.documentUriText === document.uri.toString()) {
          this.postPreviewAnchorScroll(this.pendingAnchor.anchorId);
        }
        this.pendingAnchor = undefined;
      }
    } catch (error) {
      if (this.renderId !== id) return;
      this.displayedRender = undefined;
      // 渲染错误文本。
      const errorMessage = error instanceof Error ? error.message : String(error);
      // 转义后的安全错误文本。
      const safeErrorMessage = escapeHtmlText(errorMessage);

      await this.postMessageToPanel({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent,
        renderedHtml: `<h2>${t("vscode.renderFailed")}</h2><pre>${safeErrorMessage}</pre>`,
        baseHref: ""
      });
    }
  }

  /**
   * 将工具栏选择写入用户级 VS Code 设置，并同步宿主和当前 Webview 的语言状态。
   * @param preference 用户在工具栏中选择的语言偏好。
   * @returns 设置写入完成后的 Promise。
   */
  private async saveLocalePreference(preference: LocalePreference): Promise<void> {
    await saveVscodeLocalePreference(preference);
    this.syncLocalePreference();
  }

  /**
   * 处理编辑器可视区变化，按顶部可视行把编辑器滚动同步到预览。
   * @param event 编辑器可视区变化事件。
   */
  private handleEditorScroll(event: vscode.TextEditorVisibleRangesChangeEvent): void {
    // 预览驱动滚动时，编辑器侧变化属于回声，跳过以避免循环。
    if (this.scrollSyncSource === SCROLL_SYNC_SOURCE.preview) {
      return;
    }

    // 首个可视行范围。
    const firstVisibleRange = event.visibleRanges[0];

    if (!firstVisibleRange) {
      return;
    }

    // 顶部可视行对应的源码行号（编辑器行号 0-based，源码行号 1-based）。
    const sourceLine = firstVisibleRange.start.line + 1;

    this.scheduleEditorScrollSync(sourceLine);
  }

  /**
   * 以节流方式把编辑器滚动同步到预览：节流间隔外立即发送（leading），
   * 间隔内仅记录最新行号并安排一次尾随发送（trailing），避免拖动时高频发消息。
   * @param sourceLine 顶部可视行对应的源码行号（1-based）。
   */
  private scheduleEditorScrollSync(sourceLine: number): void {
    // 当前时间戳。
    const nowMs = Date.now();
    // 距上次实际发送经过的毫秒数。
    const elapsedMs = nowMs - this.editorScrollLastSentAt;

    if (elapsedMs >= EDITOR_SCROLL_SYNC_THROTTLE_MS) {
      // 已超出节流间隔，立即发送并清理待发送状态。
      this.editorScrollLastSentAt = nowMs;
      this.editorScrollPendingLine = undefined;

      if (this.editorScrollThrottleTimer) {
        clearTimeout(this.editorScrollThrottleTimer);
        this.editorScrollThrottleTimer = undefined;
      }

      this.postEditorScrollSync(sourceLine);
      return;
    }

    // 处于节流间隔内：记录最新行号，已有尾随定时器则复用。
    this.editorScrollPendingLine = sourceLine;

    if (this.editorScrollThrottleTimer) {
      return;
    }

    // 关键步骤：安排一次尾随发送，确保停止滚动后预览停在最终位置。
    this.editorScrollThrottleTimer = setTimeout(() => {
      this.editorScrollThrottleTimer = undefined;

      // 尾随发送时的待发送行号。
      const pendingLine = this.editorScrollPendingLine;
      this.editorScrollPendingLine = undefined;

      if (pendingLine !== undefined) {
        this.editorScrollLastSentAt = Date.now();
        this.postEditorScrollSync(pendingLine);
      }
    }, EDITOR_SCROLL_SYNC_THROTTLE_MS - elapsedMs);
  }

  /**
   * 实际向预览发送编辑器滚动同步消息，并标记编辑器为当前驱动方。
   * @param sourceLine 顶部可视行对应的源码行号（1-based）。
   */
  private postEditorScrollSync(sourceLine: number): void {
    // 关键步骤：标记编辑器为当前驱动方，过滤预览侧回声。
    this.markScrollSyncSource(SCROLL_SYNC_SOURCE.editor);

    void this.postMessageToPanel({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll,
      sourceLine
    });
  }

  /**
   * 处理编辑器光标变化，把光标所在源码行同步到预览高亮。
   * @param event 编辑器选区变化事件。
   */
  private handleEditorCursorChange(event: vscode.TextEditorSelectionChangeEvent): void {
    this.postPreviewCursorSync(resolveCursorSourceLine(event.textEditor));
  }

  /**
   * 向预览发送光标高亮消息。
   * 仅更新光标所在块的高亮浮层，不触发滚动；滚动统一由编辑器可视区同步处理。
   * @param sourceLine 光标所在源码行号（1-based）。
   */
  private postPreviewCursorSync(sourceLine: number): void {
    void this.postMessageToPanel({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewCursor,
      sourceLine
    });
  }

  /**
   * 处理激活编辑器变化：切到其他 Markdown 文档时自动重新绑定预览；
   * 切回当前绑定文档时按光标重新高亮；切到非 Markdown 文档时清除高亮。
   * @param activeEditor 当前激活编辑器，可能为 undefined。
   */
  private handleActiveEditorChange(activeEditor: vscode.TextEditor | undefined): void {
    if (activeEditor && activeEditor.document.uri.toString() === this.previewDocumentUriText) {
      // 切回绑定文档，按顶部可视行重新对齐预览，并按光标位置重新高亮。
      this.postEditorScrollSync(resolveEditorTopLine(activeEditor));
      this.postPreviewCursorSync(resolveCursorSourceLine(activeEditor));
      return;
    }

    if (activeEditor && isMarkdownDocument(activeEditor.document)) {
      // 关键步骤：切到其他 Markdown 文档时，自动把预览重新绑定到新文档。
      void this.bindPanelToDocument(activeEditor.document);
      return;
    }

    // 光标离开绑定文档且未切到其他 Markdown 文档，清除预览高亮。
    this.postClearPreviewCursor();
  }

  /**
   * 通知预览清除光标定位高亮。
   */
  private postClearPreviewCursor(): void {
    void this.postMessageToPanel({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.clearPreviewCursor
    });
  }

  /**
   * 读取当前预览绑定文档对应的可见编辑器。
   * @returns 对应可见编辑器；不存在时返回 undefined。
   */
  private getPreviewEditor(): vscode.TextEditor | undefined {
    return vscode.window.visibleTextEditors.find(
      (editor) => editor.document.uri.toString() === this.previewDocumentUriText
    );
  }

  /**
   * 处理预览内链接点击：外部链接交给系统默认应用，相对路径解析成本地文件后在编辑器中打开。
   * 与 VS Code 内置 Markdown 预览的链接路由行为对齐。
   * @param href 链接原始 href 文本（未经 base 解析）。
   */
  private async handlePreviewLinkOpen(href: string): Promise<void> {
    // ── 外部链接：http(s)、mailto 等带 scheme 的地址，交给系统默认应用打开。──
    if (EXTERNAL_LINK_SCHEME_PATTERN.test(href)) {
      try {
        await vscode.env.openExternal(vscode.Uri.parse(href, true));
      } catch {
        vscode.window.showWarningMessage(t("vscode.openLinkFailed", { href }));
      }
      return;
    }

    // ── 相对路径链接：基于当前预览文档解析成本地文件 URI。──
    // 当前预览绑定文档。
    const previewDocument = this.getPreviewDocument();

    if (!previewDocument) {
      return;
    }

    /** 与打印页使用同一个目标文件，锚点由预览在正文内定位。 */
    const target = resolvePreviewLink(previewDocument.uri, href);
    if (!target) return;
    /** 已剥离查询串和锚点的文件 URI，以及后续需要的标题 id。 */
    const { uri: targetUri, anchorId } = target;

    // 关键步骤：先确认目标文件存在，避免 vscode.open 对不存在路径弹出晦涩的系统错误。
    try {
      await vscode.workspace.fs.stat(targetUri);
    } catch {
      vscode.window.showWarningMessage(t("vscode.linkTargetMissing", { path: target.path }));
      return;
    }

    // 当前预览文档所在编辑器列，让链接目标与源文档同列打开；预览面板保持在侧边。
    const targetViewColumn = this.getPreviewEditor()?.viewColumn ?? vscode.ViewColumn.One;

    // 目标文件与当前预览文档是否为同一文件（同文件带锚点链接不会触发重新渲染）。
    const isSameDocument = targetUri.toString() === this.previewDocumentUriText;

    // 关键步骤：跨文件链接先登记待定位锚点，等目标文档渲染完成后（renderDocumentToPanel）
    // 再下发滚动消息；同文件链接内容已渲染，打开编辑器后直接下发。
    if (anchorId && !isSameDocument) {
      this.pendingAnchor = { documentUriText: targetUri.toString(), anchorId };
    }

    // 关键步骤：vscode.open 会按文件类型选择合适的编辑器（文本 / 图片 / 自定义编辑器）。
    // 打开 Markdown 文件后，激活编辑器变化监听会自动把预览重新绑定到新文档。
    await vscode.commands.executeCommand("vscode.open", targetUri, targetViewColumn);

    if (anchorId && isSameDocument) {
      this.postPreviewAnchorScroll(anchorId);
    }
  }

  /**
   * 下发按锚点 id 滚动预览的消息。
   * @param anchorId 目标标题锚点 id（已解码）。
   */
  private postPreviewAnchorScroll(anchorId: string): void {
    void this.postMessageToPanel({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor,
      anchorId
    });
  }

  /**
   * 处理预览滚动上报，按源码行号把预览滚动同步到编辑器。
   * @param sourceLine 预览顶部对应的源码行号（1-based，可能为小数）。
   */
  private handlePreviewScroll(sourceLine: number): void {
    // 编辑器驱动滚动时，预览侧上报属于回声，跳过以避免循环。
    if (this.scrollSyncSource === SCROLL_SYNC_SOURCE.editor) {
      return;
    }

    // 当前预览绑定文档对应的可见编辑器。
    const previewEditor = this.getPreviewEditor();

    if (!previewEditor) {
      return;
    }

    // 文档总行数。
    const lineCount = previewEditor.document.lineCount;
    // 目标顶部行号（源码行号 1-based 转编辑器行号 0-based 并约束到有效区间）。
    const targetLine = Math.min(lineCount - 1, Math.max(0, Math.round(sourceLine) - 1));
    // 目标行区间。
    const targetRange = new vscode.Range(targetLine, 0, targetLine, 0);

    // 关键步骤：标记预览为当前驱动方，过滤编辑器侧回声。
    this.markScrollSyncSource(SCROLL_SYNC_SOURCE.preview);
    previewEditor.revealRange(targetRange, vscode.TextEditorRevealType.AtTop);
  }

  /**
   * 标记当前滚动同步驱动方，并在静默一段时间后自动释放。
   * @param source 当前驱动方。
   */
  private markScrollSyncSource(source: ScrollSyncSource): void {
    this.scrollSyncSource = source;

    if (this.scrollSyncResetTimer) {
      clearTimeout(this.scrollSyncResetTimer);
    }

    // 关键步骤：驱动方在静默后释放，允许另一侧重新接管滚动。
    this.scrollSyncResetTimer = setTimeout(() => {
      this.scrollSyncSource = undefined;
      this.scrollSyncResetTimer = undefined;
    }, SCROLL_SYNC_SOURCE_RETENTION_MS);
  }

  /**
   * 清理滚动同步状态与定时器。
   */
  private clearScrollSync(): void {
    if (this.scrollSyncResetTimer) {
      clearTimeout(this.scrollSyncResetTimer);
      this.scrollSyncResetTimer = undefined;
    }

    if (this.editorScrollThrottleTimer) {
      clearTimeout(this.editorScrollThrottleTimer);
      this.editorScrollThrottleTimer = undefined;
    }

    this.scrollSyncSource = undefined;
    this.editorScrollPendingLine = undefined;
  }
}
