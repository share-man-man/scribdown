# Manuscript Style

Scribdown's new visual direction, **Manuscript**: _the pen sets the structure, the pencil draws the guides, the crayon adds the mood. The interface steps back so the content can step forward._ Daytime reads like drawing paper on a summer afternoon; night mode reads like a sketchbook in a moonlit forest.

::: tip Current status
Fully landed across `packages/ui-handdrawn`, `packages/markdown-renderer`, the browser extension (floating toolbar + Manuscript Popup), and the docs site: both palettes (day "soft rice paper", night "moonlit forest"), unified `pen-*` / `pencil-*` / `crayon-*` / `paper-*` naming across all 78 assets registered 1:1 in `brushes.css` (74 pure monochrome `#000` masks + 4 transparent-backdrop day/night accent-colored `crayon-scrollbar-*-{light|dark}` thumbs), complete sheet shell (`paper-grain.svg` texture + top-center animation-paper peg holes + 4 blue-pencil `pencil-trim-corner` framing marks), unified deterministic syntax random factor `--scribdown-rand` (keeping the outer sheet steady while subtly varying list/task icons, code language rings, failure icons, and wide photo tape colors/angles), unified nine-slice rounded hand-drawn frames in `frame.css` (covering cards, floating toolbar with theme switcher & minimize mode, language submenu popovers, Manuscript extension Popup, slim 40px `1.0`-fit image & Mermaid fullscreen viewers, copy buttons, and docs homepage controls), crayon heading bands, clean standard inline code pills plus zero-JS pure CSS `box-decoration-break: clone` inline decorations (crayon highlight / vermilion pencil strikethrough / pencil underline / inline invalid-math dashed band), 6-level upright hand-drawn unordered list bullets and graphite-textured `pencil-checkbox.svg` task boxes, blockquotes, callouts (crayon outline + faint crayon wash), pencil rounded-corner TOC & frontmatter cards, pen-stroke TOC drawer edge, right-angle solid pencil details frames, organic variable-pressure `pencil-line-*` / `pencil-dash-*` strokes, dusk-violet code blocks / moss-green rounded-pen tables (with `pencil-hatch` header & crayon row hover) / ochre Mermaid diagrams (`pencil-ring` label + pencil rounded action buttons + scale-adaptive hand-drawn flowchart & sequence diagram nodes/edges), all 25 monochrome hand-drawn UI/disclosure/homepage icons, crayon hover/active button fills, wide low-intrusion taped photos, dedicated pencil-stroke image/video/diagram failure icons with right-angle dashed boxes, and backdrop-free pencil-track + accent crayon scrollbars plus bidirectional pure-CSS scroll shadows for code blocks, tables, and TOC. The Shiki theme continues per the [rollout order](#rollout-order).
:::

- Interactive prototype: [manuscript-prototype.html](/ui-design/manuscript-prototype.html) (toggle day / night in the top-right corner). Every stroke in the prototype comes straight from `packages/ui-handdrawn/src/assets`, the same files the real implementation uses.
- Prototype source: `scripts/manuscript-prototype/template.html`. After editing the template or regenerating brushes, run `pnpm run build:prototype` to sync it.

![Brush assets and palette](/ui-design/manuscript/materials.jpg)

## Design Decisions

| Decision                                            | Notes                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Replace the current style outright                  | No parallel themes; token names stay, only values change                                        |
| No margin cut numbers                               | The sheet keeps only animation-paper peg holes and corner framing marks                         |
| Cool night theme                                    | "Moonlit forest" blue-green direction, see [Palette](#palette)                                  |
| Design files retired                                | The prototype plus the brush assets are the visual baseline                                     |
| Hand-drawn pen frames for tables and code blocks    | Same nine-slice composition as `frame.css`                                                      |
| No full crayon fills behind blockquotes or callouts | Blockquote = crayon side bar + fading crayon wash; callout = crayon outline + faint crayon wash |
| Brush assets carry no color                         | All monochrome SVGs; each scene injects color through CSS variables                             |
| Heading underlines repeat automatically             | A horizontally tiled crayon band follows the heading's text width                               |

## The Three Brushes

| Brush      | Meaning   | Where it is used                                                                                                                                                                                                                                                                |
| ---------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pen**    | Structure | Code block, table and diagram-node frames, plus every icon                                                                                                                                                                                                                      |
| **Pencil** | Guides    | Dividers, overshoot frames (toolbar / details / buttons), table row lines, line-number dashes, checkboxes, skeletons; blue pencil = links / focus / framing marks, red pencil = strikethrough / error states                                                                    |
| **Crayon** | Mood      | Outlines, side bars, short strokes, small blobs and faint washes: callout outlines, blockquote bar and wash, current TOC item, highlighted-line marker, h1–h5 progressive underlines and right-side three-line spark accents, `mark`, active buttons, list bullets, check marks |

::: warning Hard rules

1. **Text never gets texture or filters.**
2. **Crayon texture is never laid solidly under running text.** Only three cases are allowed beneath text: short word-level crayon strokes (`mark`, h1, button labels); a low-opacity crayon wash that fades out (blockquotes, ≤ 42%); and flat, untextured tints (table headers, highlighted lines, diagram nodes, mixed at ≤ 26%).
   :::

States are told apart by color, not shadow or heavier lines: default = pencil frame, hover = light crayon, active = full crayon, focus = dashed blue-pencil framing line, disabled = faint pencil, loading = pencil hatching.

## Brush Assets

Every asset is a **monochrome SVG (`#000` + alpha)** with graphite grain and wax texture baked into the alpha channel. Shapes are registered in `packages/ui-handdrawn/src/styles/brushes.css` (`--scribdown-brush-*`) without any color. The usage pattern is always the same:

```css
.scene::before {
  /* the scene injects the color */
  background-color: var(--scribdown-color-xxx);
  /* the brush provides the shape */
  mask: var(--scribdown-brush-crayon-stroke) center / 100% 100% no-repeat;
}
```

| Brush  | Asset                                                          | Spec                                 | Used for                                                                                                               |
| ------ | -------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Pen    | `pen-line-horizontal/vertical` + `pen-corner-tl/tr/br/bl`      | 200×6 tile + 20px corners            | Nine-slice frames: code blocks, tables, diagrams, toolbars, menu popovers                                              |
| Pen    | `pen-dash-horizontal/vertical`                                 | 64×8 tile                            | Pen double-trace dashed line (retained asset)                                                                          |
| Pen    | `pen-callout-*`, `pen-list-bullet-1..6`, `pen-toc-toggle`      | Icons                                | Callout icons, 6-level unordered list bullets (circle, diamond, square), disclosure chevron                            |
| Pen    | `pen-icon-*.svg` (24 icons)                                    | 40×40                                | Hand-drawn copy, toolbar (including minimize / restore / theme), TOC, viewer control, and docs homepage icons          |
| Pencil | `pencil-line-horizontal/vertical`                              | 200×8 wavy variable-pressure tile    | Overshoot frames (details), table cell lines, scrollbar tracks, TOC guide                                              |
| Pencil | `pencil-corner-tl/tr/br/bl`                                    | 20×20 independent corners            | Pencil nine-slice rounded frames for TOC/frontmatter cards, Mermaid/image viewer, copy & homepage buttons              |
| Pencil | `pencil-strike-horizontal`                                     | 200×12 tile, bold double stroke      | Strikethrough `del` / `s`                                                                                              |
| Pencil | `pencil-dash-horizontal/vertical`                              | 200×8 wavy tapered-dash tile         | Line-number divider, Mermaid chrome divider, invalid-math / failed-image & video right-angle dashed frame              |
| Pencil | `pencil-divider`                                               | 720×20, stretchable                  | `hr` divider                                                                                                           |
| Pencil | `pencil-ring`                                                  | 56×32, stretchable                   | Code language tag, Mermaid top-left label                                                                              |
| Pencil | `pencil-hatch`                                                 | 18px tile                            | Code block header, table header, Mermaid header, skeletons                                                             |
| Pencil | `pencil-trim-corner`                                           | 24px, mirrored by CSS                | Sheet four-corner blue-pencil framing marks                                                                            |
| Pencil | `pencil-checkbox`                                              | 40×40, graphite tooth                | Task list four-stroke overshooting pencil checkbox                                                                     |
| Pencil | `pencil-fallback-image / video / diagram` (frame + crack each) | 70×56 two-layer                      | Dedicated image (photo + crack), video (filmstrip + slash), and diagram (flowchart + broken-link cross) icons          |
| Crayon | `crayon-line-horizontal/vertical`                              | 200×12 tile, band on the center axis | Callout outlines, table row hover rough top/bottom edges                                                               |
| Crayon | `crayon-scrollbar-{horizontal                                  | vertical}-{light                     | dark}`                                                                                                                 | 200×12 / 12×200 theme accent | Transparent-backdrop scrollbar thumbs using day/night accent (`#4a6e55` / `#8fc2a3`) with true wavy rough edges (layered pass deepening on hover/active) |
| Crayon | `crayon-band-horizontal`                                       | 200×24 seamless tile                 | h1–h5 progressive underlines, `mark` highlight, range slider track                                                     |
| Crayon | `crayon-stroke`                                                | 240×28, stretchable                  | Active buttons, link hover                                                                                             |
| Crayon | `crayon-fill`                                                  | 160px tile in both directions        | Blockquote wash, faint callout wash, table row hover crayon fill                                                       |
| Crayon | `crayon-bar-vertical`                                          | 14×120, stretchable                  | Blockquote bar, current TOC item                                                                                       |
| Crayon | `crayon-dot`                                                   | 24×22                                | Range slider thumb, status dots, active icon-button backdrop                                                           |
| Crayon | `crayon-heading-sparks`                                        | 24×24                                | Compact static hand-drawn three-line radiating highlight strokes on the right of h1–h5 headings (with random rotation) |
| Crayon | `crayon-check`                                                 | 32×32                                | Completed tasks, copy success icon                                                                                     |
| Paper  | `paper-grain`                                                  | 240px tile                           | Paper fibers                                                                                                           |

**Composition techniques** (no extra assets needed):

- **Overshoot frame** (pencil, crayon): the pseudo-element extends past the box by the overshoot amount; horizontal lines tile the full width and vertical lines the full height, so the corners cross naturally. Overlapping crayon gets denser at the corners.
- **Nine-slice frame** (pen / pencil): tile the four edges → cut the corners with radial gradients → layer the hand-drawn corners back on, exactly as in `frame.css`.
- **Auto-repeating underline**: the heading uses `fit-content`; `crayon-band-horizontal` tiles with `repeat-x` at `200px 100%` and is intersected with a linear gradient that is transparent at both ends for tapered tips. Each h2 offsets the tile phase.
- **Blockquote wash**: `crayon-fill` tiles in both directions and is intersected with a left-to-right gradient, so it is strongest next to the bar and fades to the right.

**Size**: the 27 new assets total about 110KB raw, about 36KB gzipped.

### Maintaining the Assets

| Task                                      | Command                                              |
| ----------------------------------------- | ---------------------------------------------------- |
| Regenerate pencil / crayon / paper assets | `pnpm --filter @scribdown/ui-handdrawn gen:brushes`  |
| Regenerate 23 hand-drawn pen UI icons     | `pnpm --filter @scribdown/ui-handdrawn gen:ui-icons` |
| Sync the prototype page                   | `pnpm run build:prototype`                           |

The generator lives at `packages/ui-handdrawn/scripts/generate-brush-assets.mjs`. Fixed random seeds keep the output reproducible; tiled assets use wobble curves built from integer-period sine waves, and the texture filters enable `stitchTiles`, so tiles join seamlessly. Pen lines and icons are generated offline via `generate-pen-*.mjs` and `generate-handdrawn-ui-icons.mjs`.

## Palette

Token names keep the existing `--scribdown-palette-{light|dark}-*` scheme, plus new `crayon-sky / grass / sun / blush / lilac / clay` entries with semantic `--scribdown-color-crayon-*` mappings, and a pen line color `--scribdown-color-pen` (ink mixed 78% with paper).

Reading-friendly principles: paper lightness L\* stays between 90 and 94 instead of near-white; body contrast sits at 9–12 : 1, enough without glare; paper and desk are close in lightness; crayons use muted art-pigment colors.

### Day · Summer Afternoon (Soft Rice Paper)

| Role                                                        | Value                             | Role                           | Value                             |
| ----------------------------------------------------------- | --------------------------------- | ------------------------------ | --------------------------------- |
| Desk bg / paper surface                                     | `#e4ddcc` / `#f1ecdf`             | Ink / graphite                 | `#3a352e` / `#6b6458`             |
| Pencil line border                                          | `#9a907e`                         | Blue pencil link / moss accent | `#3f6788` / `#4a6e55`             |
| Dusk violet visited·code / ochre warning / vermilion danger | `#6a5d8e` / `#8c5d38` / `#a54b3f` | Crayon sky / grass / wheat     | `#a9b9c2` / `#b0b99a` / `#d8c592` |
| Crayon blush / lilac / clay                                 | `#d4b1a2` / `#bab3c6` / `#ccb092` | Body contrast                  | ≈ 10 : 1                          |

### Night · Moonlit Forest

Deep blue-green paper with moonlight-colored ink. Crayons are deepened yet stay legible as outlines and side bars; beneath text they drop to 50% opacity.

![Moonlit forest theme](/ui-design/manuscript/dark.jpg)

| Role                            | Value                             | Role                       | Value                             |
| ------------------------------- | --------------------------------- | -------------------------- | --------------------------------- |
| Desk bg / paper surface         | `#0f1517` / `#172024`             | Ink / graphite             | `#d7ded6` / `#93a49f`             |
| Pencil line border              | `#5d7072`                         | Blue pencil / moss         | `#8db7d4` / `#8fc2a3`             |
| Dusk violet / ochre / vermilion | `#ada9d8` / `#d6b07c` / `#dc9a90` | Crayon sky / grass / wheat | `#435f6f` / `#486250` / `#807145` |
| Crayon blush / lilac / clay     | `#765452` / `#575474` / `#6f5a46` | Body contrast              | ≈ 12 : 1                          |

## Component Mapping

![Reading page](/ui-design/manuscript/reading.jpg)

| Component          | Treatment                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sheet              | Paper grain + animation-paper peg holes + blue-pencil corner framing marks                                                                                                                                                                                                                                                                                                                                    |
| Headings           | h1–h5 all sit above progressively thinner repeating crayon underlines (wheat → grass → sky → lilac → clay) with three compact static hand-drawn radiating short lines (`crayon-heading-sparks`) on the right scaling with font size and rotated/offset by `--scribdown-rand`                                                                                                                                  |
| Inline             | Clean standard inline `code` pill; standard `text-decoration: underline` on `u` (pencil tone + `skip-ink`); `mark` = wheat crayon band; strikethrough = vermilion `line-through` + pencil texture; inline invalid math = vermilion dashed pencil band; links = blue pencil                                                                                                                                    |
| Lists / tasks      | 6-level cycle: filled/hollow circle, diamond, upright square with shape-tuned rotation derived from `--scribdown-rand`; graphite pencil box (`±7.5°`) + moss crayon check (independent `±5°` tilt)                                                                                                                                                                                                            |
| TOC / frontmatter  | Pencil nine-slice rounded frames (`pencil-line-*` + `pencil-corner-*`); pen vertical edge (`pen-line-vertical`) on the TOC drawer panel                                                                                                                                                                                                                                                                       |
| Blockquote         | Dusk-violet crayon side bar + a crayon wash fading left to right; text in graphite                                                                                                                                                                                                                                                                                                                            |
| Callout            | Crayon outline (five semantic colors) + faint crayon wash + pen icon + semantic title color                                                                                                                                                                                                                                                                                                                   |
| Code block         | Dusk-violet pen nine-slice frame; dusk-violet `pencil-hatch` top bar; `pencil-ring` + paper oval rotate via `--scribdown-rand` while text stays level; pencil dashes beside line numbers; unified pencil-rounded copy button (crayon hover); bidirectional CSS scroll shadows                                                                                                                                 |
| Table              | Moss-green rounded pen nine-slice frame; pencil cell lines; moss `pencil-hatch` header; pure-CSS multi-layer `mask-composite` row hover (`crayon-line-horizontal` rough edges + `crayon-fill` wax body + tapered row ends, no rectangular background); unified pencil-rounded copy button; bidirectional horizontal CSS scroll shadows (plus sticky-column shadow on wide tables)                             |
| Image              | Photo-paper mat + wide outer-corner translucent serrated tape (`48–68px × 22px`), subtly tilted (`±0.45°`) with 6 complementary crayon tape palettes, tilt (`±12°`), and corner offset driven by `--scribdown-rand`                                                                                                                                                                                           |
| Diagram            | Ochre frame & `pencil-hatch` header + `pencil-ring` label (backdrop rotates via `--scribdown-rand`) + pencil-rounded action/zoom/copy buttons (crayon hover); scale-adaptive hand-drawn pencil borders & pencil connector edges across flowcharts and sequence diagrams                                                                                                                                       |
| Fullscreen viewers | Image and Mermaid fullscreen viewers share a slim 40px single-row header and narrow 8px viewport padding with 1.0 fit-to-viewport scaling (uncapped lossless vector upscale for Mermaid, max 2x upscale for small raster images)                                                                                                                                                                              |
| Error state        | Display invalid math, failed images, failed videos, and Mermaid error/source boxes share right-angle dashed pencil overshoot frames (with faint crayon washes on Mermaid error/source); dedicated 64×52 two-layer pencil failure icons tilt via `--scribdown-rand` (`±7.5°`)                                                                                                                                  |
| Divider / details  | Pencil wavy line; right-angle solid pencil overshoot frame                                                                                                                                                                                                                                                                                                                                                    |
| Scrollbar / slider | Backdrop-free repeating pencil track + transparent-backdrop day/night accent `crayon-scrollbar-*-{light                                                                                                                                                                                                                                                                                                       | dark}`rough-edged thumbs (layered on hover/active); code blocks, tables, and TOC drawer share W3C CSS Scroll-Driven Animations +`@property` bidirectional scroll shadows |
| Toolbar / Popup    | Rounded pen nine-slice frame with inset backdrop + pencil vertical divider + minimize/restore compact mode + System/Light/Dark theme switcher (re-rendering Mermaid diagrams live) + all hand-drawn `pen-icon-*` icons + crayon hover/active fills + standard-value thumb tint on density slider; browser extension Popup aligned to Manuscript paper, corner trims, hand-drawn switches, and live theme sync |

## Rollout Order

| Step                | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Status      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1 · Tokens          | New day / night values in `tokens.css` + `crayon-*` + `--scribdown-color-pen` + hand-written font stack                                                                                                                                                                                                                                                                                                                                                               | Done        |
| 2 · Body components | Heading bands, inline marks (crayon highlight / bold pencil strikethrough / pen underline), 6-level lists and tasks, blockquotes, callouts (outline + faint wash), dividers, right-angle pencil details and invalid-math error frames                                                                                                                                                                                                                                 | Done        |
| 3 · Rich media      | Unified `--scribdown-rand` factor, zero-JS pure-CSS inline wrap safety, right-angle pencil inline code, dusk-violet code blocks, moss-green rounded-pen tables (with crayon row hover), ochre Mermaid `pencil-ring` & pencil rounded nodes, dedicated pencil image/video failure icons, pencil rounded TOC & frontmatter, unified copy button, gently tilted taped images, backdrop-free pencil-track + reused `crayon-line-*` scrollbars (done); Shiki theme (to do) | In progress |
| 4 · Shell           | `paper-grain.svg` sheet texture, animation-paper peg holes, four-corner blue-pencil framing marks, toolbar/language popover pen frames, TOC & fullscreen viewer hand-drawn controls                                                                                                                                                                                                                                                                                   | Done        |
| 5 · Cleanup         | Removed 25 legacy SVGs & obsolete script, unified all assets to `pen-* / pencil-* / crayon-* / paper-*` registered in `brushes.css`, removed unused prototype paper variants (done); `design/source`, Pencil guide cleanup, and E2E screenshots (to do)                                                                                                                                                                                                               | In progress |
