// Purpose: keeps the student's courses and the shared course directory on the server in step: every course the student adds is
//          registered there (the server then finds the course website and reads it), and assignments found there land in the To Do list.
// Called by: index.html (script tag, runs by itself after load and when courses change). Calls: window.Concentr8 (sign-in),
//            window.Articul8 (courses, tasks, deadlines), and the server's /api/courses/directory and /api/tasks.
// Why a separate file: the big index.html stays small, and the pure helpers are tested in node.
// AI-GENERATED: no wireframe from Jack; nothing new is drawn, assignments appear as normal tasks.
(() => {
  const REGISTERED = 'concentr8-courses-registered';
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (_) { return []; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* Storage blocked: the course is registered again next time. */ } };

  // "COMPSCI 188 Artificial Intelligence" and "cs188" both become "COMPSCI 188" / "CS 188": the server treats them as one course.
  function courseCode(name) {
    const m = String(name || '').match(/^\s*([A-Za-z&]{2,12})\s*[-_ ]?\s*([A-Za-z]?\d{1,3}[A-Za-z]{0,2})\b/);
    return m ? `${m[1]} ${m[2]}`.toUpperCase() : String(name || '').trim().slice(0, 40);
  }
  // Berkeley terms: August to December is Fall, January to May Spring, June and July Summer.
  function termOf(date = new Date()) {
    const m = date.getMonth();
    return `${m >= 7 ? 'Fall' : m >= 5 ? 'Summer' : 'Spring'} ${date.getFullYear()}`;
  }
  // Only tasks the server marks as directory tasks are taken, and each only once (same title and course, or same source).
  function newTasks(serverTasks, existing) {
    const seen = new Set(existing.map((t) => t.source).filter(Boolean));
    const titles = new Set(existing.map((t) => `${t.course}|${String(t.title).toLowerCase()}`));
    return (serverTasks || []).filter((t) => String(t.id).startsWith('dir-') && t.title).map((t) => ({ ...t, source: `dir:${t.course}:${t.title}:${t.dueAt ? String(t.dueAt).slice(0, 10) : ''}` }))
      .filter((t) => !seen.has(t.source) && !titles.has(`${t.course}|${t.title.toLowerCase()}`));
  }

  const link = () => (window.Concentr8 && window.Concentr8.connection ? window.Concentr8.connection() : null);
  async function call(path, method = 'GET', body) {
    const c = link();
    if (!c) return null;
    const res = await fetch(`${c.url}${path}`, { method, headers: { Authorization: `Bearer ${c.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    return res.ok ? res.json() : null;
  }

  async function register(app) {
    const done = new Set(read(REGISTERED)), term = termOf();
    for (const course of app.state.courses) {
      const code = courseCode(course.name), key = `${code}|${term}`;
      if (done.has(key)) continue;
      if (await call('/api/courses/directory', 'POST', { code, term, name: course.name }).catch(() => null)) done.add(key);
    }
    write(REGISTERED, [...done]);
  }

  async function pull(app) {
    const answer = await call('/api/tasks').catch(() => null);
    const fresh = newTasks(answer && answer.tasks, app.state.tasks);
    if (!fresh.length) return;
    app.change((s) => {
      fresh.forEach((t) => {
        const task = { id: app.uid(), title: t.title, course: t.course, done: false, steps: [], source: t.source };
        s.tasks.push(task);
        t.taskId = task.id;
      });
    }, 'tasks');
    fresh.filter((t) => t.dueAt).forEach((t) => {
      const day = String(t.dueAt).slice(0, 10);
      try { app.saveEvent({ title: t.title, kind: 'deadline', start: `${day}T17:00`, end: `${day}T17:00`, allDay: false, taskId: t.taskId, notes: 'Course website' }); } catch (_) { /* A bad date only means no deadline. */ }
    });
  }

  let timer = null;
  async function sync() {
    const app = window.Articul8;
    if (!app || !link()) return;
    await register(app);
    // The server reads the course website in the background; a second look a little later finds what Claude read.
    await pull(app);
    clearTimeout(timer);
    timer = setTimeout(() => pull(app), 45000);
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    let wait = null;
    window.addEventListener('articul8:change', (e) => {
      if (!e.detail || e.detail.reason !== 'courses') return;
      clearTimeout(wait);
      wait = setTimeout(sync, 2000);
    });
    setTimeout(sync, 4000);
    setInterval(sync, 6 * 3600 * 1000);
  }
  if (typeof module !== 'undefined') module.exports = { courseCode, termOf, newTasks };
})();
