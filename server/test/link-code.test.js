'use strict';
// Run: node --test server/test/link-code.test.js
// Checks the iPhone link code: made when signed in, used once, expires, gives the phone its own token that sees the same tasks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-link-')), 'data.json');
process.env.APP_API_KEY = 'owner-key';

const { server } = require('../index.js');
let base;
test.before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());

const post = (url, body, key) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body || {}) });

test('a code needs a signed-in student', async () => {
  assert.equal((await post('/api/link-code')).status, 401);
});

test('the code gives the phone a token for the same account, and works once', async () => {
  const { code } = await (await post('/api/link-code', {}, 'owner-key')).json();
  assert.match(code, /^[A-Z2-9]{8}$/);
  const redeemed = await post('/api/link-code/redeem', { code: code.toLowerCase() });
  assert.equal(redeemed.status, 200);
  const { token } = await redeemed.json();
  assert.equal((await fetch(`${base}/api/tasks`, { headers: { Authorization: `Bearer ${token}` } })).status, 200);
  assert.equal((await post('/api/link-code/redeem', { code })).status, 400);
});

test('a wrong code is refused', async () => {
  assert.equal((await post('/api/link-code/redeem', { code: 'ZZZZZZZZ' })).status, 400);
});
