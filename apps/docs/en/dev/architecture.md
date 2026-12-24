# Architecture

## Monorepo Structure

```text
.
├── apps/
│   ├── browser-extension/        # Browser extension host (WXT + React Popup + native DOM preview)
│   ├── vscode-extension/         # VS Code extension host (Node extension host + Webview runtime)
│   └── docs/                     # Rspress documentation site (bilingual + live render preview)
├── packages/
│   ├── markdown-renderer/        # Markdown pipeline, DOM hydration, and floating page toolbar
│   ├── ui-handdrawn/             # 4-layer hand-drawn CSS system, tokens, and SVG stroke assets
│   └── shared/                   # Cross-host DOM contracts, constants, enums, and i18n catalog
├── scripts/                      # Icon generation, i18n manifest sync, demo recording, packaging
├── tests/e2e/                    # Playwright end-to-end regression suite
└── design/                       # Hand-drawn design assets and source files
```

## Package Dependencies

```mermaid
flowchart LR
  BE["apps/browser-extension"] --> MR["packages/markdown-renderer"]
  BE --> UI["packages/ui-handdrawn"]
  BE --> SH["packages/shared"]
  VS_HOST["apps/vscode-extension (Node Host)"] --> MR_PIPE["packages/markdown-renderer/pipeline"]
  VS_HOST --> SH
  VS_WEB["apps/vscode-extension (Webview)"] --> MR
  VS_WEB --> UI
  VS_WEB --> SH
  DOCS["apps/docs"] --> MR
  DOCS --> UI
  DOCS --> SH
  MR --> SH
  MR_PIPE --> SH
  UI --> SH
```

- **Node host decoupled from browser runtime**: `@scribdown/markdown-renderer/pipeline` exposes pure text-to-safe-HTML rendering with zero DOM hydration, toolbar, Mermaid, or `morphdom` dependencies for the VS Code extension host process.
- **Opt-in CSS entry points**: `@scribdown/ui-handdrawn/styles.css` ships full article, toolbar, and overlay styles, while `@scribdown/ui-handdrawn/styles/primitives.css` ships only tokens and reusable hand-drawn primitives for lightweight surfaces such as the extension popup.

## Rendering & Hydration Pipeline

```mermaid
flowchart TD
  MD["Markdown Text"] --> REMARK["remark plugins (GFM / Math / Callout / TOC / SourceLine)"]
  REMARK --> REHYPE["remark-rehype + rehype-raw + rehype-sanitize"]
  REHYPE --> PURIFY["DOMPurify second-pass sanitization"]
  PURIFY --> TYPESET["KaTeX math typesetting + Shiki syntax highlighting"]
  TYPESET --> HTML["Safe HTML output"]
  HTML --> PATCH["patchMarkdownHtml (morphdom incremental merge)"]
  PATCH --> HYDRATE["hydrateMarkdown (code / tables / media / Mermaid / math / print)"]
  HYDRATE --> SHELL["mountMarkdownToolbar (floating toolbar + TOC drawer)"]
```

## Layer Responsibilities

| Layer                  | Path                         | Responsibility                                                                                                                             |
| ---------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Application Hosts      | `apps/*`                     | Platform integration, extension settings/storage, IPC messaging, and host-specific adapters                                                |
| Renderer & Interaction | `packages/markdown-renderer` | `pipeline/` pure HTML transform, `hydrate/` DOM interaction enhancement, `shell/` floating toolbar, `shared/` runtime utilities            |
| Visual System          | `packages/ui-handdrawn`      | `base/` tokens & shell, `primitives/` reusable hand-drawn primitives, `content/` Markdown block styles, `overlays/` overlays & print rules |
| Shared Contracts       | `packages/shared`            | Cross-host DOM class/data contracts, constants, enums, theme/density validators, and i18n message catalog                                  |

## Key Constraints

- **Reuse `packages/*` from hosts**: Never duplicate rendering, incremental DOM patching, pan/zoom viewers, or visual primitives inside `apps/*`.
- **Single source of truth in `@scribdown/shared`**: All shared CSS classes, `data-*` attributes, CSS custom properties, constants, and enums live in `@scribdown/shared`.
- **Keep host differences inside `apps/*`**: Smooth scrolling workarounds, file-link routing, storage backends, and standalone print hosting are injected by hosts while the renderer stays cross-host consistent.
- **Always-on dual sanitization**: `renderMarkdown` always runs both `rehype-sanitize` structural whitelisting and `DOMPurify` string sanitization before KaTeX and Shiki enrichment.
- **Just-in-Time internal packages**: `packages/*` export `src/` TypeScript/CSS directly for instant hot reload in dev servers, while `tsup` produces publishable bundles when building.

## Tooling

| Tool              | Role                                                       |
| ----------------- | ---------------------------------------------------------- |
| mise              | Pins Node.js and pnpm toolchain baseline                   |
| pnpm workspace    | Workspace dependency management                            |
| Turborepo         | Task orchestration and build caching                       |
| WXT + Vite        | Browser extension multi-entry bundling and dev hot reload  |
| tsup + esbuild    | Library publishing bundles and VS Code host/webview builds |
| Rspress           | Bilingual docs site and live render preview                |
| Changesets        | Versioning and release changelogs                          |
| Vitest            | Unit testing                                               |
| Playwright        | Browser and print-preview E2E testing                      |
| ESLint + Prettier | Code linting and formatting                                |
