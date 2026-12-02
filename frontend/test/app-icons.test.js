// Purpose: checks the Block App list shows a drawn letter badge per app (CON-77) and makes no web request for logos.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('each blocked app gets a letter badge', () => {
  assert.match(html, /<span class="blocked-app">\$\{appIcon\(n\)\}/);
  assert.match(html, /\.app-icon\{display:inline-grid;/);
});
test('no logo is fetched from another website', () => {
  assert.doesNotMatch(html, /favicon|s2\/favicons|logo\.clearbit/);
});
