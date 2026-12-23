---
name: markdown-fixture
description: Scribdown 完整语法预览文档，覆盖 CommonMark、GFM 与常见扩展语法。
metadata:
  type: user | feedback | project | reference
  tags: [markdown, fixture, 手绘风格]
---

# Scribdown Markdown 完整语法预览

> Scribdown 是一个具有**手绘风格**的 Markdown 渲染器，为内容提供统一、清晰的阅读体验。
>
> 这份文档覆盖 CommonMark、GFM 与常见扩展语法，用于视觉设计、渲染回归和安全策略验证。

[TOC]

## 目录说明

这是一个用于视觉设计的标准样例段落。它展示正文排版、链接样式、行内代码以及留白节奏。[查看文档](https://example.com "示例链接标题") 与 `inline code` 应同时出现，同时也包含 ~~删除线~~、==高亮==、<u>下划线</u>、H<sub>2</sub>O、E = mc<sup>2</sup>。\
这是通过显式换行符 `\` 产生的第二行，不是新段落。

这是另一个段落，用来验证普通换行会被合并为同一段落。
这一行在源码里换行，但没有硬换行标记。

## 标题层级

### h3 章节标题

#### h4 章节标题

##### h5 五级标题

###### h6 六级标题

Setext 一级标题
===============

Setext 二级标题
---------------

## 段落与文本样式

普通正文可以包含 *斜体*、_斜体_、**粗体**、__粗体__、***粗斜体***、___粗斜体___、`行内代码`、~~删除线~~、==标记高亮==、<mark>HTML 高亮</mark>、<small>小号文字</small>、<abbr title="HyperText Markup Language">HTML</abbr>。

Markdown 特殊字符可以被转义：\*不会变成斜体\*、\`不会变成代码\`、\[不会变成链接\]、\# 不会变成标题、1\. 不会变成有序列表。

HTML 实体也应正常显示：&copy; &reg; &trade; &amp; &lt; &gt; &quot; &#39;。

## 引用

> 一级引用中包含 **粗体**、`代码` 与 [链接](https://example.com)。
>
> > 二级嵌套引用。
>
> - 引用内列表项
> - 第二个列表项

## 列表示例

无序列表支持 `-`、`+`、`*` 三种标记：

- 支持 CommonMark 基础语法
- 支持引用、代码块、图片、链接、分隔线
  - 嵌套列表第二级（空心圆）
  - 再一项二级内容
    - 嵌套第三级（实心棱形）
      - 嵌套第四级（空心棱形）
        - 嵌套第五级（实心方块）
          - 嵌套第六级（空心方块）
            - 嵌套第七级（图标循环轮替回实心圆）

+ 加号列表项
+ 另一个加号列表项

* 星号列表项
* 另一个星号列表项

有序列表：

1. 浏览器插件（Chrome / Edge / Firefox）
2. VS Code Webview 预览容器
3. 其他宿主环境

从非 1 数字开始的有序列表：

3. 第三步
4. 第四步
5. 第五步

任务列表：

- [x] 支持 Markdown 渲染
- [x] 支持 Mermaid 图表
- [ ] 支持更多扩展语法策略
- [ ] 优化全屏查看体验

包含多段内容的列表项：

1. 第一项第一段。

   第一项第二段，前面保留缩进。

   ```txt
   列表项内部的围栏代码块
   ```

2. 第二项。

定义列表（常见扩展）：

Markdown
: 一种轻量级标记语言。

Scribdown
: 统一 Markdown 渲染体验的项目。

## 链接

行内链接：[Scribdown 示例](https://example.com/scribdown)

带标题的链接：[带标题链接](https://example.com/title "鼠标悬停标题")

自动链接：<https://example.com/autolink> 与 <hello@example.com>

裸 URL（GFM 自动链接）：https://example.com/bare-url

引用式链接：[查看文档][docs] 与 [设计规范][spec]

折叠引用链接：[docs][]

快捷引用链接：[spec]

页内锚点链接：[跳到表格](#表格示例)

## 图片示例

![相对路径](../../browser-extension/public/icons/icon-128.png "相对路径")

正常图片：

![Paper texture placeholder](https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png "图片标题")

引用式图片：

![手绘风格预览][preview]

图片说明文：

![Handdrawn preview with caption](https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png)

_Figure 1. 手绘风格预览页，正文区使用暖纸色背景与克制的装饰纹理。_

加载失败的图片（`alt` 文本占位）：

![这张图片加载失败了](https://example.invalid/broken-image-404.png)

## 代码示例

行内代码：`pnpm run build`、`const value = "inline";`。

缩进代码块：

    缩进四个空格形成代码块。
    第二行保持等宽文本。

普通围栏代码块：

```
没有语言标识的代码块。
```

TypeScript 代码块：

```ts
/**
 * 归一化标题文本。
 *
 * @param title 用户输入的标题文本。
 * @returns 去除首尾空白并压缩连续空格后的标题。
 */
export function normalizeTitle(title: string): string {
  // value 是归一化过程中的临时标题文本。
  const value: string = title.trim();

  // 关键步骤：压缩连续空白，保证标题显示稳定。
  return value.replace(/\s+/g, " ");
}
```

代码行高亮示例：

```ts {1,8-9}
/**
 * 渲染 Markdown 文本。
 *
 * @param source Markdown 源文本。
 * @returns 可用于预览的 HTML 字符串。
 */
export function renderMarkdown(source: string): string {
  // renderedHtml 是当前示例的渲染结果。
  const renderedHtml: string = source.trim();

  return renderedHtml;
}
```

Diff 代码块：

```diff
- 旧的文案
+ 新的文案
```

### 超宽代码块

下面的 SQL 查询写在一行，JSON 中的封面图数据则是一段没有空格的 Base64 字符串。预览时向右滚动可以看到 SQL 的行末注释和 JSON 的最后一个字段。导出 PDF 后，两行代码都应完整换行。

```sql
SELECT article.slug, article.title, revision.revision_number, revision.created_at, render.theme, render.paper_size, render.page_count, render.code_block_count, render.table_count, render.diagram_count, render.elapsed_ms FROM articles AS article JOIN revisions AS revision ON revision.article_id = article.id JOIN render_reports AS render ON render.revision_id = revision.id WHERE revision.published_at IS NOT NULL AND render.status = 'complete' ORDER BY revision.created_at DESC, article.slug ASC; -- REPORT_QUERY_END
```

```json
{"name":"notebook-cover","mediaType":"image/svg+xml","encoding":"base64","data":"PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iMTYwIiB2aWV3Qm94PSIwIDAgMTYwIDE2MCI+PHRpdGxlPk5vdGVib29rIGNvdmVyPC90aXRsZT48cmVjdCB4PSIyNCIgeT0iMTIiIHdpZHRoPSIxMTIiIGhlaWdodD0iMTM2IiByeD0iOCIgZmlsbD0iI2Y2ZWVkOCIgc3Ryb2tlPSIjNDM1NDRhIiBzdHJva2Utd2lkdGg9IjMiLz48cGF0aCBkPSJNNDQgMTN2MTM0TTU3IDQ5aDYxTTU3IDYzaDQ4TTU3IDc3aDU1IiBmaWxsPSJub25lIiBzdHJva2U9IiM1ODY2NWMiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+","id":"COVER_ASSET_END"}
```

### 超长代码块

向下滚动代码块可查看完整的任务调度器，行号应随代码同步滚动。

```ts
/**
 * 任务调度器示例：演示超长代码块的纵向滚动表现。
 */
import { EventEmitter } from "node:events";

/**
 * 单个任务的元数据。
 */
interface TaskMetadata {
  /** 任务唯一标识。 */
  id: string;
  /** 任务展示名称。 */
  name: string;
  /** 任务优先级，数值越小越优先。 */
  priority: number;
  /** 任务创建时间戳（毫秒）。 */
  createdAt: number;
}

/**
 * 任务执行结果。
 */
interface TaskResult<TPayload> {
  /** 是否执行成功。 */
  ok: boolean;
  /** 成功时返回的负载。 */
  payload?: TPayload;
  /** 失败时的错误信息。 */
  error?: string;
}

/**
 * 简单的任务调度器：按优先级出队执行，支持失败重试。
 */
export class TaskScheduler<TPayload> extends EventEmitter {
  /** 待执行任务队列。 */
  private readonly pendingTasks: TaskMetadata[] = [];
  /** 单任务最大重试次数。 */
  private readonly maxRetryCount: number;
  /** 当前是否在执行中。 */
  private isRunning = false;

  /**
   * 创建调度器实例。
   * @param maxRetryCount 单任务最大重试次数，默认 3 次。
   */
  constructor(maxRetryCount = 3) {
    super();
    this.maxRetryCount = maxRetryCount;
  }

  /**
   * 入队一个任务并按优先级保持有序。
   * @param task 待入队任务元数据。
   */
  public enqueue(task: TaskMetadata): void {
    // 关键步骤：按优先级插入，避免每次出队都重新排序。
    const insertIndex = this.pendingTasks.findIndex((item) => item.priority > task.priority);

    if (insertIndex === -1) {
      this.pendingTasks.push(task);
    } else {
      this.pendingTasks.splice(insertIndex, 0, task);
    }

    this.emit("enqueued", task);
  }

  /**
   * 启动调度循环，直到队列清空。
   * @param runTask 单任务的实际执行函数。
   */
  public async run(runTask: (task: TaskMetadata) => Promise<TaskResult<TPayload>>): Promise<void> {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      while (this.pendingTasks.length > 0) {
        // 当前要执行的任务。
        const currentTask = this.pendingTasks.shift();

        if (!currentTask) {
          break;
        }

        // 剩余重试次数。
        let remainingRetries = this.maxRetryCount;
        // 当前任务最近一次执行结果。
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

## 表格示例

| 节点 | 状态 | 说明 |
| :--- | :--: | ---: |
| paragraph | ready | stable |
| code | ready | with shiki |
| table | default | horizontal scroll |
| escaped \| pipe | ready | 单元格内竖线 |

### 超长表格

下表记录了 64 次预览任务。第一条记录是 RUN-001，最后一条是 RUN-064，可用来核对跨页后的顺序与表头。

| 运行编号 | 开始时间 | 执行节点 | 任务 | 耗时（ms） |
| :--- | :---: | :--- | :--- | ---: |
| RUN-001 | 09:00 | preview-01 | 解析文档 | 42 |
| RUN-002 | 09:02 | preview-02 | 渲染表格 | 75 |
| RUN-003 | 09:04 | preview-03 | 高亮代码 | 189 |
| RUN-004 | 09:06 | preview-04 | 生成索引 | 40 |
| RUN-005 | 09:08 | preview-01 | 解析引用 | 61 |
| RUN-006 | 09:10 | preview-02 | 绘制图表 | 253 |
| RUN-007 | 09:12 | preview-03 | 排版公式 | 160 |
| RUN-008 | 09:14 | preview-04 | 生成目录 | 60 |
| RUN-009 | 09:16 | preview-02 | 解析文档 | 60 |
| RUN-010 | 09:18 | preview-03 | 渲染表格 | 74 |
| RUN-011 | 09:20 | preview-04 | 高亮代码 | 188 |
| RUN-012 | 09:22 | preview-01 | 生成索引 | 39 |
| RUN-013 | 09:24 | preview-02 | 解析引用 | 60 |
| RUN-014 | 09:26 | preview-03 | 绘制图表 | 252 |
| RUN-015 | 09:28 | preview-04 | 排版公式 | 159 |
| RUN-016 | 09:30 | preview-01 | 生成目录 | 59 |
| RUN-017 | 09:32 | preview-03 | 解析文档 | 59 |
| RUN-018 | 09:34 | preview-04 | 渲染表格 | 73 |
| RUN-019 | 09:36 | preview-01 | 高亮代码 | 187 |
| RUN-020 | 09:38 | preview-02 | 生成索引 | 38 |
| RUN-021 | 09:40 | preview-03 | 解析引用 | 59 |
| RUN-022 | 09:42 | preview-04 | 绘制图表 | 251 |
| RUN-023 | 09:44 | preview-01 | 排版公式 | 158 |
| RUN-024 | 09:46 | preview-02 | 生成目录 | 58 |
| RUN-025 | 09:48 | preview-04 | 解析文档 | 58 |
| RUN-026 | 09:50 | preview-01 | 渲染表格 | 72 |
| RUN-027 | 09:52 | preview-02 | 高亮代码 | 186 |
| RUN-028 | 09:54 | preview-03 | 生成索引 | 56 |
| RUN-029 | 09:56 | preview-04 | 解析引用 | 58 |
| RUN-030 | 09:58 | preview-01 | 绘制图表 | 250 |
| RUN-031 | 10:00 | preview-02 | 排版公式 | 157 |
| RUN-032 | 10:02 | preview-03 | 生成目录 | 57 |
| RUN-033 | 10:04 | preview-01 | 解析文档 | 57 |
| RUN-034 | 10:06 | preview-02 | 渲染表格 | 71 |
| RUN-035 | 10:08 | preview-03 | 高亮代码 | 185 |
| RUN-036 | 10:10 | preview-04 | 生成索引 | 55 |
| RUN-037 | 10:12 | preview-01 | 解析引用 | 57 |
| RUN-038 | 10:14 | preview-02 | 绘制图表 | 249 |
| RUN-039 | 10:16 | preview-03 | 排版公式 | 156 |
| RUN-040 | 10:18 | preview-04 | 生成目录 | 56 |
| RUN-041 | 10:20 | preview-02 | 解析文档 | 56 |
| RUN-042 | 10:22 | preview-03 | 渲染表格 | 70 |
| RUN-043 | 10:24 | preview-04 | 高亮代码 | 184 |
| RUN-044 | 10:26 | preview-01 | 生成索引 | 54 |
| RUN-045 | 10:28 | preview-02 | 解析引用 | 56 |
| RUN-046 | 10:30 | preview-03 | 绘制图表 | 248 |
| RUN-047 | 10:32 | preview-04 | 排版公式 | 174 |
| RUN-048 | 10:34 | preview-01 | 生成目录 | 55 |
| RUN-049 | 10:36 | preview-03 | 解析文档 | 55 |
| RUN-050 | 10:38 | preview-04 | 渲染表格 | 69 |
| RUN-051 | 10:40 | preview-01 | 高亮代码 | 183 |
| RUN-052 | 10:42 | preview-02 | 生成索引 | 53 |
| RUN-053 | 10:44 | preview-03 | 解析引用 | 55 |
| RUN-054 | 10:46 | preview-04 | 绘制图表 | 247 |
| RUN-055 | 10:48 | preview-01 | 排版公式 | 173 |
| RUN-056 | 10:50 | preview-02 | 生成目录 | 54 |
| RUN-057 | 10:52 | preview-04 | 解析文档 | 54 |
| RUN-058 | 10:54 | preview-01 | 渲染表格 | 68 |
| RUN-059 | 10:56 | preview-02 | 高亮代码 | 182 |
| RUN-060 | 10:58 | preview-03 | 生成索引 | 52 |
| RUN-061 | 11:00 | preview-04 | 解析引用 | 54 |
| RUN-062 | 11:02 | preview-01 | 绘制图表 | 246 |
| RUN-063 | 11:04 | preview-02 | 排版公式 | 172 |
| RUN-064 | 11:06 | preview-03 | 生成目录 | 53 |

### 超宽表格

这份构建记录有 12 列。向右可看到提交哈希、含换行的备注和最后一列的归档编号。第二条备注中的竖线属于单元格内容。

| 构建编号 | 项目 | 版本 | 目标平台 | 触发方式 | 分支 | 执行节点 | 耗时（秒） | 产物文件 | 提交哈希 | 备注 | 归档编号 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- | :--- |
| BUILD-201 | 阅读器 | 2.4.0 | macOS-arm64 | 定时构建 | release/2.4 | runner-macos-03 | 182 | `reader-darwin-arm64.zip` | `e17b452c0296d08f69146da6e26b53aa215cfd92` | 中文字体<br>已打包 | ARC-201 |
| BUILD-202 | 编辑器 | 2.4.1 | Windows-x64 | 合并请求 | feature/preview | runner-windows-02 | 214 | `editor-windows-x64.zip` | `fd8a930b2803a69b45df05d79506c02049ec812e` | 预览 \| 稳定 | ARC-202 |
| BUILD-203 | 文档站 | 2.5.0 | Linux-x64 | 版本标签 | release/2.5 | runner-linux-01 | 96 | `docs-static-assets.tar.gz` | `753d9e5c611cb0212b314100fbfecede8a2048be` | 静态资源已归档 | ARC-203 |

### 50 列分时用电表

实验室、办公室和空调系统各有一块电表。表内列出一天的 48 个半小时用电量，单位为 kWh。时刻表示计量区间的起点，例如 23:30 对应当天最后半小时。最右列是每块电表的日合计。

| 电表编号 | 00:00 | 00:30 | 01:00 | 01:30 | 02:00 | 02:30 | 03:00 | 03:30 | 04:00 | 04:30 | 05:00 | 05:30 | 06:00 | 06:30 | 07:00 | 07:30 | 08:00 | 08:30 | 09:00 | 09:30 | 10:00 | 10:30 | 11:00 | 11:30 | 12:00 | 12:30 | 13:00 | 13:30 | 14:00 | 14:30 | 15:00 | 15:30 | 16:00 | 16:30 | 17:00 | 17:30 | 18:00 | 18:30 | 19:00 | 19:30 | 20:00 | 20:30 | 21:00 | 21:30 | 22:00 | 22:30 | 23:00 | 23:30 | 日合计（kWh） |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MTR-LAB | 2.2 | 2.2 | 2.1 | 2.2 | 2.0 | 2.0 | 2.0 | 1.9 | 2.1 | 2.3 | 2.2 | 2.2 | 3.1 | 3.2 | 4.1 | 4.1 | 5.4 | 5.3 | 5.7 | 5.9 | 5.6 | 5.6 | 5.4 | 5.5 | 4.6 | 4.6 | 5.3 | 5.2 | 5.7 | 5.9 | 5.8 | 5.8 | 5.6 | 5.7 | 4.7 | 4.7 | 3.6 | 3.5 | 3.2 | 3.4 | 2.9 | 2.9 | 2.6 | 2.7 | 2.4 | 2.4 | 2.2 | 2.1 | 181.8 |
| MTR-OFFICE | 0.5 | 0.6 | 0.5 | 0.5 | 0.5 | 0.4 | 0.5 | 0.7 | 0.5 | 0.5 | 0.6 | 0.7 | 0.8 | 0.8 | 1.5 | 1.4 | 2.8 | 3.0 | 3.6 | 3.6 | 3.8 | 3.9 | 3.7 | 3.7 | 2.6 | 2.5 | 3.2 | 3.4 | 3.8 | 3.8 | 3.6 | 3.7 | 3.5 | 3.5 | 2.9 | 2.8 | 1.7 | 1.9 | 1.1 | 1.1 | 0.9 | 1.0 | 0.7 | 0.7 | 0.6 | 0.5 | 0.5 | 0.7 | 89.8 |
| MTR-HVAC | 1.2 | 1.2 | 1.2 | 1.1 | 1.1 | 1.3 | 1.0 | 1.0 | 1.1 | 1.2 | 1.3 | 1.3 | 1.7 | 1.6 | 2.2 | 2.4 | 3.4 | 3.4 | 4.2 | 4.3 | 5.0 | 5.0 | 5.8 | 5.7 | 6.4 | 6.6 | 6.9 | 6.9 | 7.1 | 7.2 | 7.3 | 7.3 | 6.7 | 6.6 | 5.8 | 6.0 | 4.6 | 4.6 | 3.5 | 3.6 | 2.7 | 2.7 | 2.1 | 2.0 | 1.6 | 1.8 | 1.3 | 1.3 | 171.3 |

## 分隔线

---

***

___

## 数学公式

行内数学公式：$E = mc^2$，上下标 $x_i^2 + y_{j}^{n+1}$，分式 $\frac{a+b}{c}$。

块级数学公式：

$$
\int_{0}^{1} x^2 dx = \frac{1}{3}
$$

矩阵与多行对齐：

$$
\begin{aligned}
A &= \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix} \\
\det(A) &= 1 \times 4 - 2 \times 3 = -2
\end{aligned}
$$

GitHub 风格的 `math` 围栏：

```math
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
```

超宽公式在块内横向滚动：

$$
f(x) = a_0 + a_1 x + a_2 x^2 + a_3 x^3 + a_4 x^4 + a_5 x^5 + a_6 x^6 + a_7 x^7 + a_8 x^8 + a_9 x^9 + a_{10} x^{10} + a_{11} x^{11} + a_{12} x^{12}
$$

普通美元符号不会被识别：这本书 $5，那本 $10；转义写法 \$x\$ 与代码 `$y$` 保持原样。

非法公式保留原文并局部提示：$\frac{1}$

$$
\begin{matrix} 1 & 2
$$

## 脚注

正文可以引用脚注。这里有一个脚注引用[^note]，还有一个长脚注引用[^long-note]。

[^note]: 这是一个短脚注。

[^long-note]: 这是一个包含多段内容的脚注。

    第二段需要缩进，便于验证脚注内部块级内容。

## Mermaid 示例

正常渲染：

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

序列图：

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

横向较宽的流程图（用于验证自动缩小但保留可读性）：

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

分组与长文案（用于验证分组背景层级和 `foreignObject`
文案完整性）：

```mermaid
flowchart LR
    subgraph Rendering[渲染流程]
        LongNode[这是一段用于验证 Mermaid 节点长文案不会被 foreignObject 裁切的说明文字]
        LongNode --> Output[预览输出]
    end
```

渲染失败（无效语法）：

```mermaid
invalid mermaid syntax @@@@
```

## ASCII 图

```text
+-------------+       +----------+       +------+
| Markdown    | ----> | Renderer | ----> | HTML |
+-------------+       +----------+       +------+
```

## HTML 示例

行内 HTML：

这是一段包含 <span>inline html</span>、<u>underline html</u>、<kbd>Cmd</kbd> + <kbd>K</kbd> 的正文，用于验证白名单标签的继承样式。

块级 HTML：

<div>
  <strong>Sanitized HTML block</strong>
  <p>这个块级 HTML 用于验证安全渲染链路下的排版继承效果。</p>
</div>

折叠详情：

<details>
  <summary>展开查看详情</summary>
  <p>这里是折叠内容，用于验证 details 与 summary 的默认样式。</p>
</details>

HTML 表格：

<table>
  <thead>
    <tr>
      <th>HTML 节点</th>
      <th>用途</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>table</td>
      <td>验证原生 HTML 表格样式</td>
    </tr>
  </tbody>
</table>

HTML 注释不会显示：

<!-- 这是一段 HTML 注释。 -->

被过滤 HTML（降级占位）：

```html
<script>alert("unsafe")</script>
```

## 视频示例

正常视频：

<video src="https://www.runoob.com/try/demo_source/movie.mp4" controls width="640" poster="https://inews.gtimg.com/newsapp_bt/0/13263837859/1000"></video>

加载失败的视频（仅显示控件占位与失败提示）：

<video src="https://example.invalid/broken-video-404.mp4" controls width="640"></video>

## 提示块与容器

GitHub 风格提示块：

> [!NOTE]
> 补充说明支持 **强调**、`行内代码` 和 [链接](https://example.com)。

> [!TIP]
> 使用提示块突出有助于完成任务的小技巧。

> [!IMPORTANT]
> 这里放置阅读者需要了解的关键信息。

> [!WARNING] 发布前检查
>
> - 确认配置与环境一致。
> - 备份需要保留的数据。

> [!CAUTION]
> 此操作可能造成数据丢失，请仔细确认操作对象。

普通引用保持原有外观：

> **Note**
> 这是普通引用，不会自动转换成提示块。

冒号容器支持 `note` / `info`、`tip`、`important`、`warning`、`caution` / `danger`，类型后可写纯文本标题：

::: tip 使用建议
正文支持 **Markdown**，也可以包含列表和代码块。

- 复用同一套渲染核心。
- 浏览器与 VS Code 保持一致。

```ts
renderMarkdown("# Hello");
```
:::

::: warning
这是一个警告容器。
:::

:::: info 嵌套提示
外层用四个冒号，内层用三个冒号。

::: danger 注意风险
请在继续之前保存当前工作。
:::
::::

::: details 点击展开

这是一个详情容器，正文支持 **Markdown**。

- 点击标题可展开或收起。
- 默认保持折叠。

| 章节 | 校对结果 | 记录编号 |
| :--- | :--- | :--- |
| 正文 | 已核对段落顺序 | NOTE-01 |
| 附录 | 已核对最后一页 | NOTE-02 |

:::

## 前置信息块

```yaml
---
title: Markdown 完整语法预览
description: 用于验证 Markdown 渲染能力的样例文档
---
```

## 转义与边界场景

反斜杠转义集合：\\ \` \* \_ \{ \} \[ \] \( \) \# \+ \- \. \! \|。

连续空白与制表符：

```text
空格    会保留在代码块中
Tab	也会保留在代码块中
```

长单词用于验证换行能力：

supercalifragilisticexpialidocious-supercalifragilisticexpialidocious-supercalifragilisticexpialidocious

## 引用定义

[docs]: https://example.com/docs
[spec]: https://example.com/spec
[preview]: https://os.alipayobjects.com/rmsportal/QBnOOoLaAfKPirc.png
