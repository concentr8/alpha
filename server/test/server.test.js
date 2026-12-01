'use strict';
// Run: node --test server/test   (no network: the phone provider is replaced by a fake fetch)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'c8-'));
process.env.DATA_FILE = path.join(dir, 'data.json');
process.env.APP_API_KEY = 'owner-key';
process.env.REGISTER_CODE = 'calhacks';
process.env.TELNYX_API_KEY = 'k';
process.env.TELNYX_ACCOUNT_SID = 'acct';
process.env.TELNYX_APP_ID = 'app';
process.env.TELNYX_PHONE_NUMBER = '+15106606154';
process.env.USER_PHONE_NUMBER = '+13412197358';
delete process.env.ANTHROPIC_API_KEY;

const { server, normalizePhone, schedulerTick, data } = require('../index.js');

const calls = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).startsWith('https://api.telnyx.com/')) {
    calls.push(JSON.parse(opts.body));
    return new Response(JSON.stringify({ sid: 'fake-call' }), { status: 200 });
  }
  return realFetch(url, opts);
};

let base;
test.before(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const api = (p, { method = 'GET', key, body } = {}) =>
  fetch(base + p, {
    method,
    headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
const form = (p, fields) =>
  fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields) });

const signup = async (phone, extra = {}) => {
  const r = await api('/api/register', {
    method: 'POST',
    body: { phoneNumber: phone, inviteCode: 'calhacks', consent: true, callTime: '08:00', timezone: 'America/Los_Angeles', ...extra },
  });
  return { status: r.status, ...(await r.json()) };
};

test('phone numbers are normalised', () => {
  assert.equal(normalizePhone('(415) 555-1234'), '+14155551234');
  assert.equal(normalizePhone('1 415 555 1234'), '+14155551234');
  assert.equal(normalizePhone('+49 1512 3456789'), '+4915123456789');
  assert.equal(normalizePhone('hello'), null);
  assert.equal(normalizePhone('12345'), null);
});

test('sign-up needs the invite code and consent', async () => {
  assert.equal((await api('/api/register', { method: 'POST', body: { phoneNumber: '4155551234', inviteCode: 'nope', consent: true } })).status, 403);
  assert.equal((await api('/api/register', { method: 'POST', body: { phoneNumber: '4155551234', inviteCode: 'calhacks', consent: false } })).status, 400);
  assert.equal((await api('/api/register', { method: 'POST', body: { phoneNumber: 'abc', inviteCode: 'calhacks', consent: true } })).status, 400);
});

test('every student has their own tasks, answers and settings', async () => {
  const a = await signup('4155551111');
  const b = await signup('4155552222', { callTime: '09:30' });
  assert.equal(a.status, 200);
  assert.notEqual(a.token, b.token);

  await api('/api/tasks', { method: 'POST', key: a.token, body: { tasks: [{ id: '1', title: 'Project 2', course: 'COMPSCI 188', dueAt: null, url: null }] } });
  await api('/api/tasks', { method: 'POST', key: b.token, body: { tasks: [{ id: '9', title: 'Essay draft', course: 'ENGLISH 1A', dueAt: null, url: null }] } });

  const voiceA = await (await form(`/twilio/voice?u=${a.userId}`, { Direction: 'outbound-api' })).text();
  const voiceB = await (await form(`/twilio/voice?u=${b.userId}`, { Direction: 'outbound-api' })).text();
  assert.match(voiceA, /Project 2/);
  assert.doesNotMatch(voiceA, /Essay draft/);
  assert.match(voiceB, /Essay draft/);
  assert.match(voiceA, new RegExp(`gather\\?u=${a.userId}`));

  await form(`/twilio/gather?u=${a.userId}&step=task&try=0`, { SpeechResult: 'the CS project' });
  await form(`/twilio/gather?u=${a.userId}&step=time&try=0`, { SpeechResult: '9:30 a.m.' });
  const todayA = await (await api('/api/today', { key: a.token })).json();
  const todayB = await (await api('/api/today', { key: b.token })).json();
  assert.equal(todayA.focusTask, 'the CS project');
  assert.equal(todayA.startTime, '9:30 a.m.');
  assert.equal(todayB.focusTask, null);

  const meB = await (await api('/api/me', { key: b.token })).json();
  assert.equal(meB.callTime, '09:30');
  assert.equal(meB.phoneNumber, '+14155552222');
  assert.equal(meB.email, null, 'an account made by phone number has no email');
  data.users[b.userId].email = 'student@example.edu';
  assert.equal((await (await api('/api/me', { key: b.token })).json()).email, 'student@example.edu');
});

test('wrong or missing tokens are refused; the owner key still works', async () => {
  assert.equal((await api('/api/today')).status, 401);
  assert.equal((await api('/api/today', { key: 'wrong' })).status, 401);
  assert.equal((await api('/api/today', { key: 'owner-key' })).status, 200);
  assert.equal((await api('/api/me', { key: 'owner-key' })).status, 200);
});

test('manual calls repeat without re-registration and without a daily limit', async () => {
  const c = await signup('4155553333');
  calls.length = 0;
  assert.equal((await api('/api/call-now', { method: 'POST', key: c.token, body: {} })).status, 200);
  assert.equal(calls[0].To, '+14155553333');
  assert.equal(calls[0].Url.includes(`/twilio/voice?u=${c.userId}`), true);
  for (let i = 0; i < 15; i++) assert.equal((await api('/api/call-now', { method: 'POST', key: c.token, body: {} })).status, 200, `call ${i + 2}`);
});

test('saying "stop" pauses the morning calls; asking for a call again resumes', async () => {
  const d = await signup('4155554444');
  const r = await (await form(`/twilio/gather?u=${d.userId}&step=task&try=0`, { SpeechResult: "please don't call me again" })).text();
  assert.match(r, /won&apos;t call you again/);
  assert.equal((await (await api('/api/me', { key: d.token })).json()).paused, true);
  await api('/api/call-now', { method: 'POST', key: d.token, body: {} });
  assert.equal((await (await api('/api/me', { key: d.token })).json()).paused, false);
});

test('the scheduler calls each student at their own local time, once a day, never paused ones', async () => {
  const hhmm = (tz) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date());
    return `${p.find((x) => x.type === 'hour').value}:${p.find((x) => x.type === 'minute').value}`;
  };
  const now = hhmm('Europe/Berlin');
  const e = await signup('4155555555', { callTime: now, timezone: 'Europe/Berlin' });
  const f = await signup('4155556666', { callTime: now, timezone: 'Europe/Berlin' });
  await api('/api/settings', { method: 'POST', key: f.token, body: { paused: true } });
  // Everyone else from earlier tests is paused, so their own call times (e.g. 8:00 in Berkeley) never make this flaky.
  for (const u of Object.values(data.users)) if (u.id !== e.userId) u.paused = true;
  data.users[e.userId].lastAutoCallDate = null;
  data.users[e.userId].calls = { date: null, count: 0 };
  calls.length = 0;
  assert.equal(schedulerTick(), 1);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].To, '+14155555555');
  assert.equal(schedulerTick(), 0, 'only once a day');

  assert.equal((await api('/api/call-now', { method: 'POST', key: e.token, body: {} })).status, 200, 'manual call still works after the scheduled call');
  assert.equal(schedulerTick(), 0, 'manual calls do not unlock another scheduled call');
  assert.equal((await api('/api/call-now', { method: 'POST', key: e.token, body: {} })).status, 200, 'no daily limit on calls');
});

test('every student has morning, midday and night slots; old records keep their call time as the morning call', async () => {
  const a = await signup('4155557001', { callTime: '07:45' });
  const me = await (await api('/api/me', { key: a.token })).json();
  assert.deepEqual(me.callSlots, {
    morning: { time: '07:45', enabled: true },
    midday: { time: '12:30', enabled: false },
    night: { time: '21:30', enabled: false },
  });

  // An old record on disk has no callSlots at all.
  delete data.users[a.userId].callSlots;
  data.users[a.userId].callTime = '09:10';
  const old = await (await api('/api/me', { key: a.token })).json();
  assert.deepEqual(old.callSlots.morning, { time: '09:10', enabled: true });
  assert.equal(old.callSlots.midday.enabled, false);

  // Older app versions still send callTime: that is the morning time.
  await api('/api/settings', { method: 'POST', key: a.token, body: { callTime: '06:30' } });
  assert.equal((await (await api('/api/me', { key: a.token })).json()).callSlots.morning.time, '06:30');
});

test('slot settings are checked before anything is changed', async () => {
  const a = await signup('4155557002');
  const set = (callSlots) => api('/api/settings', { method: 'POST', key: a.token, body: { callSlots } });
  const bad = [{ evening: { time: '19:00' } }, { midday: { time: '25:00' } }, { night: { enabled: 'yes' } }, { midday: 'now' }, []];
  for (const body of bad) assert.equal((await set(body)).status, 400, JSON.stringify(body));
  // One wrong entry must not apply the right one next to it.
  assert.equal((await set({ midday: { time: '13:00', enabled: true }, night: { time: 'late' } })).status, 400);
  assert.deepEqual((await (await api('/api/me', { key: a.token })).json()).callSlots.midday, { time: '12:30', enabled: false });

  assert.equal((await set({ midday: { time: '13:00', enabled: true }, night: { time: '23:15', enabled: true } })).status, 200);
  const slots = (await (await api('/api/me', { key: a.token })).json()).callSlots;
  assert.deepEqual(slots.midday, { time: '13:00', enabled: true });
  assert.deepEqual(slots.night, { time: '23:15', enabled: true }, 'the night call may be after 21:00');
});

test('midday and night calls fire at their own local time, once a day each', async () => {
  const g = await signup('4155557003', { timezone: 'Europe/Berlin' });
  await api('/api/settings', {
    method: 'POST',
    key: g.token,
    body: { callSlots: { morning: { enabled: false }, midday: { time: '12:30', enabled: true }, night: { time: '22:00', enabled: true } } },
  });
  for (const u of Object.values(data.users)) if (u.id !== g.userId) u.paused = true;
  data.users[g.userId].calls = { date: null, count: 0 };
  calls.length = 0;

  const midday = new Date('2026-11-02T11:30:00Z'); // 12:30 in Berlin (CET)
  const night = new Date('2026-11-02T21:00:00Z'); // 22:00 in Berlin
  assert.equal(schedulerTick(new Date('2026-11-02T08:00:00Z')), 0, 'nothing is due at 09:00');
  assert.equal(schedulerTick(midday), 1);
  assert.equal(schedulerTick(midday), 0, 'midday only once a day');
  assert.equal(schedulerTick(night), 1);
  assert.equal(schedulerTick(night), 0, 'night only once a day');
  assert.equal(schedulerTick(new Date('2026-11-03T11:30:00Z')), 1, 'the next day the midday call is due again');
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(calls.length, 3);
  const kinds = data.users[g.userId].callLog.map((e) => e.kind);
  assert.deepEqual(kinds, ['midday', 'night', 'midday']);
});

test('a stranger who phones our number is told to sign up', async () => {
  const r = await (await form('/twilio/voice', { Direction: 'inbound', From: '+14150000000' })).text();
  assert.match(r, /sign up in the Concentr8 app/);
});

test('students can delete their account', async () => {
  const g = await signup('4155557777');
  assert.equal((await api('/api/me', { method: 'DELETE', key: g.token })).status, 200);
  assert.equal((await api('/api/today', { key: g.token })).status, 401);
});

test('the first version\'s data file becomes the owner', () => {
  const legacy = path.join(dir, 'legacy.json');
  fs.writeFileSync(legacy, JSON.stringify({ tasks: [{ id: 'x', title: 'Old task' }], settings: { phoneNumber: '+13412197358', callTime: '07:45', timezone: 'America/Los_Angeles' }, today: { date: null, focusTask: null, startTime: null } }));
  const { spawnSync } = require('node:child_process');
  const out = spawnSync(process.execPath, ['-e', `process.env.DATA_FILE=${JSON.stringify(legacy)};const s=require(${JSON.stringify(path.join(__dirname, '..', 'index.js'))});console.log(JSON.stringify(s.data.users.owner))`], { encoding: 'utf8' });
  const owner = JSON.parse(out.stdout.trim().split('\n').pop());
  assert.equal(owner.callTime, '07:45');
  assert.equal(owner.tasks[0].title, 'Old task');
});

test('health does not leak secrets or phone numbers', async () => {
  const h = await (await api('/api/health')).json();
  assert.equal(h.ok, true);
  assert.equal(h.signupsOpen, true);
  assert.equal(JSON.stringify(h).includes('+1'), false);
});

test('health says only yes or no about Google sign-in, never the values', async () => {
  const h = await (await api('/api/health')).json();
  assert.equal(h.googleSignin, false, 'the test server has no Google client');
  assert.equal(h.googleEncryptionKey, false);
  assert.equal(JSON.stringify(h).includes('GOCSPX'), false, 'no Google client secret in the health page');
});

test('a student who signed in with Google agrees to calls with the first phone number', async () => {
  const crypto = require('node:crypto');
  const token = 'google-student-token';
  data.users.g1 = { id: 'g1', googleSub: 'sub-g1', email: 'student@example.edu', tokenHash: crypto.createHash('sha256').update(token).digest('hex'), phoneNumber: null, consentAt: null, callTime: '08:00', timezone: 'America/Los_Angeles', tasks: [], today: {}, calls: { date: null, count: 0 } };
  const noConsent = await api('/api/settings', { method: 'POST', key: token, body: { phoneNumber: '+15555550100' } });
  assert.equal(noConsent.status, 400);
  assert.equal(data.users.g1.phoneNumber, null, 'no number is saved without the agreement');
  assert.equal(data.users.g1.consentAt, null);

  const withConsent = await api('/api/settings', { method: 'POST', key: token, body: { phoneNumber: '+15555550100', consent: true } });
  assert.equal(withConsent.status, 200);
  assert.equal(data.users.g1.phoneNumber, '+15555550100');
  assert.ok(data.users.g1.consentAt);

  const later = await api('/api/settings', { method: 'POST', key: token, body: { phoneNumber: '+15555550101' } });
  assert.equal(later.status, 200, 'the agreement is asked once, not for every change');
  delete data.users.g1;
});
