#!/usr/bin/env bash
# 새 버전을 쉬고 있는 쪽(blue/green)에 띄우고, healthy가 되면 Caddy를 그쪽으로 돌린 뒤 기존 앱을 내린다
# 사용: APP_IMAGE=ghcr.io/minjae55/stylehub-b2b-perf:<sha> bash deploy/deploy.sh
set -euo pipefail

cd "$(dirname "$0")"
: "${APP_IMAGE:?APP_IMAGE에 배포할 이미지를 넣어야 합니다}"
export APP_IMAGE
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file "${ENV_FILE:-.env}")
[ -n "${COMPOSE_PROJECT:-}" ] && COMPOSE+=(-p "$COMPOSE_PROJECT")
UPSTREAM=caddy/upstream.caddy

active=$(grep -o 'app-[a-z]*' "$UPSTREAM" 2>/dev/null | sed 's/^app-//' || true)
if [ "$active" = blue ]; then next=green; else next=blue; fi
echo "현재: ${active:-없음} → 새 버전: $next ($APP_IMAGE)"

"${COMPOSE[@]}" up -d mysql redis kafka
"${COMPOSE[@]}" pull "app-$next"
"${COMPOSE[@]}" up -d --no-deps --force-recreate "app-$next"
container=$("${COMPOSE[@]}" ps -q "app-$next")

status=starting
for _ in $(seq 1 60); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$container")
  [ "$status" = healthy ] && break
  sleep 5
done
if [ "$status" != healthy ]; then
  echo "app-$next가 5분 안에 healthy가 되지 않아 배포를 멈춥니다. 기존 앱은 그대로입니다" >&2
  "${COMPOSE[@]}" logs --tail 80 "app-$next" >&2
  "${COMPOSE[@]}" stop "app-$next"
  exit 1
fi

"${COMPOSE[@]}" exec -T "app-$next" bash -c '
for _ in $(seq 1 20); do
  for path in / /api/categories/main /api/products/new; do
    exec 3<>/dev/tcp/localhost/8080
    printf "GET %s HTTP/1.0\r\nHost: localhost\r\n\r\n" "$path" >&3
    cat <&3 > /dev/null
    exec 3>&-
  done
done' || echo "워밍업 요청 일부가 실패했지만 배포는 계속합니다"
echo "워밍업 완료: app-$next"

previous=$(cat "$UPSTREAM" 2>/dev/null || true)
printf 'reverse_proxy app-%s:8080\n' "$next" > "$UPSTREAM.tmp"
mv "$UPSTREAM.tmp" "$UPSTREAM"
"${COMPOSE[@]}" up -d caddy
if ! "${COMPOSE[@]}" exec -T caddy caddy reload --config /etc/caddy/Caddyfile; then
  echo "Caddy 전환에 실패해 app-$next를 내립니다. 기존 앱은 그대로입니다" >&2
  if [ -n "$previous" ]; then printf '%s\n' "$previous" > "$UPSTREAM"; else rm -f "$UPSTREAM"; fi
  "${COMPOSE[@]}" stop "app-$next"
  exit 1
fi
echo "Caddy 전환 완료: app-$next"

if [ -n "$active" ]; then
  "${COMPOSE[@]}" stop "app-$active"
fi
project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$container")
legacy=$(docker ps -aq --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.service=app")
if [ -n "$legacy" ]; then
  docker stop -t 30 $legacy > /dev/null
  docker rm $legacy > /dev/null
  echo "블루-그린 이전 구조의 app 컨테이너를 정리했습니다"
fi

for image in $(docker images "${APP_IMAGE%:*}" --format '{{.Repository}}:{{.Tag}}'); do
  docker rmi "$image" > /dev/null 2>&1 || true
done
echo "배포 완료: app-$next"
