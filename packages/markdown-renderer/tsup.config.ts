import { defineConfig } from "tsup";

/**
 * @scribdown/markdown-renderer 的构建配置。
 * 仅在「发布到 npm」时使用。tsup 默认把 package.json 的 dependencies 视为 external，
 * 因此 shiki / mermaid / morphdom / @scribdown/* 等依赖不会被打进产物，保持瘦身。
 * 同时产出完整入口（index）与纯 AST 管线入口（pipeline），供 Node 宿主按需引入。
 */
export default defineConfig({
  entry: {
    index: "src/index.ts",
    pipeline: "src/pipeline/index.ts"
  },
  format: ["esm"],
  dts: true,
  clean: true,
  sourcemap: true
});
