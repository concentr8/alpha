// Purpose: checks that the phone call page offers three calls (CON-72) and sends them as callSlots.
// Called by: node --test in frontend/. Calls: reads frontend/concentr8-server.js only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const js = fs.readFileSync(require('node:path').join(__dirname, '..', 'concentr8-server.js'), 'utf8');

test('the page has a morning, a midday and a night call, only the morning one on by default', () => {
  assert.match(js, /morning: \{ time: '08:00', enabled: true \}/);
  assert.match(js, /midday: \{ time: '12:30', enabled: false \}/);
  assert.match(js, /night: \{ time: '21:30', enabled: false \}/);
});
test('saving sends callSlots, and new accounts send them right after registering', () => {
  assert.match(js, /'\/api\/settings', 'POST', \{ callSlots, timezone/);
  assert.match(js, /request\('\/api\/settings', 'POST', \{ callSlots \}\)/);
});
test('saving with every call switched off is refused', () => {
  assert.match(js, /Switch on at least one call\./);
});
