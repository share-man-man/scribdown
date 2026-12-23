# Component Spec

This page defines Scribdown's public visual components, shared inline text layer, and core interaction specifications. See [Design Overview](./overview.md) for visual principles and [Design Tokens](./tokens.md) for numeric values.

## Responsibility Model

| Type                  | Meaning in Scribdown                                  | Listed as Visual Component |
| --------------------- | ----------------------------------------------------- | -------------------------- |
| Block Component       | Owns block-level nodes or rich media containers       | Yes                        |
| Mark Capability       | Shared rules for inline formatting marks              | No (not split per mark)    |
| Inline Node Component | Interactive or distinct inline elements               | Case by case               |
| Shell Component       | Page containers, state views, and fullscreen overlays | Yes                        |

## Shared Inline Layer

| Capability       | Covers                                             | Notes                          |
| ---------------- | -------------------------------------------------- | ------------------------------ |
| `InlineTextFlow` | Text concatenation, soft breaks, escapes, entities | Keeps inline text flow stable  |
| `InlineMarks`    | `emphasis`, `strong`, `delete`, `mark`             | Shared inline styling          |
| `HardBreak`      | `break`                                            | Handled inside the inline flow |

> `LinkRenderer` and `InlineCode` remain dedicated components because they carry distinct interaction states and visual styling.

## Component Inventory

| Group                   | Components                                                                                                   | Summary                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| Shell & States          | `DocumentShell`, `LoadingSkeleton`, `StateRenderer`, `FullscreenViewer`                                      | Page shell, loading/error states, fullscreen overlay  |
| Text & Lists            | `HeadingRenderer`, `ParagraphRenderer`, `ListRenderer`, `TaskListRenderer`, `Blockquote`, `HanddrawnDivider` | Headings, body paragraphs, lists, quotes, dividers    |
| Inline & Light Controls | `InlineCode`, `LinkRenderer`                                                                                 | Inline code chips and interactive links               |
| Rich Media & Blocks     | `CodeBlock`, `ImageRenderer`, `MermaidBlock`, `VideoRenderer`, `TableRenderer`, `HtmlRenderer`               | Code, images, diagrams, video, tables, sanitized HTML |

There are `18` public visual components in total.

## Shell & States

### `DocumentShell`

- Background uses `--scribdown-color-bg`
- Default reading column max width `840px`
- Subtle low-noise paper grain and lightweight outer frame in light mode without compromising legibility

### `LoadingSkeleton`

- Sequence: title bar → 3-line paragraph group → code block placeholder → 2-line paragraph group
- Skeleton fill uses `--scribdown-color-border`
- Pulses between `0.4` and `0.8` opacity over `1.4s`; disabled under `prefers-reduced-motion`

### `StateRenderer`

| Variant       | Color                              | Meaning                             |
| ------------- | ---------------------------------- | ----------------------------------- |
| `Empty`       | `--scribdown-color-text-secondary` | No renderable content               |
| `Error`       | `--scribdown-color-danger`         | Rendering failed with error summary |
| `Unsupported` | `--scribdown-color-warning`        | Unsupported syntax or capability    |

### `FullscreenViewer`

- Structure: `Overlay + SlimTopBar(40px) + ContentStage` with `--scribdown-viewer-backdrop`
- TopBar: compact `40px` single-row header unified across Image and Mermaid viewers (title/meta, zoom/reset controls, close button)
- Content stage uses narrow `8px` safe padding and `1.0` viewport fit: vector Mermaid SVGs scale up losslessly to fill the viewport, while images fit large photos edge-to-edge and cap small assets at `2x` to avoid pixelation

## Text & Lists

### `HeadingRenderer`

- Uses `--scribdown-font-heading` and the defined heading type scale
- Hover reveals a subtle `#` anchor positioned absolutely to avoid shifting text
- Signature watercolor highlighter stroke under heading text

### `ParagraphRenderer`

- Uses body text scale with `--scribdown-space-3`–`--scribdown-space-5` vertical rhythm
- Supports `emphasis`, `strong`, `delete`, `mark`, and explicit breaks inline

### `ListRenderer` & `TaskListRenderer`

- Supports 3-level nesting for both ordered and unordered lists with custom hand-drawn markers
- Task lists replace markers with `16px` hand-drawn checkboxes and strike through completed items

### `Blockquote` & `HanddrawnDivider`

- Blockquote uses a hand-drawn accent left bar and `--scribdown-color-blockquote-bg`
- Dividers replace flat `<hr>` rules with organic sketched strokes

## Inline & Rich Blocks

### `InlineCode` & `LinkRenderer`

- `InlineCode` uses `--scribdown-font-code` with subtle surface contrast
- `LinkRenderer` distinguishes default, hover, visited, and `focus-visible` states (`2px` outline, `2px` offset)

### `CodeBlock`

- Structure: `Header + ScrollArea` with language ribbon, fixed line-number gutter, copy button (`default / hover / focus-visible / copied`), and horizontal scroll for long lines

### `ImageRenderer`, `MermaidBlock`, `VideoRenderer`

- Support normal, loading, and graceful fallback states without breaking document rhythm
- Include interactive zoom/pan/fullscreen viewer controls where applicable

### `TableRenderer` & `HtmlRenderer`

- Tables wrap in horizontally scrollable containers with clear header contrast and hover copy control
- Raw HTML passes through `rehype-sanitize + DOMPurify`; disallowed elements degrade safely

## Callouts & Containers

- **GitHub Alerts**: `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`
- **Colon Containers**: `::: tip`, `note`, `info`, `important`, `warning`, `caution`, `danger`
- **Collapsible Details**: `::: details Title` renders as native `<details>`, automatically expanded when exporting to PDF

See [Live Render Preview](./render-preview) for every block rendered live.

## Math Equations

Powered by KaTeX with offline fonts bundled for both extensions:

- **Inline math**: `$...$` (currency like `$5 and $10` stays plain text)
- **Display math**: `$$ ... $$` or ` ```math ` blocks with TeX copy support and horizontal scroll for wide formulas
- **Security**: runs with `trust: false` so dangerous TeX macros cannot inject links or HTML attributes
