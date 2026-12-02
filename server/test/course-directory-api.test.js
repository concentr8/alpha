'use strict';
// Run: node --test server/test/course-directory-api.test.js
// Checks the course directory routes: a student adds a course, follows it, and its assignments show up in /api/tasks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'c8-dir-')), 'data.json');
process.env.APP_API_KEY = 'owner-key';
delete process.env.ANTHROPIC_API_KEY;

const { server } = require('../index.js');
let base;
test.before(async () => { await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`; });
test.after(() => server.close());

const call = (method, url, body) => fetch(base + url, { method, headers: { Authorization: 'Bearer owner-key', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
const due = new Date(Date.now() + 3 * 86400000).toISOString();

test('adding a course stores it and the assignments appear in the task list', async () => {
  const posted = await call('POST', '/api/courses/directory', { code: 'CS 188', term: 'Fall 2026', assignments: [{ title: 'Project 4', dueAt: due }] });
  assert.equal(posted.status, 200);
  const { entry } = await (await call('GET', '/api/courses/directory?code=cs188&term=Fall%202026')).json();
  assert.equal(entry.assignments[0].title, 'Project 4');
  const { tasks } = await (await call('GET', '/api/tasks')).json();
  assert.ok(tasks.some((t) => t.title === 'Project 4' && t.course === 'CS 188'));
});

test('a missing course code is a clear 400', async () => {
  assert.equal((await call('POST', '/api/courses/directory', { code: '', term: 'Fall 2026' })).status, 400);
});

test('without a token nobody can read the directory', async () => {
  assert.equal((await fetch(`${base}/api/courses/directory?code=cs188`)).status, 401);
});

test('a student created before the directory existed can add a course', async () => {
  const { data } = require('../index.js');
  delete data.users.owner.courses;
  assert.equal((await call('POST', '/api/courses/directory', { code: 'CS 61A', term: 'Fall 2026' })).status, 200);
});
