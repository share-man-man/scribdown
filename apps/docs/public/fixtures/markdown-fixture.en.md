---
name: markdown-fixture
description: Full Markdown syntax preview for Scribdown covering CommonMark, GFM, and common extensions.
metadata:
  type: user | feedback | project | reference
  tags: [markdown, fixture, hand-drawn]
---

# Scribdown Markdown Full Syntax Preview

> Scribdown is a **hand-drawn** Markdown renderer built to deliver a unified, paper-like reading experience across browsers and editors.
>
> This document covers CommonMark, GFM, and common extensions for visual design, rendering regression checks, and sanitization verification.

[TOC]

## Table of Contents Overview

This is a standard sample paragraph for visual design. It demonstrates body typography, link styling, inline code, and vertical rhythm. [View Docs](https://example.com "Example Link Title") and `inline code` appear together alongside ~~strikethrough~~, ==highlight==, <u>underline</u>, H<sub>2</sub>O, and E = mc<sup>2</sup>.\
This second line is produced by an explicit trailing backslash `\` rather than starting a new paragraph.

This is another paragraph verifying that soft line breaks collapse into a single paragraph.
This line breaks in the Markdown source without a hard line break marker.

## Heading Levels

### h3 Section Heading

#### h4 Section Heading

##### h5 Level-Five Heading

###### h6 Level-Six Heading

Setext Level-One Heading
========================

Setext Level-Two Heading
------------------------

## Paragraphs & Text Styles

Body text can combine *italic*, _italic_, **bold**, __bold__, ***bold italic***, ___bold italic___, `inline code`, ~~strikethrough~~, ==mark highlight==, <mark>HTML highlight</mark>, <small>small text</small>, and <abbr title="HyperText Markup Language">HTML</abbr>.

Markdown special characters can be escaped: \*not italic\*, \`not code\`, \[not a link\], \# not a heading, and 1\. not an ordered list.

HTML entities should render cleanly: &copy; &reg; &trade; &amp; &lt; &gt; &quot; &#39;.

## Blockquotes

> First-level blockquote with **bold**, `code`, and a [link](https://example.com).
>
> > Second-level nested blockquote.
>
> - List item inside a blockquote
> - Second list item

## Lists

Unordered lists support `-`, `+`, and `*` markers:

- Supports core CommonMark syntax
- Supports blockquotes, code blocks, images, links, and horizontal rules
  - Second-level nested item (hollow circle)
  - Another second-level item
    - Third-level nested item (filled diamond)
      - Fourth-level nested item (hollow diamond)
        - Fifth-level nested item (filled square)
          - Sixth-level nested item (hollow square)
            - Seventh-level nested item (bullet cycles back to filled circle)

+ Plus marker item
+ Another plus marker item

* Asterisk marker item
* Another asterisk marker item

Ordered list:

1. Browser extension (Chrome / Edge / Firefox)
2. VS Code Webview preview container
3. Other host environments

Ordered list starting from a number other than 1:

3. Step three
4. Step four
5. Step five

Task list:

- [x] Support Markdown rendering
- [x] Support Mermaid diagrams
- [ ] Support additional extension syntax rules
- [ ] Refine fullscreen viewer experience

List items containing multiple blocks:

1. First paragraph of item one.

   Second paragraph of item one, indented to stay within the list item.

   ```txt
   Fenced code block inside a list item
   ```

2. Second item.

Definition list (common extension):

Markdown
: A lightweight markup language for plain-text formatting.

Scribdown
: A unified hand-drawn Markdown rendering suite.

## Links

Inline link: [Scribdown Example](https://example.com/scribdown)

Link with title: [Titled Link](https://example.com/title "Hover link title")

Autolinks: <https://example.com/autolink> and <hello@example.com>

Bare URL (GFM autolink): https://example.com/bare-url

Reference links: [View Docs][docs] and [Design Spec][spec]

Collapsed reference link: [docs][]

Shortcut reference link: [spec]

In-page anchor link: [Jump to Tables](#tables)

## Images

![Relative path](../../browser-extension/public/icons/icon-128.png "Relative path")

Standard image:

![Paper texture placeholder](https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png "Image Title")

Reference image:

![Hand-drawn style preview][preview]

Image with caption text:

![Hand-drawn preview with caption](https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png)

_Figure 1. Hand-drawn preview page featuring warm paper tones and subtle dot-grid texture._

Broken image (`alt` text fallback):

![This image failed to load](https://example.invalid/broken-image-404.png)

## Code Blocks

Inline code: `pnpm run build`, `const value = "inline";`.

Indented code block:

    Indented by four spaces to form a code block.
    Second line preserves monospace alignment.

Plain fenced code block:

```
Fenced code block without a language identifier.
```

TypeScript code block:

```ts
/**
 * Normalize heading text by trimming and collapsing whitespace.
 *
 * @param title Raw heading text from input.
 * @returns Normalized single-spaced heading string.
 */
export function normalizeTitle(title: string): string {
  // value holds the trimmed intermediate heading text.
  const value: string = title.trim();

  // Key step: collapse repeated spaces for stable display.
  return value.replace(/\s+/g, " ");
}
```

Line highlight example:

```ts {1,8-9}
/**
 * Render Markdown text.
 *
 * @param source Raw Markdown source string.
 * @returns Preview-ready HTML string.
 */
export function renderMarkdown(source: string): string {
  // renderedHtml stores the rendered output for this snippet.
  const renderedHtml: string = source.trim();

  return renderedHtml;
}
```

Diff code block:

```diff
- Previous copy
+ Updated copy
```

### Extra-Wide Code Blocks

The SQL query below sits on a single line, and the JSON cover asset contains an unbroken Base64 payload. Scroll horizontally in preview to see the trailing SQL comment and final JSON field; both lines wrap cleanly when exporting to PDF.

```sql
SELECT article.slug, article.title, revision.revision_number, revision.created_at, render.theme, render.paper_size, render.page_count, render.code_block_count, render.table_count, render.diagram_count, render.elapsed_ms FROM articles AS article JOIN revisions AS revision ON revision.article_id = article.id JOIN render_reports AS render ON render.revision_id = revision.id WHERE revision.published_at IS NOT NULL AND render.status = 'complete' ORDER BY revision.created_at DESC, article.slug ASC; -- REPORT_QUERY_END
```

```json
{"name":"notebook-cover","mediaType":"image/svg+xml","encoding":"base64","data":"PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iMTYwIiB2aWV3Qm94PSIwIDAgMTYwIDE2MCI+PHRpdGxlPk5vdGVib29rIGNvdmVyPC90aXRsZT48cmVjdCB4PSIyNCIgeT0iMTIiIHdpZHRoPSIxMTIiIGhlaWdodD0iMTM2IiByeD0iOCIgZmlsbD0iI2Y2ZWVkOCIgc3Ryb2tlPSIjNDM1NDRhIiBzdHJva2Utd2lkdGg9IjMiLz48cGF0aCBkPSJNNDQgMTN2MTM0TTU3IDQ5aDYxTTU3IDYzaDQ4TTU3IDc3aDU1IiBmaWxsPSJub25lIiBzdHJva2U9IiM1ODY2NWMiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+","id":"COVER_ASSET_END"}
```

### Extra-Long Code Block

Scroll through the block to inspect the full task scheduler while the fixed gutter stays aligned with each line.

```ts
/**
 * Task scheduler sample demonstrating vertical scrolling on tall code blocks.
 */
import { EventEmitter } from "node:events";

/**
 * Metadata for a single queued task.
 */
interface TaskMetadata {
  /** Unique task identifier. */
  id: string;
  /** Human-readable task name. */
  name: string;
  /** Execution priority; lower numbers run first. */
  priority: number;
  /** Creation timestamp in milliseconds. */
  createdAt: number;
}

/**
 * Result returned by a task handler.
 */
interface TaskResult<TPayload> {
  /** Whether execution succeeded. */
  ok: boolean;
  /** Payload returned on success. */
  payload?: TPayload;
  /** Error details returned on failure. */
  error?: string;
}

/**
 * Minimal priority-ordered task scheduler with retry support.
 */
export class TaskScheduler<TPayload> extends EventEmitter {
  /** Queued tasks awaiting execution. */
  private readonly pendingTasks: TaskMetadata[] = [];
  /** Maximum attempts per task. */
  private readonly maxRetryCount: number;
  /** Guard flag preventing concurrent loops. */
  private isRunning = false;

  /**
   * Create a scheduler instance.
   * @param maxRetryCount Maximum retry count per task (defaults to 3).
   */
  constructor(maxRetryCount = 3) {
    super();
    this.maxRetryCount = maxRetryCount;
  }

  /**
   * Enqueue a task while keeping the queue sorted by priority.
   * @param task Task metadata to enqueue.
   */
  public enqueue(task: TaskMetadata): void {
    // Key step: insert by priority to avoid re-sorting on every dequeue.
    const insertIndex = this.pendingTasks.findIndex((item) => item.priority > task.priority);

    if (insertIndex === -1) {
      this.pendingTasks.push(task);
    } else {
      this.pendingTasks.splice(insertIndex, 0, task);
    }

    this.emit("enqueued", task);
  }

  /**
   * Drain the queue sequentially until no tasks remain.
   * @param runTask Executor callback invoked for each task.
   */
  public async run(runTask: (task: TaskMetadata) => Promise<TaskResult<TPayload>>): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      while (this.pendingTasks.length > 0) {
        // Next highest-priority task.
        const currentTask = this.pendingTasks.shift();

        if (!currentTask) {
          break;
        }

        // Remaining attempts for the active task.
        let remainingRetries = this.maxRetryCount;
        // Latest execution outcome.
        let lastResult: TaskResult<TPayload> | undefined;

        while (remainingRetries > 0) {
          lastResult = await runTask(currentTask);

          if (lastResult.ok) {
            this.emit("succeeded", currentTask, lastResult.payload);
            break;
          }

          remainingRetries -= 1;
        }

        if (!lastResult?.ok) {
          this.emit("failed", currentTask, lastResult?.error ?? "unknown error");
        }
      }
    } finally {
      this.isRunning = false;
      this.emit("drained");
    }
  }
}
```

```json
{
  "name": "scribdown",
  "features": {
    "codeBlock": {
      "copy": true,
      "collapse": true,
      "languages": ["json", "jsonc", "json5"]
    }
  },
  "theme": "handdrawn"
}
```

## Tables

| Node | Status | Notes |
| :--- | :--: | ---: |
| paragraph | ready | stable |
| code | ready | with shiki |
| table | default | horizontal scroll |
| escaped \| pipe | ready | literal pipe in cell |

### Extra-Long Table

The table below logs 64 preview jobs from `RUN-001` through `RUN-064` to verify row ordering and repeated headers across printed pages.

| Run ID | Start Time | Worker | Task | Duration (ms) |
| :--- | :---: | :--- | :--- | ---: |
| RUN-001 | 09:00 | preview-01 | Parse document | 42 |
| RUN-002 | 09:02 | preview-02 | Render tables | 75 |
| RUN-003 | 09:04 | preview-03 | Highlight code | 189 |
| RUN-004 | 09:06 | preview-04 | Build index | 40 |
| RUN-005 | 09:08 | preview-01 | Resolve quotes | 61 |
| RUN-006 | 09:10 | preview-02 | Draw diagrams | 253 |
| RUN-007 | 09:12 | preview-03 | Typeset math | 160 |
| RUN-008 | 09:14 | preview-04 | Build TOC | 60 |
| RUN-009 | 09:16 | preview-02 | Parse document | 60 |
| RUN-010 | 09:18 | preview-03 | Render tables | 74 |
| RUN-011 | 09:20 | preview-04 | Highlight code | 188 |
| RUN-012 | 09:22 | preview-01 | Build index | 39 |
| RUN-013 | 09:24 | preview-02 | Resolve quotes | 60 |
| RUN-014 | 09:26 | preview-03 | Draw diagrams | 252 |
| RUN-015 | 09:28 | preview-04 | Typeset math | 159 |
| RUN-016 | 09:30 | preview-01 | Build TOC | 59 |
| RUN-017 | 09:32 | preview-03 | Parse document | 59 |
| RUN-018 | 09:34 | preview-04 | Render tables | 73 |
| RUN-019 | 09:36 | preview-01 | Highlight code | 187 |
| RUN-020 | 09:38 | preview-02 | Build index | 38 |
| RUN-021 | 09:40 | preview-03 | Resolve quotes | 59 |
| RUN-022 | 09:42 | preview-04 | Draw diagrams | 251 |
| RUN-023 | 09:44 | preview-01 | Typeset math | 158 |
| RUN-024 | 09:46 | preview-02 | Build TOC | 58 |
| RUN-025 | 09:48 | preview-04 | Parse document | 58 |
| RUN-026 | 09:50 | preview-01 | Render tables | 72 |
| RUN-027 | 09:52 | preview-02 | Highlight code | 186 |
| RUN-028 | 09:54 | preview-03 | Build index | 56 |
| RUN-029 | 09:56 | preview-04 | Resolve quotes | 58 |
| RUN-030 | 09:58 | preview-01 | Draw diagrams | 250 |
| RUN-031 | 10:00 | preview-02 | Typeset math | 157 |
| RUN-032 | 10:02 | preview-03 | Build TOC | 57 |
| RUN-033 | 10:04 | preview-01 | Parse document | 57 |
| RUN-034 | 10:06 | preview-02 | Render tables | 71 |
| RUN-035 | 10:08 | preview-03 | Highlight code | 185 |
| RUN-036 | 10:10 | preview-04 | Build index | 55 |
| RUN-037 | 10:12 | preview-01 | Resolve quotes | 57 |
| RUN-038 | 10:14 | preview-02 | Draw diagrams | 249 |
| RUN-039 | 10:16 | preview-03 | Typeset math | 156 |
| RUN-040 | 10:18 | preview-04 | Build TOC | 56 |
| RUN-041 | 10:20 | preview-02 | Parse document | 56 |
| RUN-042 | 10:22 | preview-03 | Render tables | 70 |
| RUN-043 | 10:24 | preview-04 | Highlight code | 184 |
| RUN-044 | 10:26 | preview-01 | Build index | 54 |
| RUN-045 | 10:28 | preview-02 | Resolve quotes | 56 |
| RUN-046 | 10:30 | preview-03 | Draw diagrams | 248 |
| RUN-047 | 10:32 | preview-04 | Typeset math | 174 |
| RUN-048 | 10:34 | preview-01 | Build TOC | 55 |
| RUN-049 | 10:36 | preview-03 | Parse document | 55 |
| RUN-050 | 10:38 | preview-04 | Render tables | 69 |
| RUN-051 | 10:40 | preview-01 | Highlight code | 183 |
| RUN-052 | 10:42 | preview-02 | Build index | 53 |
| RUN-053 | 10:44 | preview-03 | Resolve quotes | 55 |
| RUN-054 | 10:46 | preview-04 | Draw diagrams | 247 |
| RUN-055 | 10:48 | preview-01 | Typeset math | 173 |
| RUN-056 | 10:50 | preview-02 | Build TOC | 54 |
| RUN-057 | 10:52 | preview-04 | Parse document | 54 |
| RUN-058 | 10:54 | preview-01 | Render tables | 68 |
| RUN-059 | 10:56 | preview-02 | Highlight code | 182 |
| RUN-060 | 10:58 | preview-03 | Build index | 52 |
| RUN-061 | 11:00 | preview-04 | Resolve quotes | 54 |
| RUN-062 | 11:02 | preview-01 | Draw diagrams | 246 |
| RUN-063 | 11:04 | preview-02 | Typeset math | 172 |
| RUN-064 | 11:06 | preview-03 | Build TOC | 53 |

### Extra-Wide Table

This build matrix contains 12 columns. Scroll horizontally to view commit hashes, multiline notes, and archive IDs. The pipe in the second note is literal cell text.

| Build ID | Project | Version | Target | Trigger | Branch | Runner | Duration (s) | Artifact | Commit SHA | Notes | Archive ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- | :--- |
| BUILD-201 | Reader | 2.4.0 | macOS-arm64 | Scheduled | release/2.4 | runner-macos-03 | 182 | `reader-darwin-arm64.zip` | `e17b452c0296d08f69146da6e26b53aa215cfd92` | CJK fonts<br>bundled | ARC-201 |
| BUILD-202 | Editor | 2.4.1 | Windows-x64 | Pull Request | feature/preview | runner-windows-02 | 214 | `editor-windows-x64.zip` | `fd8a930b2803a69b45df05d79506c02049ec812e` | Preview \| stable | ARC-202 |
| BUILD-203 | Docs Site | 2.5.0 | Linux-x64 | Release Tag | release/2.5 | runner-linux-01 | 96 | `docs-static-assets.tar.gz` | `753d9e5c611cb0212b314100fbfecede8a2048be` | Static assets archived | ARC-203 |

### 50-Column Half-Hourly Energy Table

The lab, office, and HVAC systems each have one meter. Columns list 48 half-hour intervals in kWh, with the rightmost column showing the daily total.

| Meter ID | 00:00 | 00:30 | 01:00 | 01:30 | 02:00 | 02:30 | 03:00 | 03:30 | 04:00 | 04:30 | 05:00 | 05:30 | 06:00 | 06:30 | 07:00 | 07:30 | 08:00 | 08:30 | 09:00 | 09:30 | 10:00 | 10:30 | 11:00 | 11:30 | 12:00 | 12:30 | 13:00 | 13:30 | 14:00 | 14:30 | 15:00 | 15:30 | 16:00 | 16:30 | 17:00 | 17:30 | 18:00 | 18:30 | 19:00 | 19:30 | 20:00 | 20:30 | 21:00 | 21:30 | 22:00 | 22:30 | 23:00 | 23:30 | Daily Total (kWh) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MTR-LAB | 2.2 | 2.2 | 2.1 | 2.2 | 2.0 | 2.0 | 2.0 | 1.9 | 2.1 | 2.3 | 2.2 | 2.2 | 3.1 | 3.2 | 4.1 | 4.1 | 5.4 | 5.3 | 5.7 | 5.9 | 5.6 | 5.6 | 5.4 | 5.5 | 4.6 | 4.6 | 5.3 | 5.2 | 5.7 | 5.9 | 5.8 | 5.8 | 5.6 | 5.7 | 4.7 | 4.7 | 3.6 | 3.5 | 3.2 | 3.4 | 2.9 | 2.9 | 2.6 | 2.7 | 2.4 | 2.4 | 2.2 | 2.1 | 181.8 |
| MTR-OFFICE | 0.5 | 0.6 | 0.5 | 0.5 | 0.5 | 0.4 | 0.5 | 0.7 | 0.5 | 0.5 | 0.6 | 0.7 | 0.8 | 0.8 | 1.5 | 1.4 | 2.8 | 3.0 | 3.6 | 3.6 | 3.8 | 3.9 | 3.7 | 3.7 | 2.6 | 2.5 | 3.2 | 3.4 | 3.8 | 3.8 | 3.6 | 3.7 | 3.5 | 3.5 | 2.9 | 2.8 | 1.7 | 1.9 | 1.1 | 1.1 | 0.9 | 1.0 | 0.7 | 0.7 | 0.6 | 0.5 | 0.5 | 0.7 | 89.8 |
| MTR-HVAC | 1.2 | 1.2 | 1.2 | 1.1 | 1.1 | 1.3 | 1.0 | 1.0 | 1.1 | 1.2 | 1.3 | 1.3 | 1.7 | 1.6 | 2.2 | 2.4 | 3.4 | 3.4 | 4.2 | 4.3 | 5.0 | 5.0 | 5.8 | 5.7 | 6.4 | 6.6 | 6.9 | 6.9 | 7.1 | 7.2 | 7.3 | 7.3 | 6.7 | 6.6 | 5.8 | 6.0 | 4.6 | 4.6 | 3.5 | 3.6 | 2.7 | 2.7 | 2.1 | 2.0 | 1.6 | 1.8 | 1.3 | 1.3 | 171.3 |

## Horizontal Rules

---

***

___

## Math Equations

Inline math: $E = mc^2$, scripts $x_i^2 + y_{j}^{n+1}$, and fractions $\frac{a+b}{c}$.

Display math block:

$$
\int_{0}^{1} x^2 dx = \frac{1}{3}
$$

Matrices and multi-line alignment:

$$
\begin{aligned}
A &= \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix} \\
\det(A) &= 1 \times 4 - 2 \times 3 = -2
\end{aligned}
$$

GitHub-style `math` fence:

```math
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
```

Extra-wide equation scrolls horizontally inside its block:

$$
f(x) = a_0 + a_1 x + a_2 x^2 + a_3 x^3 + a_4 x^4 + a_5 x^5 + a_6 x^6 + a_7 x^7 + a_8 x^8 + a_9 x^9 + a_{10} x^{10} + a_{11} x^{11} + a_{12} x^{12}
$$

Plain dollar signs are not parsed as math: this book is $5 and that one is $10; escaped \$x\$ and inline code `$y$` remain literal.

Invalid math keeps its source with an inline error hint: $\frac{1}$

$$
\begin{matrix} 1 & 2
$$

## Footnotes

Body text can reference footnotes. Here is a short footnote[^note] and a multi-paragraph footnote[^long-note].

[^note]: This is a short footnote.

[^long-note]: This is a footnote containing multiple paragraphs.

    The second paragraph is indented to verify block content inside footnotes.

## Mermaid Diagrams

Standard flowchart:

```mermaid
flowchart TD
    A[Markdown Source] --> B[remark-parse]
    B --> C[mdast]
    C --> D[remark-gfm]
    C --> E[remark-math]
    C --> F[remark-frontmatter]
    D --> G[remark-rehype]
    E --> G
    F --> G
    G --> H[hast]
    H --> I[rehype-sanitize]
    I --> J[rehype-highlight]
    J --> K[rehype-mermaid]
    K --> L[rehype-katex]
    L --> M[Renderer]
    M --> N[Preview UI]
    N --> O[Browser Extension]
    N --> P[VSCode Webview]
    N --> Q[Docs Site]
```

Sequence diagram:

```mermaid
sequenceDiagram
    participant User
    participant Editor
    participant Extension
    participant Renderer
    participant Sanitizer
    participant Highlighter
    participant Preview
    User->>Editor: Edit Markdown
    Editor->>Extension: onDidChangeTextDocument
    Extension->>Renderer: render(source)
    Renderer->>Renderer: parse mdast
    Renderer->>Sanitizer: sanitizeHtml(tree)
    Sanitizer-->>Renderer: safe hast
    Renderer->>Highlighter: highlightCode(blocks)
    Highlighter-->>Renderer: highlighted html
    Renderer-->>Extension: html string
    Extension->>Preview: postMessage(html)
    Preview->>Preview: mount mermaid + katex
    Preview-->>User: Rendered HTML
    User->>Preview: Click anchor
    Preview-->>User: Scroll to heading
```

Wide horizontal flowchart (verifies responsive scaling while remaining readable):

```mermaid
flowchart LR
    A[Source] --> B[Lexer]
    B --> C[Parser]
    C --> D[AST]
    D --> E[Transform]
    E --> F[Sanitize]
    F --> G[Highlight]
    G --> H[Hydrate]
    H --> I[Mermaid]
    I --> J[Math]
    J --> K[Embed]
    K --> L[Preview]
    L --> M[Webview]
    M --> N[Theme]
    N --> O[Anchor]
    O --> P[TOC]
    P --> Q[Search]
    Q --> R[Export]
    R --> S[Print]
    S --> T[Share]
    T --> U[Cache]
    U --> V[Telemetry]
    V --> W[Done]
```

Subgraph and long node label (verifies subgraph layer order and `foreignObject` text wrapping):

```mermaid
flowchart LR
    subgraph Rendering[Render Pipeline]
        LongNode[A long node description verifying that Mermaid foreignObject labels wrap cleanly without clipping]
        LongNode --> Output[Preview Output]
    end
```

Render failure (invalid syntax):

```mermaid
invalid mermaid syntax @@@@
```

## ASCII Diagram

```text
+-------------+       +----------+       +------+
| Markdown    | ----> | Renderer | ----> | HTML |
+-------------+       +----------+       +------+
```

## HTML Examples

Inline HTML:

This sentence mixes <span>inline html</span>, <u>underline html</u>, and <kbd>Cmd</kbd> + <kbd>K</kbd> to verify inherited typography on allowlisted tags.

Block HTML:

<div>
  <strong>Sanitized HTML block</strong>
  <p>This block-level HTML verifies typography inheritance through the sanitized render pipeline.</p>
</div>

Collapsible details:

<details>
  <summary>Click to expand details</summary>
  <p>Collapsible content verifying default styling for details and summary elements.</p>
</details>

HTML table:

<table>
  <thead>
    <tr>
      <th>HTML Element</th>
      <th>Purpose</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>table</td>
      <td>Verify native HTML table styling</td>
    </tr>
  </tbody>
</table>

HTML comments remain hidden:

<!-- This is an HTML comment. -->

Sanitized HTML example (displayed as code):

```html
<script>alert("unsafe")</script>
```

## Video Examples

Standard video:

<video src="https://www.runoob.com/try/demo_source/movie.mp4" controls width="640" poster="https://inews.gtimg.com/newsapp_bt/0/13263837859/1000"></video>

Broken video (renders controls placeholder and failure state):

<video src="https://example.invalid/broken-video-404.mp4" controls width="640"></video>

## Callouts & Containers

GitHub-style callouts:

> [!NOTE]
> Additional notes support **emphasis**, `inline code`, and [links](https://example.com).

> [!TIP]
> Use tip callouts to highlight practical advice for getting work done faster.

> [!IMPORTANT]
> Place critical context here that readers should not miss.

> [!WARNING] Pre-release Checklist
>
> - Confirm configuration matches the target environment.
> - Back up any stateful data before migrating.

> [!CAUTION]
> This action may cause data loss; double-check the target before continuing.

Standard blockquotes keep their original appearance:

> **Note**
> This is a plain blockquote and will not turn into a callout automatically.

Colon containers support `note` / `info`, `tip`, `important`, `warning`, and `caution` / `danger` with optional titles:

::: tip Pro Tip
Container bodies support full **Markdown**, including lists and code blocks.

- Reuses the same rendering core everywhere.
- Keeps browser and VS Code previews visually identical.

```ts
renderMarkdown("# Hello");
```
:::

::: warning
This is a warning container.
:::

:::: info Nested Callout
Use four colons for the outer container and three colons for the inner block.

::: danger Watch Out
Save your current work before proceeding.
:::
::::

::: details Click to expand

This is a collapsible details container with full **Markdown** support.

- Click the header to toggle open or closed.
- Collapsed by default.

| Section | Review Status | Record ID |
| :--- | :--- | :--- |
| Body | Paragraph order verified | NOTE-01 |
| Appendix | Final page verified | NOTE-02 |

:::

## Frontmatter Block

```yaml
---
title: Markdown Full Syntax Preview
description: Sample document verifying Scribdown rendering capabilities
---
```

## Escaping & Edge Cases

Backslash escapes: \\ \` \* \_ \{ \} \[ \] \( \) \# \+ \- \. \! \|.

Repeated spaces and tabs:

```text
Multiple    spaces are preserved inside code blocks
Tab	characters are preserved inside code blocks too
```

Long word verifying line wrapping:

supercalifragilisticexpialidocious-supercalifragilisticexpialidocious-supercalifragilisticexpialidocious

## Reference Definitions

[docs]: https://example.com/docs
[spec]: https://example.com/spec
[preview]: https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png
