'use strict';
// Run: node --test frontend/test/breathing.test.js
// Checks the breath counter of the breathing circle: 10 breaths in 60 seconds, in and out every 3 seconds.
const test = require('node:test');
const assert = require('node:assert/strict');
const { breathState } = require('../concentr8-breathing.js');

test('a 60 second phase has ten breaths', () => {
  assert.equal(breathState(0, 60000).left, 10);
  assert.equal(breathState(0, 60000).label, '10 breaths left');
});
test('breathe in for 3 seconds, then out for 3', () => {
  assert.equal(breathState(1000, 60000).word, 'Breathe in');
  assert.equal(breathState(4000, 60000).word, 'Breathe out');
});
test('the count goes down once per breath and ends on the last breath', () => {
  assert.equal(breathState(6000, 60000).left, 9);
  assert.equal(breathState(54000, 60000).label, 'Last breath');
  assert.equal(breathState(90000, 60000).left, 0);
});
