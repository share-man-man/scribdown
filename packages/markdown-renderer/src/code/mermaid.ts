/** 正文 Mermaid 入口：配置统一渲染器的全屏动作。 */
import {
  MERMAID_FULLSCREEN_BUTTON_CLASS_NAME,
  UI_ICON_CLASS_NAME,
  UI_ICON_VARIANT_CLASS_NAMES,
  t
} from "@scribdown/shared";
import { hydrateMermaidBlocks as hydrateRenderer, MERMAID_LANGUAGE_ID } from "./mermaid-renderer";
import { openMarkdownMermaidViewer } from "./mermaid-viewer";

// 正文场景的手绘全屏入口图标（复用 ui-handdrawn 单色手绘资产）。
const MERMAID_FULLSCREEN_ICON_SVG = `<span class="${UI_ICON_CLASS_NAME} ${UI_ICON_VARIANT_CLASS_NAMES.fullscreen}" aria-hidden="true"></span>`;

/**
 * 为正文中的图表创建或恢复统一渲染器实例。
 * @param rootElement Markdown 内容容器。
 */
function hydrateMermaidBlocks(rootElement: ParentNode): void {
  hydrateRenderer(rootElement, {
    actionLabel: t("mermaid.fullscreenButton"),
    actionIcon: MERMAID_FULLSCREEN_ICON_SVG,
    actionClassNames: [MERMAID_FULLSCREEN_BUTTON_CLASS_NAME],
    onAction: (svgSource, markdownSource) => {
      // ParentNode 可以是 Document、DocumentFragment 或 Element。
      const ownerDocument =
        rootElement.nodeType === 9 ? (rootElement as Document) : rootElement.ownerDocument;
      if (ownerDocument && svgSource)
        openMarkdownMermaidViewer(ownerDocument, svgSource, markdownSource);
    }
  });
}

export { hydrateMermaidBlocks, MERMAID_LANGUAGE_ID };
