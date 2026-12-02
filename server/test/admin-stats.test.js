'use strict';
// Run: node --test server/test/admin-stats.test.js
// Checks the admin numbers (CON-75): only the accounts in ADMIN_EMAILS see them, and only counts are returned.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-admin-')), 'data.json');
process.env.APP_API_KEY = 'owner-key';
process.env.ADMIN_EMAILS = 'founder@example.com, second@example.com';

const { server, data } = require('../index.js');
let base;
test.before(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  await fetch(`${base}/api/me`, { headers: { Authorization: 'Bearer owner-key' } }); // creates the owner record
});
test.after(() => server.close());

const stats = () => fetch(`${base}/api/admin/stats`, { headers: { Authorization: 'Bearer owner-key' } });

test('a student who is not a founder gets a 403', async () => {
  data.users.owner.email = 'student@example.com';
  assert.equal((await stats()).status, 403);
});

test('a founder gets counts only, and the cost is unknown (null), never 0, and downloads are a number or null', async () => {
  data.users.owner.email = 'Founder@Example.com';
  const res = await stats();
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.downloads === null || typeof body.downloads === 'number');
  assert.equal(body.googleCloudCostUsd, null);
  assert.equal(typeof body.learners, 'number');
  assert.doesNotMatch(JSON.stringify(body), /@|\+1/);
});

test('/api/me tells the app whether to show the admin page', async () => {
  const me = await (await fetch(`${base}/api/me`, { headers: { Authorization: 'Bearer owner-key' } })).json();
  assert.equal(me.isAdmin, true);
});

test('the admin numbers include a 14-day trend and how calls ended, still without names', async () => {
  data.users.owner.email = 'founder@example.com';
  data.users.learner1 = { id: 'learner1', createdAt: new Date().toISOString(), tasks: [], callLog: [{ at: new Date().toISOString(), kind: 'morning', outcome: 'committed', committedAt: new Date().toISOString() }] };
  const body = await (await stats()).json();
  assert.equal(body.trendDays.length, 14);
  assert.equal(body.callsPerDay.at(-1), 1);
  assert.equal(body.commitRatePercent, 100);
  assert.equal(body.callsByKind.morning, 1);
  assert.doesNotMatch(JSON.stringify(body), /@|\+1/);
});

test('platforms are for founders only', async () => {
  data.users.owner.email = 'student@example.com';
  assert.equal((await fetch(`${base}/api/admin/platforms`, { headers: { Authorization: 'Bearer owner-key' } })).status, 403);
  data.users.owner.email = 'founder@example.com';
  const res = await fetch(`${base}/api/admin/platforms`, { headers: { Authorization: 'Bearer owner-key' } });
  assert.equal(res.status, 200);
  assert.ok((await res.json()).platforms.length > 5);
});
