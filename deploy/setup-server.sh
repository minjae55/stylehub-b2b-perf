#!/usr/bin/env bash
# Oracle Cloud Ubuntu(ARM) 서버를 처음 한 번 준비한다. 여러 번 실행해도 된다.
# 사용: curl -fsSL https://raw.githubusercontent.com/minjae55/stylehub-b2b-perf/main/deploy/setup-server.sh | bash
# 콘솔에서 따로 할 일: VCN 보안 목록(Security List)에 TCP 80, 443 수신 규칙 추가
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/minjae55/stylehub-b2b-perf.git}"
APP_DIR="${APP_DIR:-$HOME/stylehub-b2b-perf}"
SWAP_SIZE="${SWAP_SIZE:-2G}"

step() { echo; echo "==> $*"; }

step "패키지 설치 (Docker, Compose, git)"
sudo apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2 git iptables-persistent
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

step "스왑 ${SWAP_SIZE} 설정 (이미지 빌드 중 메모리 부족 방지)"
if ! sudo swapon --show | grep -q /swapfile; then
  sudo fallocate -l "$SWAP_SIZE" /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

step "서버 방화벽에서 80, 443 포트 열기"
for port in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport "$port" -m state --state NEW -j ACCEPT 2>/dev/null; then
    reject_line=$(sudo iptables -L INPUT --line-numbers -n | awk '$2 == "REJECT" {print $1; exit}')
    if [ -n "$reject_line" ]; then
      sudo iptables -I INPUT "$reject_line" -p tcp --dport "$port" -m state --state NEW -j ACCEPT
    else
      sudo iptables -A INPUT -p tcp --dport "$port" -m state --state NEW -j ACCEPT
    fi
  fi
done
sudo netfilter-persistent save

step "저장소 받기 (${APP_DIR})"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only origin main
else
  git clone "$REPO_URL" "$APP_DIR"
fi

step "환경 변수 파일 준비"
if [ ! -f "$APP_DIR/deploy/.env" ]; then
  cp "$APP_DIR/deploy/env.example" "$APP_DIR/deploy/.env"
  chmod 600 "$APP_DIR/deploy/.env"
  echo "deploy/.env를 만들었다. 값을 채운 뒤 아래 시작 명령을 실행한다."
else
  echo "deploy/.env가 이미 있어 그대로 둔다."
fi

step "서버 시간대를 한국으로 바꾸고 매일 새벽 4시 데모 초기화 crontab 등록"
sudo timedatectl set-timezone Asia/Seoul
sudo systemctl restart cron
CRON_LINE="0 4 * * * $APP_DIR/deploy/reset-demo.sh >> $HOME/reset-demo.log 2>&1"
{ crontab -l 2>/dev/null | grep -v 'reset-demo.sh' || true; echo "$CRON_LINE"; } | crontab -

cat <<EOF

준비 끝. 다음 순서로 진행한다.
1. 다시 로그인한다 (docker 그룹 권한 적용): exit 후 ssh 재접속
2. 값을 채운다: nano $APP_DIR/deploy/.env
3. 시작한다: cd $APP_DIR && docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env pull app && docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d
4. 확인한다: docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env ps
EOF
