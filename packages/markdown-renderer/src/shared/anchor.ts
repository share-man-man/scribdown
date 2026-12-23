/**
 * 页面内锚点目标查找工具：统一目录跳转、scrollspy 与宿主锚点滚动的 ID 解析逻辑。
 */

/**
 * 按锚点 ID 在指定文档中查找目标元素：优先按原文匹配，未命中时再尝试 `decodeURIComponent`
 * 兜底（兼容被 URL 编码的中文或特殊字符标题 ID）。
 * @param ownerDocument 目标文档对象。
 * @param rawAnchorId 锚点 ID 原文（不含前导 `#`）。
 * @returns 命中的目标元素；空串或未命中时返回 `null`。
 */
export function findAnchorTargetElement(
  ownerDocument: Document,
  rawAnchorId: string
): HTMLElement | null {
  if (!rawAnchorId) {
    return null;
  }

  /** 按原文直接命中的目标元素。 */
  const directTarget = ownerDocument.getElementById(rawAnchorId);
  if (directTarget) {
    return directTarget;
  }

  // 关键步骤：原文未命中时解码后再查一次，避免非法百分号编码抛出 URIError 影响交互。
  try {
    /** URL 解码后的目标锚点 ID。 */
    const decodedAnchorId = decodeURIComponent(rawAnchorId);
    return ownerDocument.getElementById(decodedAnchorId);
  } catch {
    return null;
  }
}
