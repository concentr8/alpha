// Purpose: checks the privacy policy page (CON-73) names every service that receives student data.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
const page = html.slice(html.indexOf("if(path==='privacy')"), html.indexOf("if(path==='privacy')") + 3000);

test('the policy names the services that receive data', () => {
  for (const name of ['Claude (Anthropic)', 'Telnyx', 'Cartesia', 'Microsoft Azure', 'Google', 'Jitsi']) assert.ok(page.includes(name), name);
});
test('the policy says what is stored, for how long and how to delete it', () => {
  assert.match(page, /What our server stores/);
  assert.match(page, /until you delete your account/);
  assert.match(page, /data-export-data/);
});
test('the old "not yet available" sentence is gone', () => {
  assert.doesNotMatch(page, /not yet available/);
});
