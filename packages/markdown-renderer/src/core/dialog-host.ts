/**
 * 文档级模态 `<dialog>` 宿主封装：统一图片全图查看器与 Mermaid 全屏查看器的
 * 挂载恢复（detached 重挂）、`showModal` 降级、遮罩点击关闭、`Escape`/`cancel` 拦截与幂等关闭回调。
 */

/**
 * 创建文档级 `<dialog>` 宿主的配置入参。
 */
export interface DocumentDialogHostOptions {
  /** dialog 根元素的样式类名。 */
  className: string;
  /** 可选初始 `aria-label` 文案。 */
  ariaLabel?: string;
  /**
   * 除 `Escape` 以外的键盘事件回调（`Escape` 由宿主统一拦截并关闭 dialog）。
   * @param event dialog 内部捕获到的键盘事件。
   */
  onKeyDown?: (event: KeyboardEvent) => void;
  /** dialog 关闭时的幂等清理与状态复位回调（重复关闭或迟到的旧 close 事件不会重复触发）。 */
  onClose?: () => void;
}

/**
 * 文档级 `<dialog>` 宿主控制句柄。
 */
export interface DocumentDialogHost {
  /** 托管的原生 `<dialog>` 元素。 */
  dialogElement: HTMLDialogElement;
  /** 判断 dialog 当前是否处于打开状态（兼容非原生 `open` 属性降级）。 */
  isOpen: () => boolean;
  /**
   * 确保 dialog 挂载于 `ownerDocument.body` 并以模态方式打开。
   * @param focusTarget 打开后接收焦点的元素，缺省聚焦 dialog 自身。
   */
  open: (focusTarget?: HTMLElement) => void;
  /** 关闭 dialog 并确保触发一次关闭清理回调。 */
  close: () => void;
}

/**
 * 在指定文档上创建一个托管生命周期的模态 `<dialog>` 宿主。
 * @param ownerDocument 目标文档对象。
 * @param options 宿主配置选项。
 * @returns `<dialog>` 宿主控制句柄。
 */
export function createDocumentDialogHost(
  ownerDocument: Document,
  options: DocumentDialogHostOptions
): DocumentDialogHost {
  /** 托管的原生 dialog 节点。 */
  const dialogElement = ownerDocument.createElement("dialog") as HTMLDialogElement;
  dialogElement.className = options.className;
  dialogElement.setAttribute("aria-modal", "true");
  dialogElement.tabIndex = -1;
  if (options.ariaLabel) {
    dialogElement.setAttribute("aria-label", options.ariaLabel);
  }

  /** 是否已就当前一轮打开派发过关闭清理回调，避免原生 close 事件与主动关闭重复触发。 */
  let hasNotifiedClose = true;

  /**
   * 判断 dialog 当前是否处于打开态（兼容 jsdom 等缺少 `showModal` 的环境）。
   * @returns dialog 是否打开。
   */
  const isOpen = (): boolean => dialogElement.open || dialogElement.hasAttribute("open");

  /**
   * 在 dialog 已关闭且本轮尚未通知时执行一次关闭回调。
   * 关键步骤：若关闭后立即重开，异步到达的旧 `close` 事件会因 `isOpen() === true` 被跳过，
   * 避免销毁刚重新打开的新实例。
   */
  const notifyCloseOnce = (): void => {
    if (isOpen() || hasNotifiedClose) {
      return;
    }
    hasNotifiedClose = true;
    options.onClose?.();
  };

  /**
   * 关闭 dialog 并同步完成本轮清理。
   */
  const close = (): void => {
    if (typeof dialogElement.close === "function" && dialogElement.open) {
      dialogElement.close();
    } else {
      dialogElement.removeAttribute("open");
    }
    notifyCloseOnce();
  };

  /**
   * 确保 dialog 连接在 `ownerDocument.body` 并以模态方式打开。
   * @param focusTarget 打开后要聚焦的目标节点，缺省聚焦 dialog 自身。
   */
  const open = (focusTarget?: HTMLElement): void => {
    // 关键步骤：宿主整页重渲染可能把 dialog 从 body 移除，detached 状态下调用 showModal 会抛错，
    // 打开前先检查并重新挂回 body，继续复用同一实例与事件监听。
    if (!dialogElement.isConnected) {
      ownerDocument.body.append(dialogElement);
    }
    hasNotifiedClose = false;
    if (!isOpen()) {
      if (typeof dialogElement.showModal === "function") {
        dialogElement.showModal();
      } else {
        dialogElement.setAttribute("open", "");
      }
    }
    (focusTarget ?? dialogElement).focus();
  };

  // 点击遮罩空白处（目标即 dialog 自身）关闭。
  dialogElement.addEventListener("click", (event) => {
    if (event.target === dialogElement) {
      close();
    }
  });

  // 统一拦截原生 cancel 事件（如浏览器默认 Escape 取消），交由 close 走同一套清理链路。
  dialogElement.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });

  // 监听原生 close 事件兜底（例如外部直接调用 dialog.close()）。
  dialogElement.addEventListener("close", () => {
    notifyCloseOnce();
  });

  // 统一处理 Escape 关闭，其余按键交给业务查看器处理（如 +/-/0 缩放快捷键）。
  dialogElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    options.onKeyDown?.(event);
  });

  return {
    dialogElement,
    isOpen,
    open,
    close
  };
}
