// Purpose: checks the helpers that register courses in the shared directory and bring its assignments into the To Do list.
// Called by: node --test in frontend/. Calls: concentr8-courses.js (pure helpers only) and reads index.html.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const dir = require('node:path').join(__dirname, '..');
const { courseCode, termOf, newTasks } = require('../concentr8-courses.js');
const html = fs.readFileSync(require('node:path').join(dir, 'index.html'), 'utf8');

test('course names become one code', () => {
  assert.equal(courseCode('COMPSCI 188 Artificial Intelligence'), 'COMPSCI 188');
  assert.equal(courseCode('cs188'), 'CS 188');
  assert.equal(courseCode('CS 61A'), 'CS 61A');
  assert.equal(courseCode('Urbanization'), 'Urbanization');
});
test('the term follows the Berkeley calendar', () => {
  assert.equal(termOf(new Date(2026, 11, 1)), 'Fall 2026');
  assert.equal(termOf(new Date(2027, 1, 1)), 'Spring 2027');
});
test('only new directory tasks are taken, once', () => {
  const server = [{ id: 'dir-a-0', title: 'Project 4', course: 'CS 188', dueAt: '2026-12-05T00:00:00Z' }, { id: 'dir-a-1', title: 'Final', course: 'CS 188', dueAt: null }, { id: 'canvas-1', title: 'Quiz', course: 'X' }];
  const first = newTasks(server, [{ title: 'final', course: 'CS 188' }]);
  assert.deepEqual(first.map((t) => t.title), ['Project 4']);
  assert.deepEqual(newTasks(server, [{ title: 'x', course: 'y', source: first[0].source }, { title: 'Final', course: 'CS 188' }]), []);
});
test('the script is loaded by the app', () => {
  assert.match(html, /<script src="concentr8-courses\.js\?v=\d+"><\/script>/);
});

test('the Profile page can make a code for the iPhone app', () => {
  assert.match(html, /data-iphone-link/);
  assert.match(html, /\/api\/link-code/);
});
