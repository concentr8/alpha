// Purpose: checks the study-data and flow feature (CON-73): collection is signed-in only and switchable, the Toolbox shows the card, and sessions record their tools.
// Called by: node --test in frontend/. Calls: reads frontend/index.html and concentr8-flow.js only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').join(__dirname, '..');
const html = fs.readFileSync(require('node:path').join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(require('node:path').join(dir, 'concentr8-flow.js'), 'utf8');

test('a finished session remembers which tools it used', () => {
  assert.match(html, /tools:\[\.\.\.new Set\(\(a\.phases\|\|\[\]\)\.flatMap\(p=>p\.tools\)\)\]/);
});
test('nothing is sent without sign-in or when the student switched learning off', () => {
  assert.match(js, /if \(!isOn\(\) \|\| !link\(\) \|\| !window\.Articul8\) return;/);
  assert.match(js, /\/api\/study-events`, \{ method: 'DELETE'/);
});
test('task names never leave the device: the event has only time, tools, helpful and start hour', () => {
  assert.doesNotMatch(js, /taskTitle|taskId/);
});
test('the Toolbox shows the flow card and Settings has the switch', () => {
  assert.match(html, /window\.Concentr8Flow\?window\.Concentr8Flow\.card\(\)/);
  assert.match(html, /name="study" type="checkbox"/);
  assert.match(html, /<script src="concentr8-flow\.js\?v=\d+"><\/script>/);
});
test('Start now uses the existing focus session, which puts breathing first', () => {
  assert.match(js, /window\.FocusUI\.start\(\{ selected: flowTools\(\)/);
});
test('a scheduled start is dropped when the page was closed at that time', () => {
  assert.match(js, /> 15 \* 60 \* 1000\) return;/);
});
