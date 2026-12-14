# Introduction

Scribdown is a Markdown renderer designed around a **hand-drawn aesthetic**, available as both a browser extension and a VS Code extension to deliver a unified, safe, and warm reading experience.

## Positioning

| Dimension | Description |
| --- | --- |
| Reading Experience | Clear, dependable Markdown rendering balancing legibility with tactile warmth |
| Cross-Host Consistency | The browser extension and VS Code extension share the same rendering core so body typography stays identical |
| Hand-Drawn Aesthetic | Paper grain, organic ink strokes, low-saturation palettes, and restrained motion that elevate long-form reading |
| Safe by Default | Raw HTML passes through dual-layer sanitization, with graceful degradation for untrusted or broken resources |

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

- Full Markdown rendering (CommonMark, GFM, callouts, math, Mermaid, frontmatter)
- Expressive hand-drawn components with interactive feedback
- Theme, reading width, typography density, and language preferences
- Safe HTML sanitization and clear fallback states

## Export to PDF

In either the browser extension or VS Code preview, open **More → Export PDF** from the floating toolbar in the top-right corner. The browser extension opens the print dialog directly, while the VS Code extension opens a print-ready page in your default browser. Choose a printer or select **Save as PDF**.

Printed pages reuse the Markdown preview typography reflowed for your selected paper size and margins. Collapsed sections automatically expand, long code lines wrap cleanly, and text remains selectable. To include paper background color and texture, enable **Background graphics** in your browser's print dialog.

Wide Markdown tables with many columns are automatically split into groups in column order. Each group repeats the first column and indicates its column range so readers can trace every row across pages.
