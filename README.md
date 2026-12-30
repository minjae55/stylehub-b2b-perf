# StyleHub B2B

여성의류 도매·소매 사업자 간 거래를 지원하는 B2B 플랫폼입니다.

5인 팀 프로젝트에서 팀장을 맡아 서비스 기획, 거래 프로세스 설계·구현 및 개발 환경 개선을 주도했습니다. 프로젝트 종료 후에는 대규모 데이터 환경을 구축하고, 서비스의 성능과 안정성을 높이기 위한 개인 고도화를 진행했습니다.

[**서비스 바로가기**](https://stylehub-b2b.duckdns.org/)

---

## 기술 스택

| 구분 | 기술 |
|---|---|
| Backend | Java 17, Spring Boot 3.5, Spring Security(JWT), Spring Data JPA |
| Database & Messaging | MySQL 8, Redis, Caffeine, Kafka |
| Frontend | React 18, Vite, Tailwind CSS, Zustand, TossPayments SDK |
| Test & Monitoring | k6, JFR, Prometheus, Grafana |
| Infrastructure | Docker, Caddy, GitHub Actions, Oracle Cloud |

---

## 핵심 서비스 흐름

**소싱 요청 → 공급사 견적 비교 → 조건 협의 → 전자계약 → 결제 → 주문**

- 바이어의 상품 사양 및 참고 이미지를 기반으로 소싱 요청 및 공급사 견적 제안
- 견적 차수별 단가·납기·거래 조건 비교 및 협의 이력 관리
- 최종 견적 기반 전자계약 체결 및 계약서 PDF 생성·무결성 검증
- 결제·주문 처리 및 거래 과정에서 발생하는 이의제기 관리

### 거래 흐름 시연 영상
https://github.com/user-attachments/assets/62f4c4c9-6617-496f-98ef-9a3952bc1e2a

---

## 담당 영역

### 서비스 기획 및 개발

- B2B 거래 요구사항 정의 및 핵심 비즈니스 프로세스 설계
- 소싱·견적·협의·계약·주문·이의제기 도메인 설계 및 구현
- 거래 단계별 상태 관리 및 견적·계약 변경 이력 관리 구조 설계

### 개발 및 협업 환경 개선

- 빌드 환경 개선 및 화면·DB 설계 공유 방식 체계화 (Figma·Gradle·YAML·dbdiagram.io)
- 팀 내 AI 활용 방식 표준화 및 개발 생산성 개선 ([Team AI Kit](https://github.com/minjae55/team-ai-kit))

### 개인 프로젝트 고도화

- 대규모 데이터 및 부하 테스트 환경 구축을 통한 시스템 성능 고도화
- 데이터 정합성 확보 및 장애 대응 구조 개선
- 테스트 자동화 및 모니터링 환경 구축

---

## 테스트 및 운영 환경

- 상품 100만 건, 상품 옵션 300만 건, 주문 100만 건 규모의 테스트 데이터 구축
- k6·JFR 기반 부하 테스트 및 시스템 병목 분석
- Prometheus·Grafana·Slack 기반 모니터링 및 장애 알림
- Trace ID 기반 API 요청 및 SQL 추적
- Docker·GitHub Actions 기반 배포 환경 구성

---

## 주요 기술적 개선

| 구분 | 개선 내용 | 주요 성과 |
|---|---|---|
| 대용량 조회 최적화 | 실행 계획 분석 및 인덱스·쿼리 구조 개선 | 조회 시간 **99초 → 0.23초** |
| 동시 부하 대응 | JDBC 및 로깅 설정 최적화, Redis 캐시 적용 | p95 **2.20초 → 0.082초** |
| 2레벨 캐시 | Redis·Caffeine 및 동일 키 요청 병합 | p95 **3.35초 → 0.022초** |
| 동시성 제어 | 원자적 UPDATE를 활용한 재고 차감 | 오버셀 **200% → 0%** |
| 결제 정합성 | 멱등성 보장, 트랜잭션 분리 및 복구 구조 개선 | 동시 승인 호출 **5회 → 1회** |
| 장애 전파 방지 | Circuit Breaker·Bulkhead 적용 및 설정 최적화 | 상품 조회 p95 **53.2초 → 30~44ms** |
| 이벤트 처리 안정성 | Transactional Outbox 기반 이벤트 발행 및 재처리 | Kafka 복구 후 미발행 이벤트 **1,271건 → 0건** |
