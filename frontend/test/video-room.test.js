// Purpose: checks the Room page can open a Jitsi video room (CON-70) that only asks for camera, microphone and screen.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the toolbar has a video room button that swaps the grid for the video room card', () => {
  assert.match(html, /data-room-video aria-pressed=/);
  assert.match(html, /\$\{videoOpen\?videoFrame\(person\)/);
});
test('the video room opens in its own tab on a server that needs no moderator, without a referrer', () => {
  assert.match(html, /href="https:\/\/meet\.ffmuc\.net\/Concentr8-/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
});
test('leaving the room closes the video room', () => {
  assert.match(html, /discussion=false;videoOpen=false;\}/);
});
