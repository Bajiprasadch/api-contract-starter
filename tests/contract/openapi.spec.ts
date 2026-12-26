import { test, expect } from '@playwright/test';
import { getAuthHeaders } from '../../src/auth.js';
import { validateSchema } from '../../src/validator.js';

test('POST /orders matches OpenAPI Order schema', async ({ request }) => {
  const res = await request.post('/orders', {
    headers: getAuthHeaders('USER_A_TOKEN'),
    data: { item: 'Laptop', price: 1200 },
  });

  expect(res.status()).toBe(201);
  const body = await res.json();
  validateSchema('Order', body);
});