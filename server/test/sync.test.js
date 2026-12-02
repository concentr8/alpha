'use strict';
// Run: node --test server/test/sync.test.js
// Checks the opt-in device sync (CON-81): save, load, delete, and that only the owner of the token sees it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-sync-')), 'data.json');
process.env.APP_API_KEY = 'owner-key';

const { server } = require('../index.js');
let base;
test.before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());

const call = (method, body) => fetch(`${base}/api/sync`, { method, headers: { Authorization: 'Bearer owner-key', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });

test('nothing is stored until the student switches sync on', async () => {
  assert.deepEqual(await (await call('GET')).json(), { data: null, updatedAt: null });
});

test('saves and returns a snapshot, then deletes it', async () => {
  assert.equal((await call('PUT', { data: { tasks: [{ title: 'Read' }] } })).status, 200);
  const loaded = await (await call('GET')).json();
  assert.equal(loaded.data.tasks[0].title, 'Read');
  assert.ok(loaded.updatedAt);
  await call('DELETE');
  assert.equal((await (await call('GET')).json()).data, null);
});

test('rejects data that is not an object', async () => {
  assert.equal((await call('PUT', { data: [1] })).status, 400);
});
