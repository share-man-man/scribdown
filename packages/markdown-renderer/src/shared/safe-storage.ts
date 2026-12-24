/**
 * 文档作用域 `localStorage` 安全读写工具：统一经 `ownerDocument.defaultView?.localStorage`
 * 访问，并在受限宿主（沙箱 Webview、隐私模式、禁用存储）中静默降级。
 */

/**
 * 安全读取指定文档所属窗口的 `localStorage` 字符串值。
 * @param ownerDocument 目标文档对象。
 * @param key 存储键名。
 * @returns 读取到的字符串值；键不存在或存储不可访问时返回 `null`。
 */
export function readSafeStorage(ownerDocument: Document, key: string): string | null {
  try {
    /** 当前文档所属窗口上的 localStorage 实例。 */
    const storage = ownerDocument.defaultView?.localStorage;
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

/**
 * 安全写入指定文档所属窗口的 `localStorage`；存储受限或不可用时静默跳过，不阻断阅读交互。
 * @param ownerDocument 目标文档对象。
 * @param key 存储键名。
 * @param value 待持久化字符串值。
 */
export function writeSafeStorage(ownerDocument: Document, key: string, value: string): void {
  try {
    ownerDocument.defaultView?.localStorage.setItem(key, value);
  } catch {
    // 受限宿主下存储不可用时静默降级，保证当次阅读交互正常。
  }
}
