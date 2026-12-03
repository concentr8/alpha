'use strict';
// Run: node --test frontend/test/session-sync.test.js
// Checks the rules of the shared focus session on the web side: when to send, follow and end.
const test = require('node:test');
const assert = require('node:assert/strict');
const { decide, minutesLeft, sessionMinutes } = require('../concentr8-session.js');

const mine = { id: 'm1', running: true };
const theirs = { id: 'p1', minutes: 25, startedAt: 0 };

test('a new local session is sent to the server', () => {
  assert.equal(decide(mine, null, null, null).do, 'push');
});
test('a session from the phone starts a timer here', () => {
  assert.equal(decide(null, theirs, null, null).do, 'follow');
});
test('a session ended here does not restart from the server answer', () => {
  assert.equal(decide(null, theirs, null, 'p1').do, 'nothing');
});
test('when the server session is gone, the local session that came from it ends', () => {
  assert.equal(decide(mine, null, 'm1', null).do, 'end-local');
});
test('nothing changes while both agree', () => {
  assert.equal(decide(mine, { id: 'm1' }, 'm1', null).do, 'nothing');
});
test('minutes left are rounded up and at least one', () => {
  assert.equal(minutesLeft(theirs, 60_000), 24);
  assert.equal(minutesLeft(theirs, 25 * 60_000 - 5_000), 1);
});

test('the shared length counts breathing and focus, so the phone ends together with the Mac', () => {
  assert.equal(sessionMinutes([{ kind: 'breathing', seconds: 60 }, { kind: 'focus', seconds: 180 }]), 4);
  assert.equal(sessionMinutes([{ kind: 'checklist', seconds: 0 }, { kind: 'focus', seconds: 1500 }]), 25);
  assert.equal(sessionMinutes([]), 0);
});
