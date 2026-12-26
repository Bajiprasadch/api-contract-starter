import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 5 },  // Ramp up to 5 virtual users
    { duration: '20s', target: 5 },  // Hold 5 users
    { duration: '5s', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],   // Less than 1% errors
    http_req_duration: ['p(95)<300'], // 95% of requests under 300ms
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:3100';
const TOKEN = __ENV.USER_A_TOKEN || 'token-user-a';

export default function () {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${TOKEN}`,
  };

  const payload = JSON.stringify({
    item: 'k6 Load Test Item',
    price: 49,
  });

  const res = http.post(`${BASE_URL}/orders`, payload, { headers });

  check(res, {
    'status is 201': (r) => r.status === 201,
    'has orderId': (r) => r.json('orderId') !== undefined,
  });

  sleep(0.5);
}