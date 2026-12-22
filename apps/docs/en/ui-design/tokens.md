# Design Tokens

All public CSS variables use the `--scribdown-` prefix to prevent naming collisions with host pages or third-party styles. See [Design Overview](./overview.md) for the high-level direction and [Component Spec](./components.md) for component usage.

> The single source of truth for tokens is `packages/ui-handdrawn/src/styles/tokens.css`. Always update tokens there—never redefine literal colors in application code.

## Theming Model

Tokens are organized in two layers:

- **Palette layer** (`--scribdown-palette-light-*` / `--scribdown-palette-dark-*`): raw values for light and dark themes, defined once each.
- **Semantic layer** (`--scribdown-color-*`, etc.): consumed by components via `var()` mappings with no literal colors.

Theme precedence from lowest to highest:

| Scenario      | Trigger                                                      | Effective Rule                                         |
| ------------- | ------------------------------------------------------------ | ------------------------------------------------------ |
| Default       | None                                                         | Light theme                                            |
| Follow OS     | OS dark mode enabled                                         | `@media (prefers-color-scheme: dark)` switches to dark |
| Host override | `scribdown-theme-dark` / `scribdown-theme-light` on `<html>` | Overrides system preference                            |

The override class names are exported from `@scribdown/shared` as `SCRIBDOWN_THEME_DARK_CLASS_NAME` and `SCRIBDOWN_THEME_LIGHT_CLASS_NAME`. Always import those constants instead of hardcoding strings.

## Colors

| Token                              | Light     | Dark      | Description                                        |
| ---------------------------------- | --------- | --------- | -------------------------------------------------- |
| `--scribdown-color-bg`             | `#ebe1c8` | `#1e1915` | Page canvas: warm rice paper / dark warm sepia     |
| `--scribdown-color-surface`        | `#f8f0db` | `#2a241f` | Document sheet, cards, and content surfaces        |
| `--scribdown-color-text-primary`   | `#2f2620` | `#ebdfcc` | Primary body ink                                   |
| `--scribdown-color-text-secondary` | `#786758` | `#ae9b85` | Secondary captions and muted text                  |
| `--scribdown-color-accent`         | `#436b5b` | `#7ebbab` | Primary accent for emphasis and interactive states |
| `--scribdown-color-link`           | `#355a7d` | `#94b8de` | Default links                                      |
| `--scribdown-color-link-visited`   | `#6a527b` | `#b39bcd` | Visited links                                      |
| `--scribdown-color-mark`           | `#d7ab48` | `#d3aa57` | `<mark>` highlight wash                            |
| `--scribdown-color-border`         | `#c5ad8a` | `#5a4a39` | Subtle strokes and dividers                        |
| `--scribdown-color-danger`         | `#a8504a` | `#db847a` | Error state                                        |
| `--scribdown-color-warning`        | `#8d6432` | `#d3a45f` | Warning / unsupported state                        |
| `--scribdown-color-code-ink`       | `#5e5483` | `#beacdc` | Code block frame ink                               |

Blockquote colors are derived from the tokens above with theme-specific ratios:

| Token                                       | Light Ratio                         | Dark Ratio                          |
| ------------------------------------------- | ----------------------------------- | ----------------------------------- |
| `--scribdown-color-blockquote-bg`           | `border` 18% + `surface`            | `border` 28% + `surface`            |
| `--scribdown-color-blockquote-text`         | `text-secondary` 88% + `surface`    | `text-secondary` 90% + `bg`         |
| `--scribdown-color-blockquote-link`         | `link` 86% + `text-primary`         | `link` 88% + `text-primary`         |
| `--scribdown-color-blockquote-link-visited` | `link-visited` 86% + `text-primary` | `link-visited` 88% + `text-primary` |

## Paper Grain & Shadows

| Token                      | Light                              | Dark                            | Description                                       |
| -------------------------- | ---------------------------------- | ------------------------------- | ------------------------------------------------- |
| `--scribdown-paper-grain`  | `rgba(132, 96, 44, 0.10)`          | `rgba(211, 170, 87, 0.10)`      | Paper grain speckle                               |
| `--scribdown-paper-fiber`  | `rgba(67, 107, 91, 0.06)`          | `rgba(126, 187, 171, 0.07)`     | Paper fiber micro-dots                            |
| `--scribdown-paper-edge`   | `rgba(168, 138, 98, 0.46)`         | `rgba(104, 84, 62, 0.48)`       | Subtle cut-paper perimeter stroke                 |
| `--scribdown-paper-shadow` | Soft flat-sheet contact shadow     | Dark flat-sheet contact shadow  | Clean outer contact shadow for the document sheet |
| `--scribdown-shadow-sm`    | `2px 3px 0 rgba(47, 38, 32, 0.13)` | `2px 3px 0 rgba(0, 0, 0, 0.36)` | Subtle elevation                                  |
| `--scribdown-shadow-md`    | `4px 6px 0 rgba(47, 38, 32, 0.18)` | `4px 6px 0 rgba(0, 0, 0, 0.48)` | Cards and floating overlays                       |

Component shadows use crisp zero-blur ink offsets, while the document sheet (`.scribdown-markdown`) keeps a clean, uniform reading surface lifted off the canvas with a subtle cut edge and soft outer contact shadow.

## Typography Stacks

Scribdown uses system fonts exclusively with zero bundled WOFF2 payload. Stacks place **Latin fonts first, CJK fonts second, generic family third, and emoji last** so Latin characters never fall back to low-quality glyphs bundled inside CJK fonts.

| Token                      | Value                                                                                                                                                                                               | Purpose                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `--scribdown-font-body`    | `Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, "Times New Roman", "Songti SC", "SimSun", "Noto Serif CJK SC", "Source Han Serif SC", serif, "Apple Color Emoji", "Segoe UI Emoji"`  | Body serif stack                      |
| `--scribdown-font-heading` | `Charter, "Bitstream Charter", "Sitka Text", Cambria, Georgia, "Times New Roman", "Kaiti SC", STKaiti, KaiTi, "AR PL UKai CN", "Songti SC", "SimSun", serif, "Apple Color Emoji", "Segoe UI Emoji"` | Heading and calligraphic accent stack |
| `--scribdown-font-code`    | `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`                                                                                                            | Monospace code stack                  |

## Border Radius

Slightly irregular four-corner radii reinforce organic hand-drawn warmth:

| Token                   | Value                 | Purpose                              |
| ----------------------- | --------------------- | ------------------------------------ |
| `--scribdown-radius-sm` | `8px 10px 9px 11px`   | Inline elements and compact controls |
| `--scribdown-radius-md` | `14px 16px 13px 17px` | Cards, blockquotes, and containers   |

## Spacing

Built on a 4px grid:

| Token                 | Value  | Description               |
| --------------------- | ------ | ------------------------- |
| `--scribdown-space-1` | `4px`  | Minimum gap               |
| `--scribdown-space-2` | `8px`  | Tight gap                 |
| `--scribdown-space-3` | `12px` | Compact padding           |
| `--scribdown-space-4` | `16px` | Default component padding |
| `--scribdown-space-5` | `24px` | Block spacing             |
| `--scribdown-space-6` | `32px` | Large spacing             |
| `--scribdown-space-7` | `48px` | Section spacing           |

## Motion

| Token                         | Value                          | Description                              |
| ----------------------------- | ------------------------------ | ---------------------------------------- |
| `--scribdown-duration-fast`   | `120ms`                        | Lightweight feedback (hover, icon color) |
| `--scribdown-duration-base`   | `200ms`                        | Standard transitions (drawer, dropdown)  |
| `--scribdown-easing-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Default easing curve                     |

## Runtime Variables

| Token                         | Source                           | Description                                                      |
| ----------------------------- | -------------------------------- | ---------------------------------------------------------------- |
| `--scribdown-toc-toggle-icon` | `tokens.css`                     | Shared disclosure chevron SVG                                    |
| `--scribdown-content-width`   | Written to `<html>` at runtime   | Reading column width controlled via toolbar                      |
| `--scribdown-toc-width`       | Written to `.scribdown-toc-host` | Resizable TOC drawer width (`180px`–`640px`, max 70% host width) |

## Type Scale

| Style       | Size     | Line Height | Weight | Usage                           |
| ----------- | -------- | ----------- | ------ | ------------------------------- |
| Body        | `16px`   | `1.65`      | `400`  | Default body text               |
| `h1`        | `34px`   | `1.2`       | `700`  | Document title                  |
| `h2`        | `26px`   | `1.3`       | `700`  | Primary section heading         |
| `h3`        | `21px`   | `1.35`      | `600`  | Subsection heading              |
| `h4`        | `18px`   | `1.4`       | `600`  | Level-4 heading                 |
| `h5`        | `16px`   | `1.5`       | `600`  | Level-5 heading                 |
| `h6`        | `14px`   | `1.5`       | `600`  | Level-6 heading                 |
| Code block  | `14px`   | `1.65`      | `500`  | Fenced and indented code blocks |
| Inline code | `0.86em` | `1.2`       | `600`  | Scales with surrounding text    |

## Implementation Rules

| Category   | Rule                                                                                    |
| ---------- | --------------------------------------------------------------------------------------- |
| Colors     | Consume semantic `--scribdown-color-*` only—never raw palette variables or hex literals |
| Themes     | Import theme class constants from `@scribdown/shared`                                   |
| Spacing    | Follow the 4px scale (`16`, `24`, `32` preferred for containers)                        |
| Typography | Stick to the defined scale above                                                        |
| Radius     | Keep sibling elements on the same radius token                                          |
| Shadows    | Use crisp ink offsets rather than heavy blurred shadows                                 |
| Motion     | Reference `--scribdown-duration-*` and `--scribdown-easing-standard`                    |
