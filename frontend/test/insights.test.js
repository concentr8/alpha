'use strict';
// Run: node --test frontend/test/insights.test.js
// Checks the numbers behind the Report diagrams: breathing, body doubling, time of day, and the next-time suggestion.
const test = require('node:test');
const assert = require('node:assert/strict');
const { insights } = require('../concentr8-insights.js');

const at = (day, hour) => new Date(Date.UTC(2026, 11, day, hour + 8)).getTime(); // 8h = Pacific winter offset
const rec = (day, hour, min, extra) => ({ startedAt: at(day, hour), focusMs: min * 60000, ...extra });

test('nothing to draw without sessions', () => {
  assert.equal(insights([]), null);
  assert.equal(insights([{ startedAt: 1, focusMs: 0 }]), null);
});
test('old sessions without notes only give the time of day', () => {
  const d = insights([rec(1, 9, 20), rec(2, 15, 10)]);
  assert.equal(d.bars.breathing, null);
  assert.equal(d.bars.mode, null);
  assert.equal(d.next, null);
  assert.deepEqual(d.bars.bands.map((b) => b.label), ['Morning', 'Afternoon']);
  assert.equal(d.when, 'morning');
});
test('breathing and body doubling are compared by average minutes', () => {
  const d = insights([
    rec(1, 9, 25, { breathing: true, kind: 'room' }), rec(2, 9, 23, { breathing: true, kind: 'room' }),
    rec(3, 15, 10, { breathing: false, kind: 'focus' }), rec(4, 15, 12, { breathing: false, kind: 'focus' }),
  ]);
  assert.deepEqual(d.bars.breathing.map((b) => b.value), [24, 11]);
  assert.deepEqual(d.bars.mode.map((b) => b.value), [24, 11]);
  assert.equal(d.pattern[0].tone, 'breathing');
  assert.equal(d.pattern[1].tone, 'room');
  assert.equal(d.next.length, 4);
  assert.match(d.sentence, /always helps/);
});
