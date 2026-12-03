/* Purpose: coverage for the staged video demo (docs/plans/demo-video.md, ADR 0067): when ?demo=video is on, the bear's mood,
   what the phone shows, and what the import adds. Run with node --test frontend/test/demo-stage.test.js. No browser, no server.
   Calls: frontend/concentr8-demo-stage.js (pure parts) and frontend/concentr8-demo.js. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const stage = require('../concentr8-demo-stage.js');
const { create } = require('../concentr8-demo.js');

const NOW = 1_000_000;
const session = (kind, status = 'running', extra = {}) => ({ status, index: 0, phases: [{ kind, seconds: 180 }], phaseElapsedMs: 0, phaseStartedAt: NOW - 20_000, ...extra });
const mood = (input) => stage.petMood({ signedIn: true, session: null, blockedAt: 0, now: NOW, ...input });

test('?demo=video switches the staged story on, plain ?demo and normal use do not', () => {
  const store = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
  assert.equal(create('?demo=video', store()).staged(), true);
  assert.equal(create('?demo', store()).staged(), false);
  assert.equal(create('', store()).isDemo(), false);
  const kept = store();
  create('?demo=video', kept);
  assert.equal(create('', kept).staged(), true, 'a reload without the address keeps the tab staged');
});

test('the bear sleeps until sign-in, then follows the session', () => {
  assert.equal(mood({ signedIn: false }), 'sleep');
  assert.equal(mood({}), 'idle');
  assert.equal(mood({ session: session('breathing') }), 'breathe');
  assert.equal(mood({ session: session('focus') }), 'focus');
  assert.equal(mood({ session: session('focus', 'paused') }), 'idle');
  assert.equal(mood({ session: session('focus', 'review') }), 'happy');
});

test('a block makes the bear alarmed for a few seconds, then it goes back', () => {
  assert.equal(mood({ session: session('focus'), blockedAt: NOW - 1000 }), 'alarm');
  assert.equal(mood({ session: session('focus'), blockedAt: NOW - stage.SHOWN_MS - 1 }), 'focus');
});

test('the phone mirrors the session and shows a shield after a block', () => {
  const view = (input) => stage.phoneView({ session: null, task: 'Computer Vision Project', blockedAt: 0, blockedTarget: '', now: NOW, ...input });
  assert.equal(view({}).kind, 'home');
  const running = view({ session: session('focus') });
  assert.deepEqual([running.kind, running.clock], ['session', '02:40']);
  assert.equal(view({ session: session('breathing') }).title, 'Breathing');
  const shield = view({ session: session('focus'), blockedAt: NOW - 500, blockedTarget: 'youtube.com' });
  assert.equal(shield.kind, 'shield');
  assert.match(shield.line, /youtube\.com is blocked/);
  assert.equal(view({ session: session('focus', 'review') }).kind, 'home');
});

test('the import adds three courses and three to-dos with steps and future due dates', () => {
  const plan = stage.importPlan(create('?demo=video', { getItem: () => null, setItem() {} }).todos, '2026-12-02');
  assert.equal(plan.courses.length, 3);
  assert.equal(plan.tasks.length, 3);
  assert.deepEqual(plan.tasks.map((t) => t.due), ['2026-12-05', '2026-12-07', '2026-12-09']);
  assert.ok(plan.tasks.every((t) => t.steps.length === 4 && t.course));
});

test('every import line has a time, and the results add up to what the plan imports', () => {
  assert.ok(stage.IMPORT_LINES.every((l) => l.ms > 0));
  assert.equal(stage.IMPORT_LINES.filter((l) => l.result).map((l) => l.result).join('|'), '3 courses|3 assignments|9 events');
});
