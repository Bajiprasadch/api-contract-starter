import { test, expect } from '@playwright/test';
import { getAuthHeaders } from '../../src/auth.js';
import { validateResponse } from '../../src/validator.js';

test('POST /orders [201] matches OpenAPI contract', async ({ request }) => {
  const res = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Laptop', price: 1200 },
  });

  expect(res.status()).toBe(201);
  validateResponse('post', '/orders', res.status(), await res.json());
});

test('POST /orders [401] error matches OpenAPI contract', async ({ request }) => {
  const res = await request.post('/orders', {
    headers: { Authorization: 'Bearer bad-token' },
    data: { item: 'Laptop', price: 1200 },
  });

  expect(res.status()).toBe(401);
  validateResponse('post', '/orders', res.status(), await res.json());
});

test('GET /orders/{orderId} [200] and [404] match OpenAPI contract', async ({ request }) => {
  // 200 OK
  const createRes = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Mouse', price: 25 },
  });
  const { orderId } = await createRes.json();

  const getRes = await request.get(`/orders/${orderId}`, {
    headers: getAuthHeaders('USER_A_TOKEN'),
  });
  expect(getRes.status()).toBe(200);
  validateResponse('get', '/orders/{orderId}', getRes.status(), await getRes.json());

  // 404 Not Found
  const notFoundRes = await request.get('/orders/ORD-999999', {
    headers: getAuthHeaders('USER_A_TOKEN'),
  });
  expect(notFoundRes.status()).toBe(404);
  validateResponse('get', '/orders/{orderId}', notFoundRes.status(), await notFoundRes.json());
});