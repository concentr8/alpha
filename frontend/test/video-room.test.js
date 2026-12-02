// Purpose: checks the Room page can open a Jitsi video room (CON-70) that only asks for camera, microphone and screen.
// Called by: node --test in frontend/. Calls: reads frontend/index.html only.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');

test('the toolbar has a video room button that swaps the grid for the Jitsi frame', () => {
  assert.match(html, /data-room-video aria-pressed=/);
  assert.match(html, /\$\{videoOpen\?videoFrame\(person\)/);
});
test('the frame only gets the permissions a call needs and sends no referrer', () => {
  assert.match(html, /src="https:\/\/meet\.ffmuc\.net\/Concentr8-/);
  assert.match(html, /allow="camera; microphone; display-capture; fullscreen" referrerpolicy="no-referrer"/);
});
test('leaving the room closes the video room', () => {
  assert.match(html, /discussion=false;videoOpen=false;\}/);
});
