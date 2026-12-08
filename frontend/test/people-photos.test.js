// Purpose: checks that Body Doubling and the Room show Jonas's portrait photos, with the letter as fallback (CON-75).
// Called by: node --test in frontend/. Calls: reads frontend/index.html and lists frontend/people/.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('every person has a photo file', () => {
  for (const id of ['alex', 'sam', 'adam', 'cathy', 'mina']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'people', `${id}.jpg`)), id);
});

test('the photo is shown in the list and in the room', () => {
  assert.match(html, /<span class="avatar">\$\{p\.name\[0\]\}\$\{face\(p\)\}<\/span>/);
  assert.match(html, /camera-initial">\$\{E\(p\.name\[0\]\.toUpperCase\(\)\)\}<\/span>\$\{face\(p\)\}/);
});

test('a missing photo falls back to the letter', () => {
  assert.match(html, /onerror="this\.remove\(\)"/);
});

test('room tiles center the portrait and play a matching study clip, falling back to the portrait', () => {
  assert.match(html, /\.room-person \.camera-frame \.person-photo\{position:absolute;top:0;left:50%;transform:translateX\(-50%\)/);
  assert.match(html, /const clips=\{alex:/);
  assert.match(html, /onerror="this\.remove\(\)"/);
  assert.match(html, /Pexels \(videos\.pexels\.com\)/);
});

test('clips match the portraits: Adam and Alex do not swap looks, and today in the mini month is dark', () => {
  assert.match(html, /adam:'8196810\//);
  assert.match(html, /\.cal-month-grid button\[aria-current=date\]\{background:var\(--ink\);color:var\(--surface\)\}/);
});

test('Courses list every classmate: one online with Join room, the others offline, all with the photo and no clip', () => {
  const list = (html.match(/function classmates\(course\)\{[\s\S]*?\.join\(''\);\}/) || [''])[0];
  assert.match(list, /F\.pick\(\{count:people\.length,place:F\.placeOf\(course,S\.state\.courses\)\}\)/); // per course and hour, not per visit
  assert.match(list, /classmate-status online">Online<\/span><button class="wire-button" type="button" data-social="rooms" data-room-host="\$\{p\.id\}">Join room</);
  assert.match(list, /classmate-row offline"><span class="avatar">\$\{p\.name\[0\]\}\$\{face\(p\)\}<\/span><span>\$\{p\.name\}<\/span><span class="classmate-status">Offline<\/span><\/div>/);
  assert.equal((list.match(/Join room/g) || []).length, 1);
  assert.doesNotMatch(list, /clip\(p\)|<video/);
  assert.match(html, /<h3>Classmates<\/h3><\/div>'\+BodyRooms\.classmates\(c\.name\)/);
});
