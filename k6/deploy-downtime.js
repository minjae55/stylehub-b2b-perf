import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

// 배포하는 동안 사이트가 멈추는지 측정한다. (교체 배포 → 블루-그린 전후 비교용)
// 스크립트를 띄운 뒤 배포 워크플로를 수동 실행하고, 배포가 끝난 뒤에도 잠시 더 보낸다.
// - home: 로그인 없이 홈 HTML. 앱이 없으면 Caddy가 점검 화면(503)을 준다
// - api: 상품 신상품 목록. 로그인은 setup()에서 한 번만 하고 쿠키를 나눠 쓴다 (측정에서 로그인 비용 제외)
// 읽기 요청만 보낸다. 같은 데이터를 반복 조회해도 되는 측정이라 ID를 흩지 않는다.

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const EMAIL = __ENV.EMAIL;
const PASSWORD = __ENV.PASSWORD;
const RATE = parseInt(__ENV.RATE || '5');
const DURATION = __ENV.DURATION || '10m';
const OUT = __ENV.OUT || 'deploy-downtime-summary.json';

const ok = new Counter('resp_ok');
const maintenance = new Counter('resp_503_maintenance');
const badGateway = new Counter('resp_502_504');
const unauthorized = new Counter('resp_401');
const noResponse = new Counter('resp_no_response');
const other = new Counter('resp_other');

export const options = {
  scenarios: {
    home: {
      executor: 'constant-arrival-rate',
      exec: 'home',
      rate: RATE,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: RATE * 2,
      maxVUs: RATE * 10,
    },
    api: {
      executor: 'constant-arrival-rate',
      exec: 'api',
      rate: RATE,
      timeUnit: '1s',
      duration: DURATION,
      preAllocatedVUs: RATE * 2,
      maxVUs: RATE * 10,
    },
  },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    'http_req_failed{name:home}': ['rate<0.01'],
    'http_req_failed{name:api_products_new}': ['rate<0.01'],
    'http_req_duration{name:home}': ['p(99)<60000'],
    'http_req_duration{name:api_products_new}': ['p(99)<60000'],
  },
};

export function setup() {
  if (!EMAIL || !PASSWORD) {
    throw new Error('EMAIL, PASSWORD 환경 변수가 필요합니다');
  }
  const res = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email: EMAIL, password: PASSWORD }), {
    headers: { 'Content-Type': 'application/json' },
  });
  const token = res.cookies.accessToken && res.cookies.accessToken[0].value;
  if (res.status !== 200 || !token) {
    throw new Error(`로그인 실패: ${res.status}`);
  }
  return { token };
}

function record(res, name) {
  const now = new Date().toISOString();
  if (res.status >= 200 && res.status < 300) {
    ok.add(1, { name });
    return;
  }
  if (res.status === 503) {
    maintenance.add(1, { name });
  } else if (res.status === 502 || res.status === 504) {
    badGateway.add(1, { name });
  } else if (res.status === 401) {
    unauthorized.add(1, { name });
  } else if (res.status === 0) {
    noResponse.add(1, { name });
  } else {
    other.add(1, { name });
    console.error(`${name} ${res.status} ${String(res.body).slice(0, 120)}`);
  }
  console.warn(`FAIL ${now} ${name} ${res.status}`);
}

export function home() {
  const res = http.get(`${BASE_URL}/`, { tags: { name: 'home' }, timeout: '10s' });
  check(res, { 'home 200': (r) => r.status === 200 });
  record(res, 'home');
}

export function api(data) {
  const res = http.get(`${BASE_URL}/api/products/new`, {
    tags: { name: 'api_products_new' },
    cookies: { accessToken: data.token },
    timeout: '10s',
  });
  check(res, { 'api 200': (r) => r.status === 200 });
  record(res, 'api_products_new');
}

export function handleSummary(data) {
  const m = data.metrics;
  const count = (key) => (m[key] ? m[key].values.count : 0);
  const trend = (key) => (m[key] ? m[key].values : null);
  const result = {
    conditions: { baseUrl: BASE_URL, ratePerScenario: RATE, duration: DURATION },
    counts: {
      ok: count('resp_ok'),
      maintenance503: count('resp_503_maintenance'),
      badGateway502or504: count('resp_502_504'),
      unauthorized401: count('resp_401'),
      noResponse: count('resp_no_response'),
      other: count('resp_other'),
      dropped: count('dropped_iterations'),
    },
    duration: {
      home: trend('http_req_duration{name:home}'),
      api: trend('http_req_duration{name:api_products_new}'),
      all: trend('http_req_duration'),
    },
    note: '실패 구간 시각은 콘솔의 FAIL 줄(첫 줄과 마지막 줄)로 확인',
  };
  return {
    [OUT]: JSON.stringify(result, null, 2),
    stdout: JSON.stringify(result.counts) + '\n',
  };
}
