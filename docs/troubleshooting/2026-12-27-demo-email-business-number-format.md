# 데모 화면·PDF에 테스트용 이메일과 가짜 사업자번호가 그대로 보임

- 날짜: 2026-12-27 · 커밋: `c51cccd` · 담당: Mingjae
- 위치: 데모 시드 `DemoDataSeeder.saveCompany`·`saveSellers`, `DemoCatalog`, `DemoQuoteService.SELLER_EMAILS`, `frontend/src/pages/auth/DemoLoginButtons.tsx`

## 문제
- 데모 화면과 견적서·계약서 PDF에 `buyer@demo.test`, `seller-monodaily@stylehub-demo.com` 같은 이메일과 `900-01-00001` 같은 사업자번호가 그대로 보였다 (커밋 메시지 기준).
- 이메일에 `demo`·`test`가 들어가고, 사업자번호는 회사 순번을 그대로 끼운 값이라 한눈에 가짜로 보였다.

## 원인
- 사업자번호를 순번으로 만들었다: `String.format("900-%02d-%05d", seq, seq)` (`c51cccd` 이전 `DemoDataSeeder.java`의 `saveCompany`). 앞자리 900과 가운데 자리가 실제 형식(법인 81·86, 개인 01~79)과 맞지 않고, 같은 순번이 반복돼 보였다.
- 판매자 이메일을 세 곳에서 따로 만들었다.
  - 시드: `seq == 0 ? DEMO_SELLER_EMAIL : "seller-" + slug + "@stylehub-demo.com"` (`DemoDataSeeder.java`)
  - 데모 견적 서비스: 같은 규칙을 `Stream.concat`으로 다시 만듦 (`DemoQuoteService.java`의 `SELLER_EMAILS`)
  - 빠른 로그인 버튼: 이메일 문자열을 직접 적음 (`DemoLoginButtons.tsx`)
- 그래서 이메일 형식을 바꾸려면 세 곳을 함께 고쳐야 했고, 형식 자체도 데모 표시(`demo.test`, `stylehub-demo.com`)를 그대로 드러냈다.

## 해결
- 이메일
  - `DemoCatalog.EMAIL_DOMAIN = "stylehub-b2b.duckdns.org"`(데모 사이트 도메인)를 두고, 이름 기반 아이디(`seoyeon.kim` 등)를 붙인다 (`backend/src/main/java/kr/remerge/stylehub/seed/demo/DemoCatalog.java:13-22`). 실제 회사·개인 도메인과 겹치지 않게 하려고 데모 사이트 도메인만 쓴다.
  - 판매자 이메일은 `BrandDef.email()` 한 곳에서 만들고, 시드(`DemoDataSeeder.java:208`)와 `DemoQuoteService.SELLER_EMAILS`가 이것을 쓴다. 빠른 로그인 버튼도 같은 값으로 맞췄다.
- 사업자번호
  - `DemoDataSeeder.businessNumber(seq, companyName)`를 추가했다 (`backend/src/main/java/kr/remerge/stylehub/seed/demo/DemoDataSeeder.java:270-275`).
  - `(주)`로 시작하면 가운데 자리를 81·86, 아니면 10~69로 만든다. 앞·뒷자리는 회사마다 다르게 만든다.
  - 실제 번호와 겹치지 않도록 검증 숫자(끝자리)는 일부러 맞추지 않는다.

## 근거
- 커밋: `c51cccd fix: 데모 계정 이메일과 회사 사업자번호를 실제 형식으로 변경`
- 테스트 (`backend/src/test/java/kr/remerge/stylehub/seed/demo/DemoRealisticDataTest.java`)
  - `회사마다_서로_다른_실제_형식의_사업자번호가_있다`: 사업자번호에 중복이 없고, 형식이 `[1-8]\d{2}-\d{2}-\d{5}`이며, 법인은 가운데 자리가 81·86인지 확인
  - `계정_이메일에_데모_표시가_없고_서로_다르다`: 이메일에 중복이 없고, 모두 `EMAIL_DOMAIN`으로 끝나며, `demo`·`test`가 들어가지 않고, 첫 브랜드 이메일이 `DEMO_SELLER_EMAIL`과 같은지 확인
  - 실행 결과(고치기 전 실패, 고친 뒤 통과)는 이 기록에 없음 — 확인 필요
- `DemoQuoteServiceTest`는 하드코딩 이메일 대신 `BrandDef.email()`을 쓰도록 바뀜
- 운영 중인 데모 사이트 DB에 이미 들어간 기존 계정·회사 값이 다시 시드됐는지는 확인 필요

## 배운 점
- 화면이나 문서(PDF)에 그대로 찍히는 시드 값은 형식 테스트(실제 형식 정규식, `demo`·`test` 금지, 중복 금지)로 막는다.
- 같은 계정 값을 여러 곳(시드·서비스·프론트 버튼)에서 쓰면 한 곳(`BrandDef.email()`)에서 만들고 나머지는 참조한다. 프론트 버튼은 아직 문자열을 직접 적고 있어서 백엔드 값이 바뀌면 함께 고쳐야 한다.
