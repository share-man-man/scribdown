# Architecture

## Monorepo Structure

```text
.
├── apps
│   ├── browser-extension   # Browser extension host
│   ├── vscode-extension    # VS Code extension host
│   └── docs                # Documentation site (this site)
├── packages
│   ├── markdown-renderer   # Shared Markdown rendering core
│   ├── ui-handdrawn        # Hand-drawn visual styles and tokens
│   └── shared              # Cross-host constants and enums
└── tools                   # Scripts and automation helpers
```

## Package Dependencies

```mermaid
flowchart LR
  BE["apps/browser-extension"] --> MR["packages/markdown-renderer"]
  BE --> UI["packages/ui-handdrawn"]
  BE --> SH["packages/shared"]
  VS["apps/vscode-extension"] --> MR
  VS --> SH
  UI --> SH
```

## Rendering Pipeline

```mermaid
flowchart TD
  MD["Markdown Text"] --> PARSE["remark-parse"]
  PARSE --> AST["remark-rehype"]
  AST --> SAN["rehype-sanitize (optional)"]
  SAN --> HTML["rehype-stringify"]
  HTML --> DOM["DOMPurify (optional)"]
  DOM --> OUT["Safe HTML Output"]
```

## Layer Responsibilities

| Layer | Path | Responsibility |
| --- | --- | --- |
| Application | `apps/*` | Host platform integration, UI wiring, and shell behaviors |
| Domain Core | `packages/markdown-renderer` | Markdown conversion, sanitization, syntax highlighting, hydration |
| Visual System | `packages/ui-handdrawn` | Hand-drawn tokens, CSS rules, and SVG assets |
| Shared Base | `packages/shared` | Constants, enums, i18n contracts, and cross-host identifiers |

## Key Constraints

- Application layers depend on `packages/*` instead of duplicating rendering or visual logic.
- Constants and enums must be reused from `@scribdown/shared` rather than hardcoded.
- Platform differences live strictly inside `apps/*`; the renderer stays cross-host consistent.
- Safe HTML rendering is toggleable via `sanitizeHtml` and custom `sanitize` callbacks.

## Tooling

| Tool | Role |
| --- | --- |
| pnpm workspace | Workspace dependency management |
| Turborepo | Task orchestration and build caching |
| Changesets | Versioning and release workflow |
| Vite | Unified bundling for apps and packages |
| Vitest | Unit testing |
| Playwright | End-to-end testing |
| ESLint + Prettier | Code linting and formatting |
