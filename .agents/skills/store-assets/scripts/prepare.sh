#!/usr/bin/env bash
#
# 构建扩展并组装成一个可用普通浏览器打开的演示站点。
#
# 只做「构建 + 组装」，不启动任何常驻进程——服务器和浏览器由 capture.mjs
# 自己拉起并在结束时收掉，免得残留进程占端口、跨会话互相干扰。
#
# 配置读自仓库根的 .store-assets/config.json（没有就先跑 scripts/init.sh）。
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel)"
CONFIG="$REPO_ROOT/.store-assets/config.json"

[ -f "$CONFIG" ] || { echo "缺少 $CONFIG，先执行 $SKILL_DIR/scripts/init.sh" >&2; exit 1; }

# 用 python 读 JSON，避免依赖 jq
read_config() {
  python3 -c "import json; print(json.load(open('$CONFIG')).get('$1',''))"
}

BUILD_COMMAND="$(read_config buildCommand)"
BUILD_DIR="$REPO_ROOT/$(read_config buildDir)"
WORK_DIR="$REPO_ROOT/$(read_config workDir)"
SITE_DIR="$WORK_DIR/site"

if [ -n "${STORE_ASSETS_SKIP_BUILD:-}" ]; then
  echo "==> 跳过构建（STORE_ASSETS_SKIP_BUILD）"
else
  echo "==> 构建扩展：$BUILD_COMMAND"
  (cd "$REPO_ROOT" && eval "$BUILD_COMMAND")
fi

[ -f "$BUILD_DIR/manifest.json" ] || {
  echo "构建产物不像扩展：$BUILD_DIR 下没有 manifest.json（检查 config.json 的 buildDir）" >&2
  exit 1
}

echo "==> 组装演示站点 $SITE_DIR"
rm -rf "$SITE_DIR"
mkdir -p "$SITE_DIR"
cp -R "$BUILD_DIR/" "$SITE_DIR/"
cp "$SKILL_DIR/assets/chrome-shim.js" "$SKILL_DIR/assets/autoview.js" "$SITE_DIR/"
cp "$REPO_ROOT/.store-assets/seed.js" "$SITE_DIR/"
if [ -d "$REPO_ROOT/.store-assets/pages" ]; then
  mkdir -p "$SITE_DIR/pages"
  cp -R "$REPO_ROOT/.store-assets/pages/." "$SITE_DIR/pages/"
fi

# 拷入 config.json 声明的外部素材文件，并在构建产出的 HTML 入口脚本之前注入垫片
python3 - "$SITE_DIR" "$CONFIG" "$REPO_ROOT" <<'PY'
import json, pathlib, re, shutil, sys

site = pathlib.Path(sys.argv[1])
config = json.load(open(sys.argv[2]))
repo_root = pathlib.Path(sys.argv[3])

for dest_rel, src_rel in config.get("assets", {}).items():
    src_path = repo_root / src_rel
    dest_path = site / dest_rel
    if not src_path.exists():
        raise SystemExit(f"config.json 的 assets 源文件不存在：{src_rel}")
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src_path, dest_path)
    print(f"    素材 {src_rel} -> {dest_rel}")

# 顺序有意义：seed 先挂数据，chrome-shim 才读得到；两者都要早于页面入口模块
HEAD = (
    '<script src="/seed.js"></script>\n'
    '    <script src="/chrome-shim.js"></script>\n    '
)
TAIL = '    <script src="/autoview.js"></script>\n  </body>'

for name in config.get("pages", []):
    path = site / name
    if not path.exists():
        raise SystemExit(f"config.json 的 pages 里写了 {name}，但构建产物中不存在")
    html = path.read_text(encoding="utf-8")
    if "chrome-shim.js" not in html:
        # 插到第一个脚本标签之前；没有脚本标签的页面退回 </head>
        if re.search(r"<script", html):
            html = re.sub(r"<script", HEAD + "<script", html, count=1)
        else:
            html = html.replace("</head>", HEAD + "</head>", 1)
    if "autoview.js" not in html:
        html = html.replace("</body>", TAIL, 1)
    path.write_text(html, encoding="utf-8")
    print(f"    注入 {name}")
PY

echo
echo "站点就绪：$SITE_DIR"
echo "接着执行：node $SKILL_DIR/scripts/capture.mjs"
