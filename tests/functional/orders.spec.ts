import { test, expect } from '@playwright/test';
import { getAuthHeaders } from '../../src/auth.js';

test('rejects invalid token with 401', async ({ request }) => {
  const res = await request.post('/orders', {
    headers: { Authorization: 'Bearer bad-token' },
    data: { item: 'Mouse', price: 25 },
  });
  expect(res.status()).toBe(401);
});

test('readonly user cannot create an order (403)', async ({ request }) => {
  const res = await request.post('/orders', {
    headers: getAuthHeaders('READONLY_TOKEN'),
    data: { item: 'Keyboard', price: 75 },
  });
  expect(res.status()).toBe(403);
});

test('user B cannot read user A order (BOLA check)', async ({ request }) => {
  const createRes = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Monitor', price: 300 },
  });
  expect(createRes.status()).toBe(201);
  const { orderId } = await createRes.json();

  const readRes = await request.get(`/orders/${orderId}`, {
    headers: getAuthHeaders('USER_B_TOKEN'),
  });
  expect(readRes.status()).toBe(403);
});

test('validates required item and positive price (400)', async ({ request }) => {
  const missingItem = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { price: 50 },
  });
  expect(missingItem.status()).toBe(400);

  const negativePrice = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Desk', price: -10 },
  });
  expect(negativePrice.status()).toBe(400);
});

test('duplicate request with same Idempotency-Key returns same order', async ({ request }) => {
  const key = `idem-${Date.now()}`;

  const first = await request.post('/orders', {
    headers: { ...getAuthHeaders('USER_A_TOKEN'), 'Idempotency-Key': key },
    data: { item: 'Webcam', price: 89 },
  });
  expect(first.status()).toBe(201);
  const firstBody = await first.json();

  const second = await request.post('/orders', {
    headers: { ...getAuthHeaders('USER_A_TOKEN'), 'Idempotency-Key': key },
    data: { item: 'Webcam', price: 89 },
  });
  expect(second.status()).toBe(200);
  const secondBody = await second.json();

  expect(secondBody.orderId).toBe(firstBody.orderId);
});

test('GET /orders supports pagination', async ({ request }) => {
  // Ensure at least 3 orders exist for User A
  for (let i = 1; i <= 3; i++) {
    await request.post('/orders', {
      headers: getAuthHeaders('USER_A_TOKEN'),
      data: { item: `Paginated Item ${i}`, price: 10 * i },
    });
  }

  const res = await request.get('/orders?page=1&limit=2', {
    headers: getAuthHeaders('USER_A_TOKEN'),
  });
  expect(res.status()).toBe(200);
  const body = await res.json();

  expect(body.page).toBe(1);
  expect(body.limit).toBe(2);
  expect(body.items.length).toBe(2);
  expect(body.total).toBeGreaterThanOrEqual(3);
});