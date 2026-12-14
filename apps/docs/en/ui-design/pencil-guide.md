# Pencil Execution Guide

Follow these steps in order, verifying each completion checklist before moving on.

When producing light-theme artboards, start by referencing the Image 2.0 render in [Design Overview](./overview.md#visual-baseline) for overall direction, while taking all exact colors, spacing, radii, and type scales from [Design Tokens](./tokens.md) and [Component Spec](./components.md).

## Core Setup (Steps 1–5)

1. **Register Design Tokens**: Add all light/dark color tokens plus shared font, radius, spacing, and motion tokens from [Design Tokens](./tokens.md) into Pencil Variables.
2. **Create Typography Styles**: Define all heading, body, and code text styles matching the token table.
3. **Build `HeadingRenderer` & `ParagraphRenderer`**: Include h1–h6 variants, absolute hover anchors, and a paragraph showing `emphasis`, `strong`, `delete`, `mark`, and explicit line breaks together.
4. **Build `DocumentShell`**: Use `--scribdown-color-bg` with low-noise paper grain on the outer layer and an `840px` default reading column.
5. **Build `ListRenderer`**: Unordered hand-drawn bullets (3 nesting levels), monospace ordered markers, and `8px` item spacing.

## Atomic & Core Components (Steps 6–11)

6. **Inline Primitives**: Build reusable `InlineCode`, `LinkRenderer` (all 4 states), and `HanddrawnDivider`.
7. **Core Blocks**: Build `Blockquote`, `CodeBlock` (header, line highlight, 4 copy states, horizontal scroll), and `ImageRenderer` (loading, normal, error fallback, fullscreen action).
8. **Extended Syntax**: Build `MermaidBlock` (normal + error fallback), `VideoRenderer` (`16:9` poster + play + fullscreen), `TableRenderer` (scrollable wrapper), and `TaskListRenderer` (`16px` hand-drawn checkbox).
9. **Build `FullscreenViewer`**: Shared `Overlay + TopBar + ContentStage` with `≥32px` safe padding for image, Mermaid, and video variants.
10. **Build `HtmlRenderer`**: Normal allowlisted HTML plus filtered placeholder card using `--scribdown-color-surface` and `--scribdown-color-border`.
11. **Build `LoadingSkeleton`**: Title + 3-line paragraph + code block + 2-line paragraph blocks pulsing `0.4`–`0.8` over `1.4s` (static under `prefers-reduced-motion`).

## Preview & Verification Artboards (Steps 12–19)

12. **Browser Preview / Default (`1440 × 1080`)**: Use `DocumentShell` populated from the standard fixture (see [Live Render Preview](./render-preview)), including broken image, Mermaid error, and filtered HTML states.
13. **Browser Preview / Long Content (`1440 × 1600`)**: Add extended prose, a 30+ line code block with horizontal scroll, and a multi-branch Mermaid diagram.
14. **VS Code Preview / Default (`1280 × 960`, `clip: true`)**: Same body components with lighter shell gradient opacity (`0.08`) to harmonize with VS Code themes.
15. **VS Code Preview / Narrow (`960 × 960`, `680px` content)**: Verify zero block overflow and clean horizontal scroll for tables and code.
16. **State Screens (`Empty`, `Loading`, `Error`, `Unsupported`)**: Build reusable `StateRenderer` with semantic colors and no mixed body content.
17. **Components / Core Blocks (`1600 × 1200`)**: Arrange all 18 visual components and key states systematically.
18. **Fullscreen Viewer (`1440 × 960`)**: Show image, Mermaid, and video fullscreen variants side by side.
19. **Final Acceptance Checklist**:
    - Browser and VS Code body rendering rules stay identical.
    - Every color, size, and transition comes from `--scribdown-*` tokens with no hardcoded values.
    - Hand-drawn warmth never reduces body readability.
    - All interactive components include `focus-visible` states.
