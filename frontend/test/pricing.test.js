// Purpose: checks the plans and billing placeholder (CON-73) shows the three prices and is drawn for signed-in and signed-out students.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the three plans cost $0, $9.99 and $47.99 per month', () => {
  assert.match(html, /\['Free','\$0'/);
  assert.match(html, /\['Plus','\$9\.99 per month'/);
  assert.match(html, /\['Pro','\$47\.99 per month'/);
});
test('the plans are added after the sign-in choice, so both kinds of student see them', () => {
  assert.match(html, /data-signin-open>Continue with Google<\/button><\/div><\/div>'\)\+pricingHtml\(\);/);
});
test('the placeholder is marked AI-GENERATED in the code only, students see no note', () => {
  assert.match(html, /AI-GENERATED: no wireframe from Jack for plans and billing/);
  assert.doesNotMatch(html, /AI generated: plans/);
});
