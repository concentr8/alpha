// Purpose: checks that Body Doubling and the Room show Jonas's portrait photos, with the letter as fallback (CON-75).
// Called by: node --test in frontend/. Calls: reads frontend/index.html and lists frontend/people/.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('every person has a photo file', () => {
  for (const id of ['alex', 'sam', 'adam', 'cathy', 'mina']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'people', `${id}.jpg`)), id);
});

test('the photo is shown in the list and in the room', () => {
  assert.match(html, /<span class="avatar">\$\{p\.name\[0\]\}\$\{face\(p\)\}<\/span>/);
  assert.match(html, /camera-initial">\$\{E\(p\.name\[0\]\.toUpperCase\(\)\)\}<\/span>\$\{face\(p\)\}/);
});

test('a missing photo falls back to the letter', () => {
  assert.match(html, /onerror="this\.remove\(\)"/);
});
