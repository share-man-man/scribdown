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

Below is the reference Image 2.0 preview generated from the standard Markdown fixture (see [Live Render Preview](./render-preview)). Use it as directional guidance for the light theme; extract its principles rather than copying individual pixels.

![Image 2.0 reference render](/ui-design.png)

### What to Learn from This Reference

- Light shell chrome paired with a steady, grounded reading column
- Clear visual hierarchy across headings, paragraphs, quotes, code blocks, and media
- Graceful integration of error states (broken images, Mermaid errors, filtered HTML)
- Long-document stability across wide tables, code blocks, and embedded media

### What Not to Copy Literally

- Do not trace individual handwritten strokes, illustrations, or OS window buttons pixel for pixel.
- Do not treat temporary colors from the render as canonical tokens.
- Do not sacrifice token discipline or readability just to match a static mockup.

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
