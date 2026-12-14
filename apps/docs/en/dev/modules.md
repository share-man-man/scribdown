# Modules

## apps/browser-extension

Browser extension host responsible for mounting the preview experience and popup settings.

| File | Description |
| --- | --- |
| `src/main.tsx` | Application entry point |
| `src/App.tsx` | Root preview component |
| `src/styles.css` | Global host stylesheet |
| `wxt.config.ts` | WXT configuration and extension manifest |

- Uses `@scribdown/markdown-renderer` to convert Markdown into interactive HTML
- Uses `@scribdown/ui-handdrawn` for unified hand-drawn styling

## apps/vscode-extension

VS Code extension host registering preview commands and displaying rendered output in a Webview.

| File | Description |
| --- | --- |
| `src/extension.ts` | Extension entry point and command registration |

- Command ID: `scribdown.openPreview`
- Registers the preview command on activation and opens the hand-drawn Webview
- Shares the full rendering core from `@scribdown/markdown-renderer`

## packages/markdown-renderer

Shared Markdown rendering engine providing unified Markdown-to-HTML conversion and client hydration.

**Key Exports**

```ts
renderMarkdown(markdownText: string, options?: RenderOptions): Promise<string>
renderCodeToHtml(codeText: string, language: string): Promise<string>
sanitizeHtmlWithDomPurify(unsafeHtml: string): string
```

- Optional dual-layer sanitization (`rehype-sanitize` + `DOMPurify`)
- Syntax highlighting powered by Shiki, math via KaTeX, and interactive Mermaid diagrams

## packages/ui-handdrawn

Hand-drawn visual library providing design tokens, stylesheets, and SVG stroke assets.

| File | Description |
| --- | --- |
| `src/styles.css` | Token variables and assembled visual styles |
| `src/assets/*` | Hand-drawn SVG strokes, callout icons, and button outlines |

- Consumes `@scribdown/shared` constants and naming conventions across hosts

## packages/shared

Cross-host foundation defining project-level names, platform/theme enums, locale contracts, and CSS class constants.

| File | Description |
| --- | --- |
| `src/constants.ts` | Project-wide constants and class names |
| `src/enums.ts` | Platform and theme enums |
| `src/index.ts` | Unified exports |

> All shared constants and enums must live here so host packages never diverge.

## tools

Automation scripts and local development utilities; see `tools/README.md` for details.
