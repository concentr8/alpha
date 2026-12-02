// Purpose: checks that private iCal calendars reach the Calendar page's list of visible calendars (CON-90).
// Called by: node --test in frontend/. Calls: reads frontend/concentr8-google-calendar.js only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'concentr8-google-calendar.js'), 'utf8');

test('the Calendar page gets the iCal feeds with the same id the server puts on their events', () => {
  assert.match(source, /calendars: \[\.\.\.calendars, \.\.\.icalFeeds\.map\(\(feed\) => \(\{ id: `ical:\$\{feed\.id\}`/);
});

test('loading events may take longer than other requests', () => {
  assert.match(source, /controller\.signal, 70000\)/);
});
