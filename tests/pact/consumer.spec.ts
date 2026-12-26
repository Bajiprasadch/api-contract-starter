import { test, expect } from '@playwright/test';
import { getAuthHeaders } from '../../src/auth.js';

test('Consumer contract: GET /orders/:id returns expected fields and types', async ({ request }) => {
  const createRes = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Tablet', price: 499.99 },
  });
  expect(createRes.status()).toBe(201);
  const { orderId } = await createRes.json();

  const res = await request.get(`/orders/${orderId}`, {
    headers: getAuthHeaders('USER_A_TOKEN'),
  });
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body).toMatchObject({
    orderId: expect.any(String),
    ownerId: expect.any(String),
    item: expect.any(String),
    finalTotal: expect.any(Number),
  });
});