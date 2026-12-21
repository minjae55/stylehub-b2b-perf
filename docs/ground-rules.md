# 📌 팀 프로젝트 그라운드 룰 (Ground Rules)

팀원 간 일관된 개발 스타일과 원활한 협업을 위해 아래 규칙을 준수합니다.

---

## 1. 🏷️ 명명 규칙 (Naming Convention)

### Backend (Java)
- **camelCase** 사용
- 예시:
  ```java
  productName
  createdAt
  orderStatus
  ```

### Database (DB)
- **snake_case** 사용
- 예시:
  ```sql
  product_name
  created_at
  order_status
  ```

---

## 2. 🌐 URL 및 라우팅 구조

### Backend API
- 모든 API 경로는 **`/api`** 로 시작
- 예시:
  ```text
  /api/products
  /api/orders
  /api/cart
  ```

### Frontend Routing
- 일반 사용자 화면 경로는 **`/`** 로 시작
- 예시:
  ```text
  /products
  /orders
  /cart
  ```

---

## 3. 🏗️ 프로젝트 아키텍처 및 패키지 구조

### 기본 구조
- 패키지는 **도메인 기반 (Domain-driven)** 으로 구성

예시:

```text
domain/
 ├─ user/
 ├─ product/
 ├─ order/
 ├─ quote/
```

### 공통(Global) 요소 분리
다음과 같은 공통 요소는 도메인 밖에서 관리

- Exception Handler
- Security
- Config
- Util
- Constants

예시:

```text
global/
 ├─ config/
 ├─ security/
 ├─ exception/
 └─ util/
```

---

## 4. 🤝 팀 협업 및 소통 규칙

### 공용 변경 사항 공유 필수
다음 항목 변경 시 **반드시 카카오톡 단톡방에 공유 후 반영**

- 공용 DB Schema 변경
- 공통 코드 수정
- API 스펙 변경
- 공통 Enum 변경

예시 공유 방식:

```text
[공유]
- orders 테이블 status 컬럼 추가
- enum ORDER_STATUS에 CANCELED 추가
- backend pull 받아주세요
```

---

## 5. 🌱 Git 협업 규칙

### Commit Message Convention

```text
feat     : 기능 추가
fix      : 버그 수정
refactor : 리팩토링
docs     : 문서 수정
style    : 포맷팅
chore    : 기타 설정
```

예시:

```bash
feat: 장바구니 상품 추가 API 구현
fix: 주문 상태 enum 매핑 오류 수정
docs: ground rules 문서 추가
```

---

## 6. ⚠️ 기타

- main 브랜치 직접 push 지양
- PR 또는 팀원 공유 후 merge

---

## 7. 🧭 설계 원칙

새로 만들거나 고치는 코드에 적용한다. 원칙을 이유로 관련 없는 코드를 한꺼번에 바꾸지 않는다.

### 1) 상태 변경은 엔티티 메서드로 (DDD)
- `setStatus` 같은 setter로 상태를 바꾸지 않는다
- 엔티티 메서드가 "어느 상태에서만 바뀔 수 있는지"를 스스로 검사한다

```java
public void ship() {
    if (this.status != OrderStatus.PREPARING) {
        throw new IllegalStateException("배송 준비 중인 주문만 출고할 수 있습니다.");
    }
    this.status = OrderStatus.SHIPPED;
    this.shippedAt = LocalDateTime.now();
}
```

### 2) 서비스는 흐름만 조율한다 (DDD, SRP)
- 서비스는 "조회 → 엔티티에 시키기 → 저장 → 외부 호출" 순서만 맡는다
- `getStatus()`로 비교해 규칙을 판단하는 코드는 엔티티 메서드로 옮긴다

### 3) 서비스가 뚱뚱해지면 나눈다 (SRP)
다음 중 하나에 해당하면 나누는 것을 검토한다
- 생성자 의존성이 7개 이상
- 한 서비스가 서로 다른 사용자 흐름(구매자·판매자·관리자)을 함께 다룸

### 4) 외부 연동은 인터페이스 뒤에 둔다 (DIP, OCP)
- 대상: 토스 결제, 배송 조회, OCR, 국세청(NTS), 이미지 업로드, 이메일
- 서비스는 인터페이스(포트)에만 의존하고, 실제 연동은 구현체(어댑터)가 맡는다
- 테스트·장애 주입용 가짜 구현은 실제 클래스를 상속하지 않고 인터페이스를 구현한다

### 5) 트랜잭션 안에서 외부 API를 호출하지 않는다
- DB 커넥션을 쥔 채 외부 응답을 기다리면, 외부 지연이 커넥션 풀 고갈로 번진다
- 외부 호출은 트랜잭션 밖에서 하고, 결과 저장만 트랜잭션으로 묶는다

### 6) 엔티티를 API 응답으로 직접 반환하지 않는다
- 컨트롤러는 항상 DTO로 바꿔서 응답한다
- 공용 DB 데이터 삭제/DDL 변경 시 반드시 공유
### 7) 배포 중에는 옛 버전과 새 버전이 같은 DB를 함께 쓴다
- 무중단 배포에서는 새 앱이 뜬 뒤에 옛 앱을 내리므로, 잠깐 두 버전이 같은 DB에 붙는다
- 컬럼·테이블은 추가만 먼저 배포하고, 삭제·이름 변경은 옛 버전이 더는 쓰지 않는 다음 배포에서 한다
- 새 컬럼은 null을 허용하거나 기본값을 둔다 (옛 버전은 그 컬럼을 채우지 않는다)
- 스케줄러는 `@SchedulerLock`을 붙여 두 앱 중 한 곳에서만 돌게 한다
