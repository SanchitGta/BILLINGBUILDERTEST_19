const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_PATH = ':memory:';

const { runMigrations } = require('../src/db/migrate');
const { createApp } = require('../src/app');

runMigrations();

function request(server, { method, path, body }) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let json;
          try {
            json = JSON.parse(data);
          } catch {
            json = undefined;
          }
          resolve({ statusCode: res.statusCode, body: data, json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('POST /features creates a feature and GET /features/:featureId retrieves it', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const created = await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'advanced-reports', displayName: 'Advanced Reports', price: 19.99 },
    });

    assert.equal(created.statusCode, 201);
    assert.equal(created.json.featureId, 'advanced-reports');
    assert.equal(created.json.displayName, 'Advanced Reports');
    assert.equal(created.json.price, 19.99);

    const fetched = await request(server, { method: 'GET', path: '/features/advanced-reports' });
    assert.equal(fetched.statusCode, 200);
    assert.deepEqual(fetched.json, created.json);
  } finally {
    server.close();
  }
});

test('POST /features rejects a non-slug featureId', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'Not A Slug', displayName: 'Bad', price: 1 },
    });

    assert.equal(res.statusCode, 400);
    assert.match(res.json.error, /lowercase slug/);
  } finally {
    server.close();
  }
});

test('POST /features rejects a duplicate featureId', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'priority-support', displayName: 'Priority Support', price: 9.99 },
    });

    const dupe = await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'priority-support', displayName: 'Priority Support', price: 9.99 },
    });

    assert.equal(dupe.statusCode, 409);
    assert.match(dupe.json.error, /already in use/);
  } finally {
    server.close();
  }
});

test('POST /features rejects a missing or negative price', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const missing = await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'audit-log', displayName: 'Audit Log' },
    });
    assert.equal(missing.statusCode, 400);

    const negative = await request(server, {
      method: 'POST',
      path: '/features',
      body: { featureId: 'audit-log', displayName: 'Audit Log', price: -5 },
    });
    assert.equal(negative.statusCode, 400);
  } finally {
    server.close();
  }
});

test('GET /features/:featureId returns 404 for an unknown feature', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, { method: 'GET', path: '/features/does-not-exist' });
    assert.equal(res.statusCode, 404);
  } finally {
    server.close();
  }
});

test('GET /admin/features/new renders the config form', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, { method: 'GET', path: '/admin/features/new' });
    assert.equal(res.statusCode, 200);
    assert.match(res.body, /Create Feature/);
    assert.match(res.body, /name="featureId"/);
    assert.match(res.body, /name="displayName"/);
    assert.match(res.body, /name="price"/);
  } finally {
    server.close();
  }
});
