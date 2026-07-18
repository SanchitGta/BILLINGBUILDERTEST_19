const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.DB_PATH = ':memory:';

const { runMigrations } = require('../src/db/migrate');
const { createApp } = require('../src/app');

runMigrations();

test('GET / boots the app shell with the stubbed auth context', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const { statusCode, body } = await new Promise((resolve, reject) => {
      http
        .get(`http://127.0.0.1:${port}/`, (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        })
        .on('error', reject);
    });

    assert.equal(statusCode, 200);
    assert.match(body, /BillingBuilder/);
    assert.match(body, /Demo User/);
  } finally {
    server.close();
  }
});
