/* AI-GENERATED: no wireframe needed, tests only (ADR 0068).
   Purpose: tests the pure parts of the staged video demo: the switch, the import plan, the seeded week, the Report insights, the call script.
   Called by: npm test in server/. Calls: frontend/concentr8-demo.js and frontend/concentr8-demo-stage.js. */
const test = require('node:test');
const assert = require('node:assert/strict');
const demoModule = require('../concentr8-demo.js');
const stage = require('../concentr8-demo-stage.js');

const store = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = v; } }; };

test('the staged story only starts with ?demo=video, and a reload stays in it', () => {
  const storage = store();
  assert.equal(demoModule.create('?demo', store()).staged(), false);
  assert.equal(demoModule.create('?demo=video', storage).staged(), true);
  assert.equal(demoModule.create('', storage).staged(), true);
});

test('the two chat lines of the video get their fixed answers', () => {
  const d = demoModule.create('?demo=video', store());
  const ask = d.reply([{ role: 'user', text: stage.FIRST_LINE }], '2026-12-03');
  assert.match(ask.reply, /ten minutes/);
  assert.deepEqual(ask.actions, []);
  assert.match(d.reply([{ role: 'user', text: stage.SECOND_LINE }], '2026-12-03').reply, /Starting now/);
  assert.equal(demoModule.create('?demo', store()).reply([{ role: 'user', text: stage.FIRST_LINE }], '2026-12-03'), null);
});

test('the import plan puts due dates relative to today', () => {
  const plan = stage.importPlan(demoModule.TODOS, '2026-12-03');
  assert.equal(plan.tasks.length, 9);
  assert.equal(plan.tasks[0].due, '2026-12-06');
  assert.equal(plan.courses.length, 6);
  // The Computer Vision project stays the first one due, so the story still starts there.
  assert.ok(plan.tasks.slice(1).every((t) => t.due > plan.tasks[0].due));
  assert.ok(plan.tasks.every((t) => plan.courses.some((c) => c.name === t.course)));
});

test('the seeded week is fixed and ends yesterday', () => {
  const week = stage.seedSessions('2026-12-03');
  assert.equal(week.length, 6);
  assert.deepEqual(week.map((r) => r.focusMs / 60000), [24, 9, 27, 8, 22, 12]);
  assert.ok(week.every((r) => r.finishedAt > r.startedAt));
  assert.ok(week[5].startedAt < Date.parse('2026-12-03T00:00:00-08:00'));
});

test('the insights are numbers and box chains that match the sessions', () => {
  const d = stage.insights(stage.seedSessions('2026-12-03'));
  assert.deepEqual(d.bars.breathing.map((b) => b.value), [24, 10]);
  assert.deepEqual(d.bars.mode.map((b) => b.value), [25, 13]);
  assert.deepEqual(d.bars.bands.map((b) => b.label), ['Morning', 'Afternoon', 'Evening']);
  assert.equal(d.when, 'morning');
  assert.deepEqual(d.pattern.map((s) => s.tone), ['breathing', 'room', 'break']);
  assert.equal(d.next.length, 4);
  assert.match(d.sentence, /take a breath/);
});

test('the call script ends with the room and has both voices', () => {
  assert.ok(stage.CALL_SCRIPT.some((l) => l.who === 'you'));
  assert.match(stage.CALL_SCRIPT[stage.CALL_SCRIPT.length - 1].text, /room/);
  assert.match(stage.CALL_SCRIPT.map((l) => l.text).join(' '), /body doubling/);
});

test('clock formats mm:ss', () => {
  assert.equal(stage.clock(75000), '01:15');
  assert.equal(stage.ROOM_SECONDS, 20); // the focus room of the demo lasts 20 s, not 1:15 (Jonas, 2026-12-07)
  assert.equal(stage.clock(-5), '00:00');
});
