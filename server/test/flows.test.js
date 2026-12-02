'use strict';
// Run: node --test server/test/flows.test.js
// Checks study events are cleaned and capped, and the suggested flow follows what worked for the student.
const test = require('node:test');
const assert = require('node:assert/strict');
const flows = require('../flows');
const { addEvents, cleanEvent, suggestFlow, MAX_EVENTS } = flows;

const ev = (over = {}) => ({ id: Math.random().toString(36).slice(2), finishedAt: Date.now(), focusMs: 25 * 60000, tools: ['timer'], helpful: null, startHour: 9, ...over });

test('events with nonsense numbers or unknown tools are cleaned or dropped', () => {
  assert.equal(cleanEvent({ finishedAt: 'x', focusMs: 1 }), null);
  assert.equal(cleanEvent({ finishedAt: 1, focusMs: -5 }), null);
  assert.deepEqual(cleanEvent({ id: 'a', finishedAt: 1, focusMs: 60000, tools: ['timer', 'hack', 'timer'] }).tools, ['timer']);
});
test('the same event id is stored once and only the newest events are kept', () => {
  const one = ev({ id: 'same' });
  assert.equal(addEvents(addEvents([], [one]), [one]).length, 1);
  const many = Array.from({ length: MAX_EVENTS + 20 }, (_, i) => ev({ id: `e${i}`, finishedAt: i }));
  assert.equal(addEvents([], many.slice(0, 50)).length, 50);
  let list = [];
  for (let i = 0; i < many.length; i += 50) list = addEvents(list, many.slice(i, i + 50));
  assert.equal(list.length, MAX_EVENTS);
});
test('with too few sessions the default flow is returned and says it is not learned yet', () => {
  const flow = suggestFlow([ev(), ev()]);
  assert.equal(flow.learned, false);
  assert.deepEqual(flow.steps.map((s) => s.tool), ['breathing', 'timer']);
});
test('the tools that were helpful win, with the usual length and best hour', () => {
  const events = [
    ...Array.from({ length: 4 }, () => ev({ tools: ['body', 'timer'], helpful: true, focusMs: 45 * 60000, startHour: 14 })),
    ...Array.from({ length: 3 }, () => ev({ tools: ['music', 'timer'], helpful: false, focusMs: 20 * 60000, startHour: 9 })),
  ];
  const flow = suggestFlow(events);
  assert.equal(flow.learned, true);
  assert.deepEqual(flow.tools, ['body', 'timer']);
  assert.equal(flow.minutes, 45);
  assert.equal(flow.bestHour, 14);
  assert.match(flow.reason, /7 sessions/);
});
test('breathing comes first as a one-minute step, then the timer with the other tools', () => {
  const events = Array.from({ length: 3 }, () => ev({ tools: ['breathing', 'timer', 'body'], helpful: true }));
  const steps = suggestFlow(events).steps;
  assert.deepEqual(steps[0], { tool: 'breathing', minutes: 1 });
  assert.deepEqual(steps[1].with, ['body']);
});
test('very short sessions do not count', () => {
  assert.equal(suggestFlow(Array.from({ length: 5 }, () => ev({ focusMs: 60000 }))).learned, false);
});

// Route checks: events are stored per student, and the flow comes back from the server.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
test('the server stores study events and suggests a flow', async () => {
  process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-flow-')), 'data.json');
  process.env.APP_API_KEY = 'owner-key';
  const { server } = require('../index.js');
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const headers = { Authorization: 'Bearer owner-key', 'Content-Type': 'application/json' };
  const events = Array.from({ length: 3 }, (_, i) => ({ id: `s${i}`, finishedAt: Date.now() + i, focusMs: 30 * 60000, tools: ['timer', 'body'], helpful: true, startHour: 10 }));
  const post = await fetch(`${base}/api/study-events`, { method: 'POST', headers, body: JSON.stringify({ events }) });
  assert.equal((await post.json()).stored, 3);
  const flow = await (await fetch(`${base}/api/flow`, { headers })).json();
  assert.equal(flow.learned, true);
  assert.equal((await fetch(`${base}/api/study-events`, { method: 'DELETE', headers })).status, 200);
  assert.equal((await (await fetch(`${base}/api/flow`, { headers })).json()).learned, false);
  server.close();
});

test('flowFacts summarises what worked without any text of the student', () => {
  const events = [1, 2, 3].map((i) => flows.cleanEvent({ id: `e${i}`, finishedAt: i, focusMs: 25 * 60000, tools: ['breathing', 'timer'], helpful: i !== 2 }));
  assert.deepEqual(flows.flowFacts(events), { sessions: 3, routines: [{ tools: 'breathing+timer', sessions: 3, helpfulOfRated: '2/3', averageMinutes: 25 }] });
});
