/**
 * 数学公式 DOM hydration：为块级公式挂载复制按钮，并在选区复制时输出原始 TeX 文本。
 */

import {
  MATH_CLASS_NAME,
  MATH_COPY_BUTTON_CLASS_NAME,
  MATH_DISPLAY_CLASS_NAME,
  MATH_DISPLAY_DELIMITER,
  MATH_INLINE_DELIMITER,
  t
} from "@scribdown/shared";

import {
  copyMarkdownTextWithFeedback,
  createMarkdownCopyButton,
  readMarkdownSource
} from "../shared/copy-control";

/** 已绑定复制事件的块级公式复制按钮；WeakSet 不会把 detached 节点状态误带到 clone。 */
const boundMathCopyButtonElements = new WeakSet<HTMLButtonElement>();

/** 已注册选区复制监听的 document，每个 document 只注册一次。 */
const boundMathCopyDocuments = new WeakSet<Document>();

/** KaTeX MathML 中保存 TeX 原文的 annotation 选择器。 */
const MATH_TEX_ANNOTATION_SELECTOR = 'annotation[encoding="application/x-tex"]';

/**
 * 为根节点内的块级公式挂载复制按钮，并启用选区复制 TeX 原文。
 * @param rootElement 包含 Markdown 渲染结果的根节点。
 */
export function hydrateMathBlocks(rootElement: ParentNode): void {
  /** 当前根节点内的块级公式集合。 */
  const displayElements = rootElement.querySelectorAll<HTMLElement>(`.${MATH_DISPLAY_CLASS_NAME}`);
  displayElements.forEach(ensureMathCopyButton);

  // 关键步骤：存在公式时注册选区复制监听，选中公式复制时写入 TeX 原文而非排版字形。
  /** 首个公式节点，用于取得所属 document。 */
  const firstMathElement = rootElement.querySelector(`.${MATH_CLASS_NAME}`);
  /** 公式所属 document。 */
  const ownerDocument = firstMathElement?.ownerDocument;
  if (ownerDocument && !boundMathCopyDocuments.has(ownerDocument)) {
    ownerDocument.addEventListener("copy", handleMathSelectionCopy);
    boundMathCopyDocuments.add(ownerDocument);
  }
}

/**
 * 选区复制：选区端点落在公式内时扩展到整条公式，并把纯文本中的公式替换为带定界符的 TeX 原文。
 * @param event 复制事件。
 */
function handleMathSelectionCopy(event: ClipboardEvent): void {
  /** 事件所属 document。 */
  const ownerDocument = (event.currentTarget as Document | null) ?? document;
  /** 当前选区。 */
  const selection = ownerDocument.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !event.clipboardData) {
    return;
  }
  /** 选区范围。 */
  const range = selection.getRangeAt(0);
  /** 选区起点所在公式。 */
  const startKatex = closestKatexElement(range.startContainer);
  /** 选区终点所在公式。 */
  const endKatex = closestKatexElement(range.endContainer);
  if (startKatex) range.setStartBefore(startKatex);
  if (endKatex) range.setEndAfter(endKatex);

  /** 选区内容副本。 */
  const fragment = range.cloneContents();
  if (!fragment.querySelector(MATH_TEX_ANNOTATION_SELECTOR)) {
    return;
  }
  /** 保留常规富文本粘贴行为的 HTML。 */
  const container = ownerDocument.createElement("div");
  container.append(fragment.cloneNode(true));
  event.clipboardData.setData("text/html", container.innerHTML);

  // 关键步骤：用 annotation 中的 TeX 替换整条 KaTeX 输出，块级加 `$$`、行内加 `$`。
  fragment.querySelectorAll<HTMLElement>(".katex").forEach((katexElement) => {
    /** 公式 TeX 原文。 */
    const texSource = katexElement.querySelector(MATH_TEX_ANNOTATION_SELECTOR)?.textContent;
    if (texSource === null || texSource === undefined) return;
    /** 是否为块级公式。 */
    const isDisplay = katexElement.parentElement?.classList.contains("katex-display") ?? false;
    /** 公式定界符。 */
    const delimiter = isDisplay ? MATH_DISPLAY_DELIMITER : MATH_INLINE_DELIMITER;
    katexElement.replaceWith(ownerDocument.createTextNode(`${delimiter}${texSource}${delimiter}`));
  });
  event.clipboardData.setData("text/plain", fragment.textContent ?? "");
  event.preventDefault();
}

/**
 * 查找节点所在的 KaTeX 公式根节点。
 * @param node 选区端点节点。
 * @returns KaTeX 根节点；不在公式内时为 `null`。
 */
function closestKatexElement(node: Node): Element | null {
  /** 文本节点向上取父元素后再查找。 */
  const element = node.nodeType === node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return element?.closest(".katex") ?? null;
}

/**
 * 确保块级公式右上角存在已绑定事件的复制按钮。
 * @param displayElement 块级公式根节点。
 */
function ensureMathCopyButton(displayElement: HTMLElement): void {
  /** 已存在的复制按钮（morphdom 更新后可能保留）。 */
  let copyButtonElement = displayElement.querySelector<HTMLButtonElement>(
    `:scope > .${MATH_COPY_BUTTON_CLASS_NAME}`
  );
  if (!copyButtonElement) {
    copyButtonElement = createMarkdownCopyButton(displayElement.ownerDocument, t("math.copy"));
    copyButtonElement.classList.add(MATH_COPY_BUTTON_CLASS_NAME);
    displayElement.append(copyButtonElement);
  }
  if (boundMathCopyButtonElements.has(copyButtonElement)) {
    return;
  }
  copyButtonElement.addEventListener("click", handleMathCopyClick);
  boundMathCopyButtonElements.add(copyButtonElement);
}

/**
 * 处理块级公式复制按钮点击，复制解析阶段保存的 Markdown 原文。
 * @param event 复制按钮点击事件。
 */
function handleMathCopyClick(event: MouseEvent): void {
  /** 被点击的复制按钮。 */
  const copyButtonElement = event.currentTarget as HTMLButtonElement;
  /** 按钮所属块级公式。 */
  const displayElement = copyButtonElement.closest<HTMLElement>(`.${MATH_DISPLAY_CLASS_NAME}`);
  if (!displayElement) {
    return;
  }
  /** 公式原文；缺失时退回 MathML annotation 中的 TeX。 */
  const mathText =
    readMarkdownSource(displayElement) ??
    displayElement.querySelector(MATH_TEX_ANNOTATION_SELECTOR)?.textContent ??
    "";
  void copyMarkdownTextWithFeedback(copyButtonElement, mathText, t("math.copy"));
}
