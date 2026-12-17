import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

// 토스 장애 때 결제 확정(POST /api/v1/payments/confirm)이 톰캣 스레드를 붙잡아
// 결제와 상관없는 상품 상세 조회(GET /api/products/{id})까지 느려지는지 측정한다. (서킷 브레이커 적용 전후 비교용)
// 앱은 loadtest 프로필 + --loadtest.toss.delay-ms=10000 --loadtest.toss.outcome=UNKNOWN 으로 띄운다.
// 이때 결제 확정은 10초 뒤 409(PAYMENT_013, 결제 확인 중)가 정상이고, 서킷 브레이커가 열리면 503으로 바로 끝나야 한다.
//
// - payment: 초당 PAY_RATE건씩 장바구니 담기 → 주문 생성 → 결제 확정. 응답이 늦어도 요청은 계속 들어오게 arrival-rate로 보낸다
// - browse: 결제와 무관한 상품 상세 조회를 초당 READ_RPS건 고정으로 보낸다
// 로그인은 setup()에서 계정마다 한 번만 하고 측정에서 뺀다. VU마다 다른 계정·옵션을 써서 같은 행에 몰리지 않게 한다.

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const TMP = __ENV.TMP_DIR || '/Users/ming/study/tmp';
const PASSWORD = JSON.parse(open(__ENV.LOGIN_FILE || `${TMP}/login.json`)).password;
const EMAILS = JSON.parse(open(__ENV.USERS_FILE || `${TMP}/buyers.json`));
const OPTIONS = JSON.parse(open(__ENV.OPTIONS_FILE || `${TMP}/order_options.json`));
const PAY_RATE = parseInt(__ENV.PAY_RATE || '30');
const READ_RPS = parseInt(__ENV.READ_RPS || '50');
const DURATION = __ENV.DURATION || '60s';
const PAY_MAX_VUS = Math.min(parseInt(__ENV.PAY_MAX_VUS || '600'), EMAILS.length);
// PAY=off: 결제 없이 상품 상세만 보낸다 (장애 전 워밍업용)
const PAY = __ENV.PAY !== 'off';

const confirmStatus = {
  200: new Counter('confirm_200'),
  409: new Counter('confirm_409'),
  503: new Counter('confirm_503'),
};
const confirmOther = new Counter('confirm_other');

export const options = {
  setupTimeout: '300s',
  scenarios: Object.assign(PAY ? { payment: {
      executor: 'constant-arrival-rate',
      exec: 'payment',
      rate: PAY_RATE,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: Math.min(PAY_RATE * 12, PAY_MAX_VUS),
      maxVUs: PAY_MAX_VUS,
    } } : {}, {
    browse: {
      executor: 'constant-arrival-rate',
      exec: 'browse',
      rate: READ_RPS,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: READ_RPS * 2,
      maxVUs: READ_RPS * 6,
    },
  }),
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  thresholds: Object.assign({
    'http_req_duration{name:product_detail}': ['p(95)<300'],
    'http_req_failed{name:product_detail}': ['rate<0.01'],
  }, PAY ? {
    'http_req_duration{name:payment_confirm}': ['p(95)<1500'],
    confirm_other: ['count==0'],
  } : {}),
};

function login(email) {
  const res = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password: PASSWORD, rememberMe: false }),
    { headers: { 'Content-Type': 'application/json' }, tags: { name: 'login' } }
  );
  if (res.status !== 200) {
    console.error(`${email} 로그인 실패: ${res.status} ${String(res.body).slice(0, 200)}`);
    return null;
  }
  return res.cookies.accessToken[0].value;
}

export function setup() {
  const tokens = [];
  for (let i = 0; i < (PAY ? PAY_MAX_VUS : 1); i++) {
    tokens.push(login(EMAILS[i]));
  }
  const auth = { headers: { Cookie: `accessToken=${tokens[0]}` } };
  const productIds = (http.get(`${BASE_URL}/api/products/new`, auth).json('data') || []).map((p) => p.productId);
  if (productIds.length === 0 || tokens.filter(Boolean).length === 0) {
    throw new Error(`측정 준비 실패: products=${productIds.length}, tokens=${tokens.filter(Boolean).length}`);
  }
  return { tokens, productIds, readToken: tokens[0] };
}

let session = null;

export function payment(data) {
  if (session === null) {
    const token = data.tokens[(__VU - 1) % data.tokens.length];
    if (!token) return;
    const headers = { 'Content-Type': 'application/json', Cookie: `accessToken=${token}` };
    const addresses = http.get(`${BASE_URL}/api/addresses`, { headers, tags: { name: 'address_list' } }).json('data') || [];
    if (addresses.length === 0) {
      console.error(`VU ${__VU}: 배송지 없음`);
      return;
    }
    session = { headers, addressId: addresses[0].addressId };
  }
  const params = (name) => ({ headers: session.headers, tags: { name } });

  const opt = OPTIONS[(__VU * 7 + __ITER) % OPTIONS.length];
  const addRes = http.post(
    `${BASE_URL}/api/carts`,
    JSON.stringify({ productOptionId: opt.optionId, quantity: opt.quantity, cartType: 'NORMAL' }),
    params('cart_add')
  );
  if (!check(addRes, { '장바구니 담기 성공': (r) => r.status === 200 })) {
    console.error(`장바구니 담기 실패: ${addRes.status} ${String(addRes.body).slice(0, 200)}`);
    return;
  }

  const cartItems = (http.get(`${BASE_URL}/api/carts`, params('cart_list')).json('data') || [])
    .filter((item) => item.cartType === 'NORMAL' && item.productOptionId === opt.optionId);

  const orderRes = http.post(
    `${BASE_URL}/api/buyer/orders`,
    JSON.stringify({
      cartItemIds: cartItems.map((item) => item.cartItemId),
      addressId: session.addressId,
      cartType: 'NORMAL',
    }),
    params('order_create')
  );
  if (!check(orderRes, { '주문 생성 성공': (r) => r.status === 200 })) {
    console.error(`주문 생성 실패: ${orderRes.status} ${String(orderRes.body).slice(0, 200)}`);
    return;
  }
  const order = orderRes.json('data');

  // 장애 중 409(결제 확인 중)·503(서킷 열림)은 의도한 응답이라 http_req_failed에 넣지 않는다
  const confirmRes = http.post(
    `${BASE_URL}/api/v1/payments/confirm`,
    JSON.stringify({
      paymentKey: `outage-${__VU}-${__ITER}-${Date.now()}`,
      orderId: order.orderNos[0],
      orderIds: order.orderNos,
      amount: order.totalAmount,
    }),
    { ...params('payment_confirm'), responseCallback: http.expectedStatuses(200, 409, 503) }
  );
  const counter = confirmStatus[confirmRes.status];
  if (counter) {
    counter.add(1);
  } else {
    confirmOther.add(1);
    console.error(`결제 확정 예상 밖 응답: ${confirmRes.status} ${String(confirmRes.body).slice(0, 200)}`);
  }
}

export function browse(data) {
  const productId = data.productIds[Math.floor(Math.random() * data.productIds.length)];
  const res = http.get(`${BASE_URL}/api/products/${productId}`, {
    headers: { Cookie: `accessToken=${data.readToken}` },
    tags: { name: 'product_detail' },
  });
  if (!check(res, { '상품 상세 조회 성공': (r) => r.status === 200 })) {
    console.error(`상품 상세 조회 실패: ${res.status} ${String(res.body).slice(0, 200)}`);
  }
}
