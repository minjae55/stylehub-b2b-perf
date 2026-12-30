# StyleHub B2B

여성의류 도매·소매 사업자 간 거래를 지원하는 B2B 플랫폼입니다.
팀장으로서 개발·협업 환경 개선과 AI 활용 표준화를 주도했으며, 이후 성능과 안정성을 높이기 위한 개인 고도화를 진행했습니다.

**[서비스 바로가기](https://stylehub-b2b.duckdns.org)**

---

## 핵심 흐름

**소싱 요청 → 공급사 견적 비교 → 조건 협의 → 전자계약 → 결제 → 주문**

- 바이어가 사양과 참고 이미지로 소싱을 요청하면 여러 공급사가 견적을 보냅니다.
- 협의할 때마다 견적이 새 차수로 쌓이고, 1차와 2차의 단가·납기 변동을 한 화면에서 비교합니다.
- 채택한 견적은 양측 손서명 계약서(PDF, 해시 검증)로 이어지고, 결제하면 주문이 만들어집니다.

[▶ 거래 흐름 시연 영상](frontend/public/demo/video/sourcing-flow.mp4)

---

## 성능 개선

| 구분 | 내용 |
|---|---|
| **슬로우 쿼리 개선 · 모니터링 구축** | 대용량 협의 목록 조회 병목을 복합 인덱스·쿼리 최적화로 개선 (p95 **99초 → 0.23초**)<br>Prometheus·Grafana·Slack 알림, traceId로 API·SQL 추적 기반 마련 |
| **동시 부하 대응** | 고부하 환경의 협의 목록 조회 병목을 Grafana·JFR로 진단<br>JDBC·로깅 설정 최적화 및 Redis 캐시 도입으로 개선 (p95 **2.20초 → 0.082초**) |
| **2레벨 캐시 최적화** | 공용 상품 조회 API에 Redis·Caffeine 2레벨 캐시 도입 (p95 **3.35초 → 0.022초**)<br>캐시 미스 시 동일 키 요청 병합으로 Redis·DB 조회를 각 1회로 제한 |

---

## 담당 영역

**거래 흐름 구현**
- '소싱 → 견적 → 계약 → 주문 → 이의제기' B2B 거래 프로세스 설계·구현
- 거래 단계별 요구사항 정의 및 견적·계약 버전 이력을 남기는 DB 설계

**협업 환경 개선**
- 빌드 환경 개선, 화면 설계 효율화 및 DB 설계 공유 방식 개선 (Figma·Gradle·YAML·DBdiagram)

## 기술 스택

| 구분 | 기술 |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Security(JWT), Spring Data JPA, MySQL 8, Redis, Caffeine, Kafka |
| Frontend | React 18, Vite, Tailwind CSS, Zustand, TossPayments SDK |
| 성능·운영 | k6, JFR, Prometheus, Grafana, Docker, Caddy, GitHub Actions, Oracle Cloud |
