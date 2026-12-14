# Quick Start

## Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | `24.18.0` |
| pnpm | `11.4.0` |
| mise | Latest stable (reads the repository `mise.toml`) |

## Install Dependencies

```bash
mise install
pnpm install
```

## Local Development

```bash
# Start all dev servers in parallel (recommended)
pnpm run dev

# Or start step by step
pnpm run dev:packages   # Watch-build packages/*
pnpm run dev:apps       # Start apps/* dev servers
```

::: tip First-Time Setup
Before the first `dev:apps` run, execute `pnpm run build` once so shared workspace packages emit their build outputs cleanly.
:::

## Build & Verification

```bash
pnpm run build        # Full workspace build
pnpm run lint         # ESLint checks
pnpm run typecheck    # TypeScript type checks
pnpm run test         # Unit tests
pnpm run e2e          # Playwright end-to-end tests
```

## Common Commands

| Task | Command |
| --- | --- |
| Check formatting | `pnpm run format` |
| Auto-format codebase | `pnpm exec prettier --write .` |
| Create a changeset | `pnpm run changeset` |
| Bump package versions | `pnpm run version-packages` |
| Publish packages | `pnpm run release` |
| Clean build artifacts | `pnpm run clean` |

## Debugging Platform Extensions

**Browser Extension**

After running `pnpm run dev`, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** on `apps/browser-extension/.output/chrome-mv3-dev`. WXT rebuilds and reloads automatically when source files change, or press `Alt+R` to trigger a manual reload.

**VS Code Extension**

Open the repository root in VS Code, press `F5` to launch the Extension Development Host, and run `Scribdown: Open Scribdown Preview` in the new window.

## Troubleshooting

**Module not found after running `pnpm run dev`?**

Run `pnpm run build` first to build workspace packages, then start `dev` again.

**Playwright E2E tests report missing browser binaries?**

Install the Playwright browsers once before running E2E tests:

```bash
pnpm exec playwright install
```

**`pnpm run typecheck` cannot find type declarations?**

Ensure `pnpm run build` has completed and `packages/*/dist` exists, then retry.
