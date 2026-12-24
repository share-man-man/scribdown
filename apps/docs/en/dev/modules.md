# Modules

## packages/markdown-renderer

Cross-host Markdown rendering and interaction core, organized into four lifecycle layers with both a full entry and a pure-Node `./pipeline` subpath export:

| Path            | Responsibility                                                                                                                                                                                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/index.ts`  | Full public entry exporting `renderMarkdown`, `hydrateMarkdown`, `patchMarkdownHtml`, `mountMarkdownToolbar`, `withPreparedMarkdownForPrint`, `findAnchorTargetElement`, theme, and density helpers                                                                                                         |
| `src/pipeline/` | Pure AST-to-HTML pipeline (`@scribdown/markdown-renderer/pipeline`, zero DOM dependencies): `index.ts`, `sanitize.ts`, `highlight/` (Shiki syntax highlighting), `plugins/` (callouts, math, TOC, frontmatter, media figures, source-line markers, etc.)                                                    |
| `src/hydrate/`  | Browser DOM hydration: `code-block.ts`, `frame.ts`, `math.ts`, `tables.ts`, `toc.ts`, `print.ts`, `print-tables.ts`, `media/` (image/video fallbacks and image lightbox), `mermaid/` (lazy diagram rendering, hand-drawn node styling, and fullscreen viewer)                                               |
| `src/shell/`    | Floating page toolbar and TOC drawer: `mount.ts`, `toc-drawer.ts`, `toc-resizer.ts`, `scrollspy.ts`, `more-menu.ts`, `popover-select.ts`, `preferences.ts`                                                                                                                                                  |
| `src/shared/`   | Shared runtime primitives: `patch-dom.ts` (`morphdom` incremental patching), `dialog-host.ts` (modal host), `pan-zoom-controller.ts` (shared pan/zoom for image & Mermaid viewers), `copy-control.ts`, `viewer-controls.ts`, `ui-icon.ts`, `anchor.ts`, `content-density.ts`, `theme.ts`, `safe-storage.ts` |

**Primary Exports**

```ts
// Pure rendering pipeline (Node and browser compatible)
import { renderMarkdown } from "@scribdown/markdown-renderer/pipeline";

// Full client rendering, incremental patching, and interactive UI
import {
  renderMarkdown,
  hydrateMarkdown,
  patchMarkdownHtml,
  mountMarkdownToolbar,
  withPreparedMarkdownForPrint,
  resolveMarkdownPreviewThemeClass,
  findAnchorTargetElement
} from "@scribdown/markdown-renderer";
```

## packages/ui-handdrawn

Four-layer hand-drawn CSS visual library using explicit opt-in primitives with no React runtime coupling:

| Path                        | Responsibility                                                                                                                                                                                                                                                                                                  |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles.css`            | Full stylesheet entry (`base` -> `primitives` -> `content` -> `overlays`)                                                                                                                                                                                                                                       |
| `src/styles/primitives.css` | Lightweight primitives entry (`base/tokens.css`, `base/brushes.css`, and `primitives/*`) for non-article surfaces such as the extension popup                                                                                                                                                                   |
| `src/styles/base/`          | Design tokens, light/dark palettes, brush variables, host resets, and manuscript sheet shell                                                                                                                                                                                                                    |
| `src/styles/primitives/`    | Reusable hand-drawn primitives: 9-slice frames (`frame.css`), cross-corner frames (`frame-cross.css`), hatched chrome bars (`chrome-bar.css`), crayon hover/band effects (`crayon-effects.css`), sheet trim corners (`sheet-trim.css`), scrollbars, copy controls, viewer controls, and monochrome SVG UI icons |
| `src/styles/content/`       | Article typography and Markdown block styles (code, tables, blockquotes, callouts, TOC, math, Mermaid, images/videos, frontmatter, disclosures)                                                                                                                                                                 |
| `src/styles/overlays/`      | Floating toolbar & TOC drawer (`toolbar.css`), fullscreen lightbox viewer (`image-viewer.css`), and print pagination (`print.css`)                                                                                                                                                                              |
| `src/assets/`               | Hand-drawn stroke, border, icon, and fallback SVG assets                                                                                                                                                                                                                                                        |

## packages/shared

Cross-host foundation acting as the single source of truth for DOM contracts, constants, enums, and translations:

| Path                                      | Responsibility                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/class-names.ts` & `src/class-names/` | Domain-split DOM class names, `data-*` attributes, and CSS custom property contracts (`primitives.ts`, `content.ts`, `shell.ts`, `attributes.ts`) |
| `src/constants.ts` & `src/enums.ts`       | Project identifiers, command IDs, platform/language enums, and shared constants                                                                   |
| `src/theme.ts` & `src/density.ts`         | Theme preference enum/validators, density presets, and pure step normalization (`normalizeContentDensity`)                                        |
| `src/callouts.ts` & `src/math.ts`         | Callout type definitions and KaTeX/MathML sanitization allowlists                                                                                 |
| `src/i18n/`                               | Message type contracts, Chinese/English catalogs, locale resolution, and runtime `t()` translator                                                 |

## apps/browser-extension

Manifest V3 browser extension host powered by WXT:

| Path                            | Responsibility                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `wxt.config.ts`                 | WXT build settings, permissions, and extension manifest                                                                  |
| `src/entrypoints/`              | WXT entrypoints: `background.ts`, `file.content.ts`, `web.content.ts`, `popup.html`, `viewer.html`                       |
| `src/background/`               | Service worker background handlers                                                                                       |
| `src/content/`                  | Local/remote `.md` detection, in-place rendering, viewer redirection, and source polling for live updates                |
| `src/viewer/`                   | Standalone viewer page runtime (`page.ts`) and source URL resolution (`source-url.ts`)                                   |
| `src/rendering/`                | Browser rendering adapter wiring `renderMarkdown`, `patchMarkdownHtml`, and `mountMarkdownToolbar`                       |
| `src/popup/`                    | React popup settings UI (`main.tsx`, `Popup.tsx`, `popup.css` consuming `@scribdown/ui-handdrawn/styles/primitives.css`) |
| `src/config/` & `src/messages/` | Extension storage keys, theme/locale synchronization, and runtime message types                                          |

## apps/vscode-extension

VS Code Markdown preview host cleanly separated into the Node extension host, shared message protocol, and Webview browser runtime:

| Path                        | Responsibility                                                                                                                                                                                                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/extension.ts`          | Activation/deactivation entry registering `scribdown.openPreview` and settings watchers                                                                                                                                                                                                                                     |
| `src/preview-controller.ts` | Preview controller rendering via `@scribdown/markdown-renderer/pipeline`, managing scroll/cursor sync, link/anchor routing, and print snapshots                                                                                                                                                                             |
| `src/preview-shell-html.ts` | Static Webview shell HTML, CSP nonce generation, and minimal bootstrap script                                                                                                                                                                                                                                               |
| `src/document-utils.ts`     | Markdown document detection, locale settings helpers, resource roots, and editor line helpers                                                                                                                                                                                                                               |
| `src/preview-assets.ts`     | Webview asset URI and local preview link resolution                                                                                                                                                                                                                                                                         |
| `src/print-preview.ts`      | Temporary loopback HTTP server serving standalone print pages and scoped local media                                                                                                                                                                                                                                        |
| `src/protocol/messages.ts`  | Single-source-of-truth Extension <-> Webview discriminated union messages, DOM element IDs, and runtime parsers                                                                                                                                                                                                             |
| `src/webview/`              | Webview browser runtime: `runtime.ts` (coordinator), `scroller.ts` (smooth scroll abstraction), `source-line-anchors.ts` (anchor index & interpolation), `cursor-highlight.ts` (highlight & offscreen glow overlays), `link-interceptor.ts` (capture-phase link routing), `print-page.ts` (standalone print page bootstrap) |
| `tsup.config.ts`            | Single-file CJS bundle for Node host + esbuild bundles for Webview CSS and IIFE runtime                                                                                                                                                                                                                                     |

## apps/docs

Bilingual Rspress documentation site that also serves as the live UI verification harness:

- `ui-design/render-preview` (Chinese) and `en/ui-design/render-preview` (English) mount the real `@scribdown/markdown-renderer` and `@scribdown/ui-handdrawn` pipeline against `public/fixtures/markdown-fixture*.md`.

## scripts & tests/e2e

- `scripts/`: Icon builder (`build-icons.sh`), Chrome/VS Code i18n manifest sync (`sync-i18n-manifests.mjs`), README demo recorder (`record-readme-demo.mjs`), and VS Code packaging helper (`vsce.mjs`).
- `tests/e2e/`: Playwright end-to-end tests covering rendering, toolbar interactions, and print/PDF preparation.
