#!/usr/bin/env bash
# 데모 데이터를 처음 상태로 되돌린다. DB를 비우면 앱이 다시 뜨면서 DemoDataSeeder가 시드를 새로 넣는다.
# 서버 crontab 예시 (매일 새벽 4시, 한국 시간):
#   CRON_TZ=Asia/Seoul
#   0 4 * * * /home/ubuntu/stylehub-b2b-perf/deploy/reset-demo.sh >> /home/ubuntu/reset-demo.log 2>&1
set -euo pipefail

cd "$(dirname "$0")"
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file "${ENV_FILE:-.env}")
[ -n "${COMPOSE_PROJECT:-}" ] && COMPOSE+=(-p "$COMPOSE_PROJECT")

app_service=$(grep -o 'app-[a-z]*' caddy/upstream.caddy)
echo "[$(date '+%F %T')] 데모 초기화 시작 ($app_service)"

"${COMPOSE[@]}" stop "$app_service"
"${COMPOSE[@]}" exec -T mysql sh -c \
  'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -e "DROP DATABASE IF EXISTS stylehub; CREATE DATABASE stylehub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"' 2>/dev/null
# 캐시에 남은 이전 데이터를 지우려고 Redis도 다시 띄운다 (저장소 없이 메모리만 쓴다)
"${COMPOSE[@]}" restart redis
started_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)
"${COMPOSE[@]}" start "$app_service"
app=$("${COMPOSE[@]}" ps -q "$app_service")

# 헬스체크는 웹 서버가 뜨면 통과하고 시드는 그 뒤에 들어가므로, 시드 완료 로그까지 기다린다
for _ in $(seq 1 60); do
  if docker logs --since "$started_at" "$app" 2>&1 | grep -q "DemoDataSeeder\] 데모 데이터 생성 완료"; then
    echo "[$(date '+%F %T')] 데모 초기화 완료"
    exit 0
  fi
  sleep 5
done

echo "[$(date '+%F %T')] 5분 안에 시드가 끝나지 않았다" >&2
exit 1
