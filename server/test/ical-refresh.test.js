'use strict';
// Purpose: a calendar that was downloaded once is served at once afterwards; the refresh runs in the background (CON-90).
// Run: node --test server/test/ical-refresh.test.js. Calls the Google module with a fake fetch, no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const { createGoogleCalendar } = require('../google-calendar');

const env = { GOOGLE_CLIENT_ID: 'x', GOOGLE_CLIENT_SECRET: 'y', GOOGLE_REDIRECT_URI: 'http://localhost/google/callback', TOKEN_ENCRYPTION_KEY: crypto.randomBytes(32).toString('hex') };
const users = { a: { id: 'a', timezone: 'UTC' } };
const ics = 'BEGIN:VCALENDAR\r\nX-WR-CALNAME:Test\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART:20261102T100000Z\r\nDTEND:20261102T110000Z\r\nSUMMARY:Lecture\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
let clock = Date.now(), downloads = 0;
const fetchImpl = async () => { downloads += 1; return new Response(ics); };
const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const google = createGoogleCalendar({ env, users, save: () => {}, authenticate: () => users.a, send, fetchImpl, now: () => clock });
const server = http.createServer((req, res) => google.handle(req, res, new URL(req.url, 'http://localhost')));
let base;
test.before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());
const call = (path, body) => fetch(base + path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer a', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
const events = () => call('/google/events?from=2026-11-01T00:00:00Z&to=2026-11-08T00:00:00Z').then((r) => r.json());

test('adding a calendar downloads it once, and the first events request reuses that copy', async () => {
  const added = await call('/google/ical', { address: 'https://calendar.google.com/calendar/ical/me%40example.com/private-abc/basic.ics' });
  assert.equal(added.status, 200);
  assert.equal(downloads, 1);
  assert.equal((await events()).events.length, 1);
  assert.equal(downloads, 1);
});

test('after the copy is old, events are served at once and refreshed in the background', async () => {
  clock += 16 * 60000;
  assert.equal((await events()).events.length, 1);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(downloads, 2);
});
