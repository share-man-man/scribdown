# Introduction

Scribdown is a Markdown renderer designed around a **hand-drawn aesthetic**, available as both a browser extension and a VS Code extension to deliver a unified, safe, and warm reading experience.

## Positioning

| Dimension              | Description                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| Reading Experience     | Clear, dependable Markdown rendering balancing legibility with tactile warmth                                   |
| Cross-Host Consistency | The browser extension and VS Code extension share the same rendering core so body typography stays identical    |
| Hand-Drawn Aesthetic   | Paper grain, organic ink strokes, low-saturation palettes, and restrained motion that elevate long-form reading |
| Safe by Default        | Raw HTML passes through dual-layer sanitization, with graceful degradation for untrusted or broken resources    |

## Use Cases

- Reading Markdown files and raw documents in the browser
- Previewing Markdown while editing in VS Code
- Embedding a unified visual language and safe rendering pipeline across hosts

## Documentation Entry Points

- [Quick Start](./quick-start.md): installation, build, development, and debugging workflow
- [Design Overview](../ui-design/overview.md): visual direction, design tokens, component specs, and reference renders
- [Architecture](../dev/architecture.md): repository structure, package dependencies, and rendering pipeline

## Supported Platforms

- **Browser Extension**: Chrome, Edge, and Firefox (WebExtension API)
- **Editor Extension**: VS Code Extension (Webview preview panel)

## Core Capabilities

- Full Manuscript Markdown rendering (CommonMark, GFM, frontmatter, callouts, math equations, hand-drawn Mermaid diagrams)
- Unified deterministic random factor driving subtle organic variation across borders, list/task icons, language rings, corner photo tapes, and failure icons
- Floating toolbar with collapsible outline drawer, page width, reading density, one-click theme switcher (System / Soft Rice Paper / Moonlit Forest), and minimize/restore mode
- Slim fullscreen viewers for images and Mermaid diagrams (1.0 viewport fit, lossless vector upscaling) plus dual-layer HTML sanitization

## Preview

### Editorial Layout & Outline Drawer

![Editorial layout and outline drawer](https://github.com/user-attachments/assets/074902ed-b74d-4ad0-9166-5fc9eafa1112)

### Syntax Highlighting & One-Click Copy

![Syntax highlighting and one-click copy](https://github.com/user-attachments/assets/c5fd1bec-9df2-44e4-bd00-dbe9fddd9ef7)

### Hand-Drawn Mermaid Diagrams

![Hand-drawn Mermaid diagrams](https://github.com/user-attachments/assets/b577ecd3-bc98-4c7d-ad2d-d5551eacc047)

### Browser Extension Manuscript Popup

![Browser extension Manuscript popup](https://github.com/user-attachments/assets/92e94a40-ae73-4987-9329-e46d2c360014)

## Export to PDF

In either the browser extension or VS Code preview, open **More → Export PDF** from the floating toolbar in the top-right corner. The browser extension opens the print dialog directly, while the VS Code extension opens a print-ready page in your default browser. Choose a printer or select **Save as PDF**.

Printed pages reuse the Markdown preview typography reflowed for your selected paper size and margins. Collapsed sections automatically expand, long code lines wrap cleanly, and text remains selectable. To include paper background color and texture, enable **Background graphics** in your browser's print dialog.

Wide Markdown tables with many columns are automatically split into groups in column order. Each group repeats the first column and indicates its column range so readers can trace every row across pages.
