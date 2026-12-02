// Purpose: checks that the Canvas import uses real bCourses data for founders and keeps the demo for everyone else (CON-72).
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('only founders ask the server for bCourses, everyone else sees the demo', () => {
  assert.match(html, /window\.Concentr8\.isAdmin&&window\.Concentr8\.isAdmin\(\)\?window\.Concentr8\.connection\(\):null/);
  assert.match(html, /\/api\/bcourses\/courses/);
  assert.match(html, /const real=await bcoursesList\(\),list=real\|\|demoCourses/);
});

test('each course shows how much is due in 14 days', () => {
  assert.match(html, /due in 14 days · \$\{c\.points\} points/);
});
