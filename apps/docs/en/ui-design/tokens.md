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

| Token                              | Light     | Dark      | Description                                                              |
| ---------------------------------- | --------- | --------- | ------------------------------------------------------------------------ |
| `--scribdown-color-bg`             | `#e4ddcc` | `#0f1517` | Desk canvas: warm afternoon rice-gray / Moonlit Forest deep blue-green   |
| `--scribdown-color-surface`        | `#f1ecdf` | `#172024` | Document sheet (soft rice paper / moonlit forest sheet) and card surface |
| `--scribdown-color-text-primary`   | `#3a352e` | `#d7ded6` | Primary body ink (deep sepia / moonlight ink)                            |
| `--scribdown-color-text-secondary` | `#6b6458` | `#93a49f` | Secondary captions and muted text (graphite / mist sage)                 |
| `--scribdown-color-accent`         | `#4a6e55` | `#8fc2a3` | Primary moss-green accent for tables, emphasis, and interactive states   |
| `--scribdown-color-link`           | `#3f6788` | `#8db7d4` | Water-blue pencil: links, focus rings, and sheet corner trim marks       |
| `--scribdown-color-link-visited`   | `#6a5d8e` | `#ada9d8` | Dusk violet: visited links                                               |
| `--scribdown-color-mark`           | `#d8c592` | `#807145` | Wheat crayon: `<mark>` highlight wash                                    |
| `--scribdown-color-border`         | `#9a907e` | `#5d7072` | Graphite pencil: subtle strokes, tracks, and dividers                    |
| `--scribdown-color-danger`         | `#a54b3f` | `#dc9a90` | Vermilion pencil: strikethrough, error, and fallback states              |
| `--scribdown-color-warning`        | `#8c5d38` | `#d6b07c` | Ochre: warning and unsupported states                                    |
| `--scribdown-color-code-ink`       | `#6a5d8e` | `#ada9d8` | Dusk violet: code block structural ink                                   |
| `--scribdown-color-diagram-ink`    | `#94603f` | `#d6a47c` | Ochre clay: Mermaid diagram structural ink                               |

Decorative crayon palette (used only for outlines, side bars, short marks, photo tapes, and low-opacity washes):

| Token                            | Light     | Dark      | Description                       |
| -------------------------------- | --------- | --------- | --------------------------------- |
| `--scribdown-color-crayon-sky`   | `#a9b9c2` | `#435f6f` | Slate-sky crayon (Note / Info)    |
| `--scribdown-color-crayon-grass` | `#b0b99a` | `#486250` | Olive-sage crayon (Tip)           |
| `--scribdown-color-crayon-sun`   | `#d8c592` | `#807145` | Wheat-ochre crayon (Mark / Tape)  |
| `--scribdown-color-crayon-blush` | `#d4b1a2` | `#765452` | Blush-terracotta (Caution / Tape) |
| `--scribdown-color-crayon-lilac` | `#bab3c6` | `#575474` | Wisteria-lilac (Important / Tape) |
| `--scribdown-color-crayon-clay`  | `#ccb092` | `#6f5a46` | Warm clay (Warning / Tape)        |

Blockquote colors are derived from the tokens above with theme-specific ratios:

| Token                                       | Light Ratio                         | Dark Ratio                          |
| ------------------------------------------- | ----------------------------------- | ----------------------------------- |
| `--scribdown-color-blockquote-bg`           | `border` 18% + `surface`            | `border` 28% + `surface`            |
| `--scribdown-color-blockquote-text`         | `text-secondary` 88% + `surface`    | `text-secondary` 90% + `bg`         |
| `--scribdown-color-blockquote-link`         | `link` 86% + `text-primary`         | `link` 88% + `text-primary`         |
| `--scribdown-color-blockquote-link-visited` | `link-visited` 86% + `text-primary` | `link-visited` 88% + `text-primary` |

## Paper Grain & Shadows

| Token                         | Light                                | Dark                              | Description                                       |
| ----------------------------- | ------------------------------------ | --------------------------------- | ------------------------------------------------- |
| `--scribdown-paper-grain`     | `rgba(138, 106, 58, 0.34)`           | `rgba(207, 230, 223, 0.12)`       | Paper grain & fiber tint (for `paper-grain.svg`)  |
| `--scribdown-paper-edge`      | `rgba(154, 144, 126, 0.42)`          | `rgba(93, 112, 114, 0.45)`        | Subtle cut-paper perimeter stroke                 |
| `--scribdown-paper-shadow`    | Soft flat-sheet contact shadow       | Dark flat-sheet contact shadow    | Clean outer contact shadow for the document sheet |
| `--scribdown-peg-shadow`      | `inset 0 1px 2px rgba(58,53,46,.24)` | `inset 0 1px 2px rgba(0,0,0,.58)` | Inset recess shadow for top-center peg holes      |
| `--scribdown-viewer-backdrop` | `rgba(44, 39, 34, 0.84)`             | `rgba(8, 12, 14, 0.88)`           | Soft dim backdrop for image & Mermaid fullscreen  |
| `--scribdown-shadow-sm`       | `2px 3px 0 rgba(47, 38, 32, 0.13)`   | `2px 3px 0 rgba(0, 0, 0, 0.36)`   | Subtle elevation                                  |
| `--scribdown-shadow-md`       | `4px 6px 0 rgba(47, 38, 32, 0.18)`   | `4px 6px 0 rgba(0, 0, 0, 0.48)`   | Cards and floating overlays                       |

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
