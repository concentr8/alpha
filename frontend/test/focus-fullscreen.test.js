// Purpose: checks the full screen button of the focus page (CON-70): it toggles the browser's full screen and the CSS hides the sidebar there.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the focus page has a Full screen button that enters and leaves full screen', () => {
  assert.match(html, /data-focus-full>Full screen<\/button>/);
  assert.match(html, /document\.fullscreenElement\)document\.exitFullscreen\(\);else document\.documentElement\.requestFullscreen/);
});

test('in full screen the sidebar is hidden and the clock is larger', () => {
  assert.match(html, /html:fullscreen \.sidebar,html:fullscreen #ai-toggle,html:fullscreen #resume-focus\{display:none\}/);
  assert.match(html, /html:fullscreen \.focus-layout \.timer-dial\{width:min\(70dvh,100%\)/);
});

test('full screen also removes the sidebar column so the page is not squeezed', () => {
  assert.match(html, /html:fullscreen \.app,html:fullscreen \.app\.inner-page,html:fullscreen \.app\.sidebar-collapsed,html:fullscreen \.app\.inner-page\.sidebar-collapsed\{grid-template-columns:minmax\(0,1fr\);min-width:0\}/);
});
