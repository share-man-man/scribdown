#!/usr/bin/env node
/**
 * 构建「手稿 Manuscript」画风原型页：
 * 解析 packages/ui-handdrawn/src/styles/base/brushes.css 的画材登记，把对应 SVG 内联为 data URI
 * （静态页以 file:// 或独立路径打开时，mask-image 受 CORS 限制无法引用相对资源），
 * 替换模板中的 \/*@BRUSH_ASSETS@*\/ 占位，输出到文档站静态目录。
 *
 * 原型与正式实现共用同一份资产：重新生成画材（pnpm --filter @scribdown/ui-handdrawn gen:brushes）后，
 * 再执行本脚本即可同步原型。
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** 仓库根目录。 */
const repoRoot = new URL("../", import.meta.url);
/** 画材登记样式表。 */
const brushesCssUrl = new URL("packages/ui-handdrawn/src/styles/base/brushes.css", repoRoot);
/** 画材资产目录。 */
const assetsDirectory = new URL("packages/ui-handdrawn/src/assets/", repoRoot);
/** 原型模板。 */
const templateUrl = new URL("scripts/manuscript-prototype/template.html", repoRoot);
/** 原型产物：文档站静态目录，访问路径为 /scribdown/ui-design/manuscript-prototype.html。 */
const outputUrl = new URL("apps/docs/public/ui-design/manuscript-prototype.html", repoRoot);
/** 模板中的注入占位。 */
const PLACEHOLDER = "/*@BRUSH_ASSETS@*/";

/**
 * 把 SVG 资产读为 base64 data URI。
 * @param {string} fileName 资产文件名（含扩展名）。
 * @returns {string} CSS url() 值。
 */
function toDataUri(fileName) {
  /** SVG 源文件的 base64 编码。 */
  const base64 = readFileSync(new URL(fileName, assetsDirectory)).toString("base64");
  return `url("data:image/svg+xml;base64,${base64}")`;
}

/**
 * 从 brushes.css 生成原型使用的变量块：资产 URL 转 data URI，尺寸类变量原样保留，变量名与仓库一致。
 * @param {string} brushesCss brushes.css 文本。
 * @returns {string} 注入到模板的 CSS 文本。
 */
function buildBrushVariables(brushesCss) {
  /** 资产 URL 变量：--scribdown-brush-xxx: url("../../assets/yyy.svg"); */
  const urlPattern =
    /(--scribdown-brush-[a-z0-9-]+):\s*url\("(?:\.\.\/)+assets\/([a-z0-9-]+\.svg)"\);/g;
  /** 尺寸类变量：值以数字开头（平铺尺寸、出头量）。 */
  const sizePattern = /(--scribdown-brush-[a-z0-9-]+):\s*([0-9][^;]*);/g;
  /** 输出行。 */
  const lines = [];
  for (const [, name, fileName] of brushesCss.matchAll(urlPattern)) {
    lines.push(`    ${name}: ${toDataUri(fileName)};`);
  }
  for (const [, name, value] of brushesCss.matchAll(sizePattern)) {
    lines.push(`    ${name}: ${value};`);
  }
  return ["  .board {", ...lines, "  }"].join("\n");
}

/** 模板文本。 */
const template = readFileSync(templateUrl, "utf8");
if (!template.includes(PLACEHOLDER)) {
  throw new Error(`[build-manuscript-prototype] 模板缺少占位 ${PLACEHOLDER}`);
}
/** 注入后的原型页。 */
const html = template.replace(
  PLACEHOLDER,
  buildBrushVariables(readFileSync(brushesCssUrl, "utf8"))
);
mkdirSync(dirname(fileURLToPath(outputUrl)), { recursive: true });
writeFileSync(outputUrl, html, "utf8");
console.log(`[build-manuscript-prototype] ${fileURLToPath(outputUrl)}`);
