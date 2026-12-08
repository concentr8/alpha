// Purpose: proves a Focus room matches the student with ONE person, and that this person changes every hour, per course and
//          on every new visit, but stays the same while the same page is redrawn (ADR 0071).
// Called by: node --test in frontend/. Calls: frontend/focus-partner.js and reads frontend/index.html.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../focus-partner.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

const HOUR = 3600000;
const at = 1765000000000; // any fixed moment
const pick = (o) => F.pick({ count: 5, place: 0, now: at, views: 0, ...o });

test('the same hour, course and visit keep the same person (a redraw does not swap them)', () => {
  assert.equal(pick({}), pick({}));
  assert.equal(pick({ now: at + 1000 }), pick({ now: at }));
});

test('the next hour, the next visit and another course each bring a different person', () => {
  const now = Math.floor(at / HOUR) * HOUR; // start of an hour, so +HOUR is the next hour
  assert.notEqual(pick({ now: now + HOUR }), pick({ now }));
  assert.notEqual(pick({ views: 1 }), pick({ views: 0 }));
  const courses = [{ name: 'COMPSCI 188' }, { name: 'ECON 1' }];
  assert.notEqual(pick({ place: F.placeOf('COMPSCI 188', courses) }), pick({ place: F.placeOf('ECON 1', courses) }));
  assert.notEqual(pick({ place: F.placeOf('COMPSCI 188', courses) }), pick({ place: F.placeOf('', courses) }));
});

test('a visit in the next hour still brings someone new, and every pick is a real person', () => {
  for (let v = 0; v < 12; v++) {
    const i = pick({ views: v });
    assert.ok(i >= 0 && i < 5);
    assert.notEqual(pick({ views: v + 1, now: at + HOUR }), i);
  }
  assert.equal(F.pick({ count: 0 }), -1);
});

test('a course missing from the list still gets a stable place', () => {
  assert.equal(F.placeOf('RHETOR 10', []), F.placeOf('RHETOR 10', []));
  assert.ok(F.placeOf('RHETOR 10', []) > 0);
});

test('only Courses and Body Doubling count as a Focus room button', () => {
  assert.ok(F.showsFocusRoom('#courses'));
  assert.ok(F.showsFocusRoom('#toolbox/body'));
  assert.ok(!F.showsFocusRoom('#room/alex'));
  assert.ok(!F.showsFocusRoom('#home'));
});

test('views survive a reload and still count when storage is blocked', () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.equal(F.countView(storage), 1);
  assert.equal(F.readViews(storage), 1);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(F.countView(blocked, 4), 5);
});

test('the room shows only the partner and you, and the card names one person', () => {
  assert.match(html, /const peers=\[person,\{id:'you',/);
  assert.match(html, /function directory\(\)\{const p=partner\(\);/);
  assert.match(html, /data-body-join="\$\{p\.id\}"/);
  assert.match(html, /<script src="focus-partner\.js\?v=\d+"><\/script>/);
  assert.match(html, /articul8:navigate',\(\)=>\{if\(!F\.showsFocusRoom\(location\.hash\)\)fresh=true;\}/);
});
