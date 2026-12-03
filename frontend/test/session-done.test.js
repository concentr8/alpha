'use strict';
// Run: node --test frontend/test/session-done.test.js
// Checks when the "Great, your study today" screen shows and what it says.
const test = require('node:test');
const assert = require('node:assert/strict');
const { kindsOf, summaryLine, worthCelebrating } = require('../concentr8-session-done.js');

const session = { status: 'review', focusMs: 25 * 60000, phases: [{ kind: 'breathing' }, { kind: 'focus' }] };

test('only finished sessions of at least a minute are celebrated', () => {
  assert.equal(worthCelebrating(session), true);
  assert.equal(worthCelebrating({ ...session, focusMs: 30000 }), false);
  assert.equal(worthCelebrating({ ...session, status: 'running' }), false);
  assert.equal(worthCelebrating(null), false);
});
test('the note says if the student breathed and was in a room', () => {
  assert.deepEqual(kindsOf(session, '#room/abc'), { breathing: true, kind: 'room' });
  assert.deepEqual(kindsOf({ phases: [{ kind: 'focus' }] }, ''), { breathing: false, kind: 'focus' });
});
test('the summary line only names what happened', () => {
  assert.equal(summaryLine(session, 3), '25 minutes focused · 1 breathing exercise · 3 steps done');
  assert.equal(summaryLine({ focusMs: 60000, phases: [] }, 0), '1 minute focused');
});
