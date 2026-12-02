// Purpose: checks the device sync module: it is off by default, ignores the picture, and the Settings form offers it only when signed in (CON-81).
// Called by: node --test in frontend/. Calls: reads concentr8-sync.js and index.html.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sync = fs.readFileSync(path.join(__dirname, '..', 'concentr8-sync.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('sync is on only after the student chose it and is signed in', () => {
  assert.match(sync, /read\(FLAG\) === 'on' && Boolean\(link\(\)\)/);
});

test('the profile picture is not uploaded', () => {
  assert.match(sync, /avatar: ''/);
});

test('Settings offers the switch only when signed in, with DE, FR and ES texts', () => {
  assert.match(html, /window\.Concentr8\.isSignedIn\(\)\?'<label class="check-line"><input name="sync"/);
  for (const lang of ['de', 'fr', 'es']) assert.match(fs.readFileSync(path.join(__dirname, '..', 'i18n', `${lang}.js`), 'utf8'), /"Sync my data between my devices"/);
});
