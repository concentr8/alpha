// Purpose: reads the owner's real courses and upcoming assignments from bCourses (Canvas) and adds a short workload
//          analysis per course (CON-72). Only founders may ask; the token never leaves the server.
// Called by: server/index.js (GET /api/bcourses/courses). Calls: the Canvas API with the owner's CANVAS_TOKEN.
'use strict';

const CACHE_MS = 10 * 60000, WINDOW_DAYS = 14, DAY_MS = 86400000;

function createBcourses({ env, fetchImpl = fetch, now = Date.now }) {
  let cache = null;
  const base = () => (env.CANVAS_BASE_URL || 'https://bcourses.berkeley.edu').replace(/\/+$/, '');

  async function get(path) {
    const res = await fetchImpl(`${base()}/api/v1${path}`, { headers: { Authorization: `Bearer ${env.CANVAS_TOKEN}` }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw Object.assign(new Error(`bCourses answered ${res.status}.`), { status: 502 });
    return res.json();
  }

  // Why numbers only for the analysis: the student sees how much is due soon and how heavy it is, not a made-up grade.
  function analyse(course, assignments) {
    const limit = now() + WINDOW_DAYS * DAY_MS;
    const soon = assignments.filter(a => a.due_at && Date.parse(a.due_at) <= limit);
    const next = assignments.find(a => a.due_at);
    return {
      id: `bc${course.id}`, name: String(course.course_code || course.name || 'Course').slice(0, 80),
      assignment: next ? String(next.name).slice(0, 200) : '', due: next ? next.due_at : null,
      // Why all upcoming ones: students saw only the next assignment and thought the rest was missing.
      assignments: assignments.filter(a => a.due_at).slice(0, 12).map(a => ({ title: String(a.name).slice(0, 200), dueAt: a.due_at })),
      dueSoon: soon.length, points: soon.reduce((sum, a) => sum + (Number(a.points_possible) || 0), 0),
    };
  }

  // Why not enrollment_state=active: Canvas hides courses of a coming term (e.g. Spring 2027) until it starts, so students missed them.
  function isOver(course) {
    const end = course.end_at || (course.term && course.term.end_at);
    return Boolean(end) && Date.parse(end) < now();
  }

  async function courses() {
    if (!env.CANVAS_TOKEN) throw Object.assign(new Error('bCourses is not set up on the server.'), { status: 503 });
    if (cache && cache.expires > now()) return cache.list;
    const list = await get('/courses?include[]=term&state[]=available&state[]=unpublished&per_page=100');
    const result = await Promise.all(list.filter(c => c && c.id && !isOver(c)).map(async c =>
      analyse(c, await get(`/courses/${c.id}/assignments?bucket=upcoming&order_by=due_at&per_page=50`).catch(() => []))));
    cache = { list: result, expires: now() + CACHE_MS };
    return result;
  }

  return { courses };
}

module.exports = { createBcourses };
