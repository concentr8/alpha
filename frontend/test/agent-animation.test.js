// Purpose: checks the AI panel opens with a short animation (CON-69) that stops for "less motion".
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the panel animates when it is shown and grows out of the button corner', () => {
  assert.match(html, /\.agent:not\(\[hidden\]\)\{animation:agent-in \.2s ease-out;transform-origin:bottom right\}/);
  assert.match(html, /@keyframes agent-in\{/);
});
test('people who asked for less motion get no animation', () => {
  assert.match(html, /prefers-reduced-motion:reduce\)\{\.agent:not\(\[hidden\]\)\{animation:none\}\}/);
});
test('the panel fades out before it is hidden, unless the person asked for less motion', () => {
  assert.match(html, /\.agent\.agent-closing\{animation:agent-out \.18s ease-in forwards\}/);
  assert.match(html, /matchMedia\('\(prefers-reduced-motion:reduce\)'\)\.matches\)\{agent\.classList\.add\('agent-closing'\)/);
});
