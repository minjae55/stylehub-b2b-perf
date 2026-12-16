#!/usr/bin/env python3
"""Caddy 접속 로그(deploy/logs/caddy)로 날짜별 방문자 수를 센다.

실행 (서버에서): python3 deploy/visitors.py [일수, 기본 7]
- 방문자: 그날 화면(HTML)을 연 고유 IP 수
- 화면 열기: 주소창 입력·새로고침처럼 서버에서 화면을 받은 횟수 (앱 안 화면 이동은 서버를 거치지 않아 세지 않음)
- API 호출: 로그인한 사용자가 실제로 기능을 쓴 양을 가늠하는 값
봇(user-agent에 bot·crawl·spider 등)과 정적 파일 요청은 뺀다.
앱에 없는 경로(/.git/config, /phpinfo 같은 취약점 스캔)를 요청한 IP는 스캐너로 보고 통째로 뺀다.
결과에는 IP를 남기지 않는다.
"""
import gzip
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

LOG_DIR = Path(__file__).resolve().parent / "logs" / "caddy"
KST = timezone(timedelta(hours=9))
BOT = re.compile(r"bot|crawl|spider|slurp|curl|wget|python|httpclient|monitor|uptime|headless", re.I)
# 프론트 라우트(frontend/src/app/routes.ts)의 첫 경로. 라우트가 늘면 함께 늘린다
APP_SEGMENTS = {
    "", "products", "cart", "checkout", "auth", "preview", "dev-login", "support",
    "restricted-businesses", "supplier-register", "suppliers", "mypage", "settings", "partner",
    "negotiations", "orders", "payment", "admin", "buyer", "seller",
}
STATIC = re.compile(r"\.(js|css|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|map|txt|json|webmanifest)$", re.I)


def read_lines():
    for path in sorted(LOG_DIR.glob("access*.log*")):
        opener = gzip.open if path.suffix == ".gz" else open
        with opener(path, "rt", encoding="utf-8", errors="replace") as f:
            yield from f


def is_static(path):
    return path.startswith(("/assets/", "/images/", "/demo/")) or bool(STATIC.search(path))


def main():
    days = int(sys.argv[1]) if len(sys.argv) > 1 else 7
    since = (datetime.now(KST) - timedelta(days=days - 1)).date()

    visitors = defaultdict(set)
    page_views = Counter()
    api_calls = Counter()
    top_pages = Counter()

    requests = []
    scanners = set()
    for line in read_lines():
        try:
            entry = json.loads(line)
            request = entry["request"]
        except (ValueError, KeyError):
            continue

        day = datetime.fromtimestamp(entry["ts"], KST).date()
        if day < since:
            continue

        agent = " ".join(request.get("headers", {}).get("User-Agent", []))
        if not agent or BOT.search(agent):
            continue

        path = request.get("uri", "").split("?")[0]
        ip = request.get("client_ip") or request.get("remote_ip")
        is_api = path.startswith("/api/")
        if not is_api and not is_static(path) and path.lstrip("/").split("/")[0] not in APP_SEGMENTS:
            scanners.add(ip)
        requests.append((day, ip, path, is_api, entry.get("status", 0)))

    for day, ip, path, is_api, status in requests:
        if ip in scanners:
            continue
        if is_api:
            api_calls[day] += 1
        elif status < 400 and not is_static(path):
            visitors[day].add(ip)
            page_views[day] += 1
            top_pages[path] += 1

    print(f"최근 {days}일 방문 기록 (KST, 봇 제외)")
    print(f"{'날짜':<12}{'방문자':>8}{'화면 열기':>10}{'API 호출':>10}")
    for offset in range(days):
        day = since + timedelta(days=offset)
        print(f"{day.isoformat():<12}{len(visitors[day]):>8}{page_views[day]:>10}{api_calls[day]:>10}")

    all_visitors = set().union(*visitors.values()) if visitors else set()
    print(f"\n기간 전체 고유 방문자: {len(all_visitors)}명 (스캐너로 보고 뺀 IP {len(scanners)}개)")
    if top_pages:
        print("많이 연 화면:")
        for path, count in top_pages.most_common(5):
            print(f"  {path:<30}{count:>6}")


if __name__ == "__main__":
    main()
