import { findAnchorTargetElement } from "@scribdown/markdown-renderer";
import { TOC_LINK_CLASS_NAME } from "@scribdown/shared";

/**
 * 出于安全考虑禁止从预览内容触发的链接 scheme：
 * `command:` 链接可直接执行任意 VS Code 命令，渲染的是不可信 Markdown，必须屏蔽。
 */
const BLOCKED_LINK_SCHEME_PATTERN = /^command:/i;

/**
 * 在预览外壳的捕获阶段统一拦截链接点击：
 * - 同文档锚点（`#id`）改为 JS 滚动定位，规避 Webview `<base>` 与 CSP `frame-src 'self'` 拦截；
 * - 其余链接（外链与相对路径）阻止默认导航并交给扩展宿主路由，同时屏蔽 `command:` 危险协议。
 * @param previewShellElement 预览满宽外壳节点。
 * @param onOpenLink 转发给扩展宿主打开非锚点链接的回调。
 */
export function bindPreviewLinkInterceptor(
  previewShellElement: HTMLElement,
  onOpenLink: (href: string) => void
): void {
  // 关键步骤：捕获阶段先于元素自身冒泡监听执行，不受目录分支链接 stopPropagation 影响。
  previewShellElement.addEventListener(
    "click",
    (event) => {
      // 命中的锚点元素（点击可能落在其内部子节点上，向上就近匹配）。
      const anchorElement =
        event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchorElement instanceof HTMLAnchorElement)) {
        return;
      }
      // 原始 href 文本（未经 base 解析）。
      const rawHref = anchorElement.getAttribute("href");
      if (!rawHref) {
        return;
      }

      if (rawHref.charAt(0) === "#") {
        // ── 分支一：同文档锚点，JS 滚动定位 ──
        // 空 hash（"#"）无目标可滚，放行走原生行为。
        if (rawHref.length < 2) {
          return;
        }
        // 关键步骤：目录标题链接由渲染器在「冒泡阶段」自行平滑滚动；
        // 捕获阶段调用 scrollIntoView 会被 webview 降级为瞬时滚动，故对目录链接放行。
        if (anchorElement.classList.contains(TOC_LINK_CLASS_NAME)) {
          return;
        }
        // 锚点 id（去掉前导 #）对应的目标元素。
        const targetElement = findAnchorTargetElement(document, rawHref.slice(1));
        if (!targetElement) {
          return;
        }
        // 关键步骤：阻止原生 hash 导航，改用 JS 滚动定位，规避 CSP frame-src 拦截。
        event.preventDefault();
        targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      // ── 分支二：非锚点链接，交给扩展进程路由 ──
      // 关键步骤：无论外链还是相对路径都必须 preventDefault，
      // 否则浏览器会按 <base> 解析成 vscode-resource 地址并导航离开预览。
      event.preventDefault();

      // command: 等危险 scheme 直接屏蔽，不转发。
      if (BLOCKED_LINK_SCHEME_PATTERN.test(rawHref)) {
        return;
      }

      onOpenLink(rawHref);
    },
    true
  );
}
