// Purpose: checks that the loading screen (CON-68) is in the page, hides itself and respects reduced motion.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the loading screen is the first thing in the page and has a text for screen readers', () => {
  assert.match(html, /<body>\s*<div class="boot" id="boot" role="status" aria-label="Loading Concentr8">/);
});
test('it fades out when the page has loaded, and by itself after six seconds if scripts fail', () => {
  assert.match(html, /addEventListener\('load'[^]*?classList\.add\('is-done'\)/);
  assert.match(html, /\.boot\{[^}]*animation:boot-out \.01s 6s forwards/);
});
test('the moving line stops for people who asked for less motion', () => {
  assert.match(html, /prefers-reduced-motion:reduce\)\{\.boot-bar:after\{animation:none/);
});
