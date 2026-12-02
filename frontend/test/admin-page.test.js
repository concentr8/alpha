// Purpose: checks the admin page (CON-75) is only offered to admins and shows counts, with "not measured yet" for unknowns.
// Called by: node --test in frontend/. Calls: reads frontend/index.html and concentr8-server.js only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').join(__dirname, '..');
const html = fs.readFileSync(require('node:path').join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(require('node:path').join(dir, 'concentr8-server.js'), 'utf8');

test('the Admin entry and page only exist for admins', () => {
  assert.match(html, /path==='admin'&&window\.Concentr8\.isAdmin\(\)/);
  assert.match(html, /concat\(window\.Concentr8\.isAdmin\(\)\?\[\['admin','Admin'\]\]:\[\]\)/);
});
test('the app learns admin status from the server, not from the browser', () => {
  assert.match(js, /settings\.isAdmin/);
  assert.match(js, /r\.data\.isAdmin/);
});
test('unknown numbers read "not measured yet", never 0', () => {
  assert.match(js, /v === null \|\| v === undefined \? 'not measured yet'/);
});
