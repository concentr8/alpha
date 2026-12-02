'use strict';
// Run: node --test server/test/session.test.js
// Checks the shared focus session: clean input, time-out, and the three routes for one student.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { clean, live } = require('../session.js');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-session-')), 'data.json');
process.env.APP_API_KEY = 'owner-key';
const { server } = require('../index.js');
let base;
test.before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());
const call = (method, body, key = 'owner-key') => fetch(base + '/api/session', { method, headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) }, body: body ? JSON.stringify(body) : undefined });

test('clean refuses bad ids, lengths and far-away start times', () => {
  const now = Date.now();
  assert.equal(clean({ id: 'a b', minutes: 25, startedAt: now }, now), null);
  assert.equal(clean({ id: 'a1', minutes: 0, startedAt: now }, now), null);
  assert.equal(clean({ id: 'a1', minutes: 999, startedAt: now }, now), null);
  assert.equal(clean({ id: 'a1', minutes: 25, startedAt: now + 3_600_000 }, now), null);
  assert.deepEqual(clean({ id: 'a1', minutes: 25.4, startedAt: now, title: 'Read', source: 'phone' }, now), { id: 'a1', title: 'Read', minutes: 25, startedAt: now, source: 'phone' });
});

test('a session is live until its time is over', () => {
  const s = { id: 'a1', title: '', minutes: 1, startedAt: 1000, source: 'web' };
  assert.equal(live(s, 1000 + 59_000), s);
  assert.equal(live(s, 1000 + 60_000), null);
  assert.equal(live(null, 5), null);
});

test('routes need a signed-in student', async () => {
  assert.equal((await call('GET', null, null)).status, 401);
});

test('start, read and end a session', async () => {
  assert.deepEqual(await (await call('GET')).json(), { session: null });
  const body = { id: 'abc123', title: 'Read', minutes: 25, startedAt: Date.now(), source: 'phone' };
  assert.equal((await call('PUT', body)).status, 200);
  assert.equal((await (await call('GET')).json()).session.id, 'abc123');
  assert.equal((await call('PUT', { ...body, minutes: 0 })).status, 400);
  assert.equal((await call('DELETE')).status, 200);
  assert.deepEqual(await (await call('GET')).json(), { session: null });
});
