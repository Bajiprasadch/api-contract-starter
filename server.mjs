import http from 'node:http';

const USERS = {
  'token-user-a': { id: 'user-a', role: 'user' },
  'token-user-b': { id: 'user-b', role: 'user' },
  'token-readonly': { id: 'user-ro', role: 'readonly' },
};

const orders = new Map();
const idempotencyStore = new Map();
let nextId = 100;

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost:3100');

  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  const user = USERS[token];

  if (!user) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  // POST /orders (with validation & idempotency)
  if (req.method === 'POST' && url.pathname === '/orders') {
    if (user.role === 'readonly') {
      return sendJson(res, 403, { error: 'Forbidden' });
    }

    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      const idemKey = req.headers['idempotency-key'];
      if (idemKey && idempotencyStore.has(idemKey)) {
        return sendJson(res, 200, idempotencyStore.get(idemKey));
      }

      let body = {};
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON body' });
      }

      // Input validation
      if (!body.item || typeof body.item !== 'string' || body.item.trim() === '') {
        return sendJson(res, 400, { error: 'item is required and must be a non-empty string' });
      }
      if (typeof body.price !== 'number' || body.price <= 0) {
        return sendJson(res, 400, { error: 'price must be a positive number' });
      }

      const orderId = `ORD-${++nextId}`;
      const order = {
        orderId,
        ownerId: user.id,
        item: body.item.trim(),
        finalTotal: body.price,
      };
      orders.set(orderId, order);
      if (idemKey) idempotencyStore.set(idemKey, order);

      return sendJson(res, 201, order);
    });
    return;
  }

  // GET /orders?page=1&limit=2 (pagination)
  if (req.method === 'GET' && url.pathname === '/orders') {
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit') || 10)));
    const userOrders = Array.from(orders.values()).filter((o) => o.ownerId === user.id);
    const start = (page - 1) * limit;
    const items = userOrders.slice(start, start + limit);

    return sendJson(res, 200, {
      page,
      limit,
      total: userOrders.length,
      items,
    });
  }

  // GET /orders/:id
  const match = url.pathname.match(/^\/orders\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    const order = orders.get(match[1]);
    if (!order) return sendJson(res, 404, { error: 'Not found' });
    if (order.ownerId !== user.id) return sendJson(res, 403, { error: 'Forbidden' });
    return sendJson(res, 200, order);
  }

  return sendJson(res, 404, { error: 'Route not found' });
});

server.listen(3100, () => console.log('Sample Orders API running on http://localhost:3100'));