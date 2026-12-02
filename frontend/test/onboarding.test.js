/* Purpose: proves which first-start step shows when (frontend/onboarding.js, ADR 0048) and which calendar is picked after
   connecting. Run with node --test frontend/test/onboarding.test.js. Loads only the pure functions; no page, no server. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nextStep, pickCalendar } = require('../onboarding.js');

const newStudent = { signedIn: true, demo: false, done: {}, calendar: 'disconnected' };

test('a new student gets the calendar step first', () => {
  assert.equal(nextStep(newStudent), 'calendar');
});

test('after the calendar step (connected or "Not now") nothing more is asked', () => {
  assert.equal(nextStep({ ...newStudent, done: { calendar: 'connected' } }), null);
  assert.equal(nextStep({ ...newStudent, done: { calendar: 'skipped' } }), null);
});

test('a calendar that is already connected skips step 2', () => {
  assert.equal(nextStep({ ...newStudent, calendar: 'connected' }), null);
});

test('no Google on the server or no answer: step 2 is skipped this time', () => {
  assert.equal(nextStep({ ...newStudent, calendar: 'unconfigured' }), null);
  assert.equal(nextStep({ ...newStudent, calendar: 'unknown' }), null);
});

test('a skipped calendar step is not asked again', () => {
  assert.equal(nextStep({ ...newStudent, done: { calendar: 'skipped' } }), null);
});

test('nothing is asked twice: a finished step is never asked again', () => {
  assert.equal(nextStep({ ...newStudent, done: { calendar: 'skipped' } }), null);
});

test('signed out or in demo mode: no step', () => {
  assert.equal(nextStep({ ...newStudent, signedIn: false }), null);
  assert.equal(nextStep({ ...newStudent, demo: true }), null);
});

test('picks the main calendar (its id is the account email), otherwise the first', () => {
  const calendars = [{ id: 'classes', name: 'Classes' }, { id: 'Maya@Example.edu', name: 'Maya' }];
  assert.equal(pickCalendar(calendars, 'maya@example.edu'), 'Maya@Example.edu');
  assert.equal(pickCalendar(calendars, 'someone@else.edu'), 'classes');
  assert.equal(pickCalendar(calendars, ''), 'classes');
  assert.equal(pickCalendar([], 'maya@example.edu'), null);
  assert.equal(pickCalendar(undefined, 'maya@example.edu'), null);
});
