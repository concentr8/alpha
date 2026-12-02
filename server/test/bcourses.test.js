'use strict';
// Purpose: checks the bCourses reader and its workload numbers (CON-72). Uses a fake fetch, no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createBcourses } = require('../bcourses');

const now = Date.parse('2026-12-01T12:00:00Z');
const day = (n) => new Date(now + n * 86400000).toISOString();
const fetchImpl = async (url) => {
  if (url.includes('/courses?')) return Response.json([{ id: 7, course_code: 'COMPSCI 188' }]);
  return Response.json([{ name: 'Project 4', due_at: day(3), points_possible: 10 }, { name: 'Final', due_at: day(30), points_possible: 100 }]);
};

test('lists courses with the next assignment and the work due in 14 days', async () => {
  const [course] = await createBcourses({ env: { CANVAS_TOKEN: 't' }, fetchImpl, now: () => now }).courses();
  assert.deepEqual({ ...course, due: undefined, assignments: undefined }, { id: 'bc7', name: 'COMPSCI 188', assignment: 'Project 4', due: undefined, assignments: undefined, dueSoon: 1, points: 10 });
  assert.deepEqual(course.assignments.map(a => a.title), ['Project 4', 'Final']);
});

test('without a token the server says bCourses is not set up', async () => {
  await assert.rejects(createBcourses({ env: {}, fetchImpl }).courses(), { status: 503 });
});
