// Purpose: checks night mode and high contrast (CON-71) exist, are saved in settings and are applied before first paint.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('both themes override the colour names', () => {
  assert.match(html, /html\[data-theme="night"\]\{--bg:/);
  assert.match(html, /html\[data-theme="contrast"\]\{--bg:#fff/);
});
test('the choice is saved in settings and applied on save', () => {
  assert.match(html, /theme:f\.elements\.theme\.value\};S\.change/);
  assert.match(html, /applyTheme\(data\.theme\)/);
});
test('the head applies the saved theme before the page paints', () => {
  assert.match(html, /<script>try\{var t=localStorage\.getItem\('concentr8-theme'\)/);
});
