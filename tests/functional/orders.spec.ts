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