<p align="center">
  <img src="./assets/icon.png" width="76" alt="Scribdown logo" />
</p>

<h1 align="center">Scribdown Markdown Preview</h1>

<p align="center">
  Read and preview Markdown like hand-drawn sketchbook notes right inside VS Code.
</p>

<p align="center">
  <strong>English</strong> | <a href="https://github.com/share-man-man/scribdown/blob/HEAD/apps/vscode-extension/README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://share-man-man.github.io/scribdown/en/"><strong>Documentation</strong></a> ·
  <a href="https://chromewebstore.google.com/detail/scribdown/cfdaapmbiekdlifhkikehddnbdppfjoa">Chrome Extension</a> ·
  <a href="https://github.com/share-man-man/scribdown">GitHub</a> ·
  <a href="https://github.com/share-man-man/scribdown/issues">Issues</a>
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/f37b2c48-38c3-438d-9aaf-960721abe7cb" alt="Scribdown live walkthrough" width="100%" />
</p>

## Features

- **Manuscript Paper & Moonlit Forest**: Soft rice-paper daytime theme and cool blue-green Moonlit Forest night theme — follow your system automatically or switch on the fly from the floating toolbar.
- **Live Preview & Editor Sync**: Instant incremental updates as you edit while preserving scroll position, bidirectional scroll sync between editor and preview, cursor-aligned block and table-row highlight (with offscreen direction hints), and automatic switching when you move between Markdown tabs.
- **Rich Markdown & Diagrams**: Tables with raw Markdown copy, 6-level hand-drawn lists, task lists, footnotes, YAML frontmatter cards, GitHub Alerts (`[!NOTE]` etc.) and `::: tip` / `::: details` containers, crayon highlights, taped images with fullscreen inspection, Shiki syntax highlighting with line numbers and one-click copy, offline KaTeX math equations, and interactive hand-drawn Mermaid diagrams with zoom, pan, and fullscreen view.
- **Thoughtful Reading Tools**: Collapsible, resizable table-of-contents sidebar, adjustable page width and reading density (75%–150%), collapsible minimized toolbar, built-in find (`Cmd/Ctrl+F`), and 10 interface languages.
- **Workspace Links & PDF Export**: Open relative workspace links in the editor with same-file and cross-file heading anchor navigation (`foo.md#section`), open external links in your default browser, and export clean paginated PDFs with wide tables automatically grouped across pages.
- **Safe & Private by Default**: Built-in dual-layer HTML sanitization with strict Webview CSP; completely local with zero accounts, tracking, or analytics — sharing the same reading experience as the [Scribdown Chrome Extension](https://chromewebstore.google.com/detail/scribdown/cfdaapmbiekdlifhkikehddnbdppfjoa).

## Preview

### Editorial Layout & Outline Drawer

Warm paper typography paired with a collapsible, resizable table-of-contents sidebar for effortless navigation across long documents.

<p align="center">
  <img src="https://github.com/user-attachments/assets/074902ed-b74d-4ad0-9166-5fc9eafa1112" alt="Scribdown layout and table of contents sidebar" width="100%" />
</p>

### Syntax Highlighting & One-Click Copy

Crisp code highlighting with fixed line numbers, hand-drawn language ribbons, and instant copy feedback.

<p align="center">
  <img src="https://github.com/user-attachments/assets/c5fd1bec-9df2-44e4-bd00-dbe9fddd9ef7" alt="Scribdown syntax highlighting and copy button" width="100%" />
</p>

### Interactive Mermaid Diagrams

Flowcharts and sequence diagrams render inline with zoom, pan, and fullscreen inspection built in.

<p align="center">
  <img src="https://github.com/user-attachments/assets/b577ecd3-bc98-4c7d-ad2d-d5551eacc047" alt="Scribdown Mermaid diagram rendering" width="100%" />
</p>

## Usage

1. Open any Markdown (`.md`) file in VS Code.
2. Open the side-by-side preview using any of the following:
   - Command Palette: **Scribdown: Open Scribdown Preview**
   - Editor title bar: click the Scribdown preview icon in the top-right corner
   - Editor context menu: right-click and select **Open Scribdown Preview**
3. Edit your document to see live updates; switching to another Markdown file automatically updates the preview.
4. Use the floating toolbar in the top-right corner to toggle the outline sidebar, adjust page width and reading density, switch themes or language, minimize the toolbar, or open **More → Export PDF** to print or save as PDF in your default browser.

## Settings

| Setting              | Description                                                                                                                                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scribdown.language` | Choose the interface language (`en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `es`, `fr`, `de`, `pt-BR`, `ru`). When unset, Scribdown follows VS Code's display language automatically. You can also change it from the preview toolbar. |

## Requirements

- VS Code `^1.90.0`

---

Released under the [MIT License](./LICENSE).
