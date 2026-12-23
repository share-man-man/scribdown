# Design Overview

This page serves as the entry point to Scribdown's visual direction, reading order, and design boundaries. For exact values, component specifications, and execution checklists, see the dedicated documents below.

## Where to Start

| Goal                                              | Document                                |
| ------------------------------------------------- | --------------------------------------- |
| Confirm visual direction                          | [Visual Baseline](#visual-baseline)     |
| Explore the new Manuscript style and brush assets | [Manuscript Style](./manuscript.md)     |
| Look up colors, fonts, spacing, and motion        | [Design Tokens](./tokens.md)            |
| Review component roles and interaction rules      | [Component Spec](./components.md)       |
| Produce design artboards in Pencil                | [Pencil Guide](./pencil-guide.md)       |
| Inspect the live standard fixture                 | [Live Render Preview](./render-preview) |

## One-Sentence Principle

Scribdown's UI goal is simple: **elevate Markdown reading with restrained hand-drawn warmth—never letting decoration compete with the content itself.**

## Core Decisions

- Body readability always takes precedence over chrome decoration.
- Hand-drawn character comes from organic lines, subtle texture, irregular corners, and rhythm—not heavy visual noise.
- Browser and VS Code previews share one unified visual language.
- Status feedback stays clear without disrupting long-form reading flow.
- Every implementation detail traces back to Design Tokens and Component Specs rather than pixel-tracing a reference image.

## Visual Baseline

Below is the live **Manuscript** render of the standard Markdown fixture (see [Live Render Preview](./render-preview)). Legacy static mockups are retired; the [Manuscript Style](./manuscript.md) spec, shared brush assets, and live render preview now form the single visual baseline.

![Manuscript style visual baseline](https://github.com/user-attachments/assets/074902ed-b74d-4ad0-9166-5fc9eafa1112)

### What to Learn from This Baseline

- Light shell chrome paired with a grounded paper sheet (animation-paper peg holes + corner framing marks)
- Clear hierarchy across headings, paragraphs, quotes, code blocks, diagrams, tables, and media using pen, pencil, and crayon roles
- Graceful integration of error states (broken images, video fallback, Mermaid errors, filtered HTML)
- Long-document comfort across the floating toolbar, outline drawer, wide tables, and code blocks

### What to Avoid

- Do not hardcode ad-hoc colors or strokes outside Design Tokens and `brushes.css` brush assets.
- Do not lay heavy, saturated crayon fills solidly beneath multi-line body text—readability always comes first.
- Do not leak host-specific shell behavior into shared Markdown body rendering rules.

## Host Adaptation

- Browser extension prioritizes compatibility across web and local Markdown documents.
- VS Code extension prioritizes narrow side-by-side panes and editor theme mapping.
- Host differences belong strictly in the outer shell and feature toggles, never in Markdown body rules.

## Further Reading

- [Design Tokens](./tokens.md)
- [Component Spec](./components.md)
- [Pencil Guide](./pencil-guide.md)
- [Live Render Preview](./render-preview)
- [Guide](../guide/introduction.md)
- [Architecture](../dev/architecture.md)
