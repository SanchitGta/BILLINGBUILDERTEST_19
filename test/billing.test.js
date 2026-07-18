const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_PATH = ':memory:';

const { runMigrations } = require('../src/db/migrate');
const { createApp } = require('../src/app');
const featureModel = require('../src/models/feature');

runMigrations();

function request(server, { method, path, body, accept }) {
  const { port } = server.address();
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const headers = {};
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (accept) {
      headers['Accept'] = accept;
    }
    const req = http.request(
      { hostname: '127.0.0.1', port, path, method, headers },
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
          resolve({ statusCode: res.statusCode, headers: res.headers, body: data, json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('GET /billing/:featureId/state returns inactive state with display name and price when no subscription exists', async () => {
  featureModel.create({ featureId: 'advanced-reports', displayName: 'Advanced Reports', price: 19.99 });
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'GET',
      path: '/billing/advanced-reports/state',
      accept: 'application/json',
    });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json, {
      featureId: 'advanced-reports',
      displayName: 'Advanced Reports',
      price: 19.99,
      status: 'inactive',
      activatedAt: null,
    });
  } finally {
    server.close();
  }
});

test('GET /billing/:featureId/state renders the inactive HTML page with an Activate button', async () => {
  featureModel.create({ featureId: 'priority-support', displayName: 'Priority Support', price: 9.99 });
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'GET',
      path: '/billing/priority-support/state',
      accept: 'text/html',
    });

    assert.equal(res.statusCode, 200);
    assert.match(res.body, /Priority Support/);
    assert.match(res.body, /Price: 9\.99/);
    assert.match(res.body, /Activate/);
    assert.doesNotMatch(res.body, /Active since/);
  } finally {
    server.close();
  }
});

test('GET /billing/:featureId/state returns 404 for an unknown feature', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'GET',
      path: '/billing/does-not-exist/state',
      accept: 'application/json',
    });
    assert.equal(res.statusCode, 404);
  } finally {
    server.close();
  }
});

test('POST /billing/:featureId/activate creates an active subscription and the page shows Active since on reload', async () => {
  featureModel.create({ featureId: 'audit-log', displayName: 'Audit Log', price: 4.99 });
  const app = createApp();
  const server = app.listen(0);

  try {
    const activate = await request(server, {
      method: 'POST',
      path: '/billing/audit-log/activate',
      accept: 'application/json',
    });

    assert.equal(activate.statusCode, 201);
    assert.equal(activate.json.status, 'active');
    assert.equal(activate.json.featureId, 'audit-log');
    assert.ok(activate.json.activatedAt);

    const reloaded = await request(server, {
      method: 'GET',
      path: '/billing/audit-log/state',
      accept: 'application/json',
    });

    assert.equal(reloaded.statusCode, 200);
    assert.equal(reloaded.json.status, 'active');
    assert.equal(reloaded.json.activatedAt, activate.json.activatedAt);

    const reloadedHtml = await request(server, {
      method: 'GET',
      path: '/billing/audit-log/state',
      accept: 'text/html',
    });

    assert.match(reloadedHtml.body, /Active since/);
    assert.doesNotMatch(reloadedHtml.body, /Activate<\/button>/);
  } finally {
    server.close();
  }
});

test('POST /billing/:featureId/activate redirects back to the state page for HTML clients', async () => {
  featureModel.create({ featureId: 'sso', displayName: 'Single Sign-On', price: 29.99 });
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'POST',
      path: '/billing/sso/activate',
      accept: 'text/html',
    });

    assert.equal(res.statusCode, 303);
    assert.equal(res.headers.location, '/billing/sso/state');
  } finally {
    server.close();
  }
});

test('POST /billing/:featureId/activate is idempotent and does not create a duplicate subscription', async () => {
  featureModel.create({ featureId: 'exports', displayName: 'Data Exports', price: 14.99 });
  const app = createApp();
  const server = app.listen(0);

  try {
    const first = await request(server, {
      method: 'POST',
      path: '/billing/exports/activate',
      accept: 'application/json',
    });
    const second = await request(server, {
      method: 'POST',
      path: '/billing/exports/activate',
      accept: 'application/json',
    });

    assert.equal(first.statusCode, 201);
    assert.equal(second.statusCode, 201);
    assert.equal(first.json.activatedAt, second.json.activatedAt);
  } finally {
    server.close();
  }
});

test('POST /billing/:featureId/activate returns 404 for an unknown feature', async () => {
  const app = createApp();
  const server = app.listen(0);

  try {
    const res = await request(server, {
      method: 'POST',
      path: '/billing/does-not-exist/activate',
      accept: 'application/json',
    });
    assert.equal(res.statusCode, 404);
  } finally {
    server.close();
  }
});
