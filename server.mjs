import http from 'node:http';

const USERS = {
  'token-user-a': { id: 'user-a', role: 'user' },
  'token-user-b': { id: 'user-b', role: 'user' },
  'token-readonly': { id: 'user-ro', role: 'readonly' },
};

const orders = new Map();
let nextId = 100;

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  const user = USERS[token];

  if (!user) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  if (req.method === 'POST' && req.url === '/orders') {
    if (user.role === 'readonly') {
      return sendJson(res, 403, { error: 'Forbidden' });
    }
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      const body = JSON.parse(raw || '{}');
      const orderId = `ORD-${++nextId}`;
      const order = {
        orderId,
        ownerId: user.id,
        item: body.item ?? 'unknown',
        finalTotal: Number(body.price ?? 0),
      };
      orders.set(orderId, order);
      return sendJson(res, 201, order);
    });
    return;
  }

  const match = req.url?.match(/^\/orders\/([^/]+)$/);
  if (req.method === 'GET' && match) {
    const order = orders.get(match[1]);
    if (!order) return sendJson(res, 404, { error: 'Not found' });
    if (order.ownerId !== user.id) return sendJson(res, 403, { error: 'Forbidden' });
    return sendJson(res, 200, order);
  }

  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { status: 'ok' });
  }

  return sendJson(res, 404, { error: 'Route not found' });
});

server.listen(3100, () => console.log('Sample Orders API running on http://localhost:3100'));