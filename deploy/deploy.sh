#!/usr/bin/env bash
# 只发布本应用。构建与数据校验成功后才切换容器，保留旧容器用于回退。
set -euo pipefail

APP_NAME="${APP_NAME:-ai-army-evolution}"
HOST_PORT="${APP_HOST_PORT:-8090}"
CONTAINER_PORT="${APP_CONTAINER_PORT:-3000}"
SRC_DIR="${DEPLOY_REMOTE_DIR:-$(pwd)}"
RELEASE_COMMIT="${RELEASE_COMMIT:-$(git rev-parse HEAD 2>/dev/null || printf unknown)}"
IMAGE_TAG="${APP_NAME}:local"
STAMP="$(date +%Y%m%d-%H%M%S)"
ROLLBACK_NAME="${APP_NAME}-rollback-${STAMP}"

[[ "$APP_NAME" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]+$ ]] || exit 1
[[ "$HOST_PORT" =~ ^[0-9]+$ && "$CONTAINER_PORT" =~ ^[0-9]+$ ]] || exit 1
[[ -f "$SRC_DIR/Dockerfile" && -f "$SRC_DIR/package.json" ]] || exit 1
SRC_DIR="$(cd "$SRC_DIR" && pwd -P)"
DATA_DIR="${SRC_DIR}-data/content"
mkdir -p "${SRC_DIR}-data"
exec 9>"${SRC_DIR}-data/deploy.lock"
flock -n 9 || { echo "已有发布正在进行，已停止。"; exit 1; }

echo "▶ 1/5 检查数据目录与现有投稿"
[[ ! -L "$DATA_DIR" ]] || { echo "拒绝链接数据目录"; exit 1; }
mkdir -p "$DATA_DIR"
if [[ ! -f "$DATA_DIR/submissions.json" && ! -L "$DATA_DIR/submissions.json" ]]; then
  cp "$SRC_DIR/content/submissions.json" "$DATA_DIR/submissions.json"
fi

echo "▶ 2/5 构建镜像，当前服务继续运行"
cd "$SRC_DIR"
docker build --progress=plain \
  --label "org.opencontainers.image.revision=$RELEASE_COMMIT" \
  -t "$IMAGE_TAG" .
APP_UID="$(docker run --rm --entrypoint id "$IMAGE_TAG" -u)"
APP_GID="$(docker run --rm --entrypoint id "$IMAGE_TAG" -g)"
[[ "$APP_UID" =~ ^[1-9][0-9]*$ && "$APP_GID" =~ ^[1-9][0-9]*$ ]] || {
  echo "拒绝以 root 身份发布应用"
  exit 1
}

echo "▶ 3/5 备份投稿，按实际运行身份修复限定目录权限"
docker run --rm --user 0:0 --entrypoint node \
  --mount "type=bind,src=$DATA_DIR,dst=/data" \
  --mount "type=bind,src=$SRC_DIR/deploy/prepare-data.mjs,dst=/ops/prepare-data.mjs,readonly" \
  "$IMAGE_TAG" /ops/prepare-data.mjs /data "$APP_UID" "$APP_GID"

old_renamed=0
rollback() {
  local result=$?
  trap - ERR
  if [[ "$old_renamed" = 1 ]]; then
    echo "发布验证失败，恢复旧容器。"
    docker rm -f "$APP_NAME" 2>/dev/null || true
    docker rename "$ROLLBACK_NAME" "$APP_NAME"
    docker start "$APP_NAME" >/dev/null
  fi
  exit "$result"
}
trap rollback ERR

echo "▶ 4/5 切换应用容器，保留旧版本"
if docker inspect "$APP_NAME" >/dev/null 2>&1; then
  docker rename "$APP_NAME" "$ROLLBACK_NAME"
  old_renamed=1
  docker stop -t 20 "$ROLLBACK_NAME" >/dev/null
fi
docker run -d \
  --name "$APP_NAME" \
  --label "org.opencontainers.image.revision=$RELEASE_COMMIT" \
  --restart unless-stopped \
  -p "127.0.0.1:${HOST_PORT}:${CONTAINER_PORT}" \
  --mount "type=bind,src=$DATA_DIR,dst=/app/content" \
  "$IMAGE_TAG"

echo "▶ 5/5 验证主页、投稿读取与实际文件写入能力"
ready=0
for attempt in $(seq 1 30); do
  if curl --noproxy '*' -fsS "http://127.0.0.1:${HOST_PORT}/" -o /dev/null \
    && curl --noproxy '*' -fsS "http://127.0.0.1:${HOST_PORT}/api/submissions" -o /dev/null; then
    ready=1
    break
  fi
  sleep 2
done
[[ "$ready" = 1 ]]
docker exec "$APP_NAME" node -e '
const fs = require("node:fs");
const crypto = require("node:crypto");
const data = "/app/content/submissions.json";
if (!Array.isArray(JSON.parse(fs.readFileSync(data, "utf8")))) {
  throw new Error("Invalid submissions");
}
const descriptor = fs.openSync(data, "r+");
fs.closeSync(descriptor);
const filename = "/app/content/.write-check-" + crypto.randomUUID();
try {
  fs.writeFileSync(filename, "write-check", { flag: "wx", mode: 0o600 });
  if (fs.readFileSync(filename, "utf8") !== "write-check") {
    throw new Error("Write verification failed");
  }
} finally {
  if (fs.existsSync(filename)) fs.unlinkSync(filename);
}
console.log("Data read/write check passed");
'
trap - ERR
docker ps --filter "name=^/${APP_NAME}$" --format "{{.Names}} | {{.Status}} | {{.Ports}}"
echo "✅ 发布并验证完成：commit=$RELEASE_COMMIT"
if [[ "$old_renamed" = 1 ]]; then
  echo "旧容器已停止并保留：$ROLLBACK_NAME"
fi
