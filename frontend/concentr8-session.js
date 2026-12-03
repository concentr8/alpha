// Purpose: keeps one focus session in step between this web/desktop app and the student's other devices (ADR 0065).
//          A session started here is sent to the server; a session started on the phone starts a timer here.
// Called by: index.html (script tag, runs by itself after load). Calls: window.Concentr8 (sign-in), window.Articul8 (state),
//            window.FocusUI (start/finish) and the server's /api/session.
// Why polling: simple and the same on every device; see docs/plans/shared-focus-session.md.
// AI-GENERATED: no wireframe from Jack; nothing new is drawn, the phone's session shows as the normal Timer page.
(() => {
  // Why faster in the demo: a take should not wait up to five seconds for the phone to follow the Mac.
  const POLL_MS = typeof window !== 'undefined' && window.Concentr8Demo && window.Concentr8Demo.isDemo() ? 2000 : 5000;
  let lastSent = null;   // id of the session this app last sent or followed, so it never echoes it back
  let ended = null;      // id of a session the student ended here; it must not restart from the server's last answer

  // Minutes left of a session, rounded up, never below 1 so the timer has something to count.
  function minutesLeft(session, now) {
    return Math.max(1, Math.ceil((session.startedAt + session.minutes * 60000 - now) / 60000));
  }

  // What to do after comparing this app's session with the server's. Pure, so node can test it.
  // local: {id, running, startedAt, minutes, title} or null; remote: server session or null.
  function decide(local, remote, lastId, endedId) {
    if (local && local.running && local.id !== lastId) return { do: 'push' };
    if (remote && !local && remote.id !== endedId) return { do: 'follow' };
    if (!remote && local && local.running && local.id === lastId) return { do: 'end-local' };
    return { do: 'nothing' };
  }

  async function call(method, body) {
    const link = window.Concentr8 && window.Concentr8.connection();
    if (!link) return null;
    try {
      const res = await fetch(link.url + '/api/session', { method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + link.token }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
      return res.ok ? await res.json() : null;
    } catch (_) { return null; }
  }

  // Why all timed phases: startedAt is the start of the whole session (breathing included), so the length must be the whole
  // session too. Counting only the focus phase made the phone's clock end a breathing exercise too early.
  function sessionMinutes(phases) {
    return Math.round((phases || []).filter((p) => p.kind !== 'checklist').reduce((n, p) => n + (p.seconds || 0) / 60, 0));
  }

  function localSession() {
    const a = window.Articul8.state.activeSession;
    if (!a || a.status === 'review') return null;
    return { id: a.id, running: a.status === 'running' || a.status === 'paused', startedAt: a.startedAt, minutes: sessionMinutes(a.phases) || 25, title: a.taskTitle || '' };
  }

  async function sync() {
    if (!window.Articul8 || !window.Concentr8 || !window.Concentr8.isSignedIn()) return;
    const local = localSession();
    const answer = await call('GET');
    if (!answer) return;
    const remote = answer.session;
    const action = decide(local, remote, lastSent, ended);
    if (action.do === 'push') {
      lastSent = local.id;
      await call('PUT', { id: local.id, title: local.title, minutes: local.minutes, startedAt: local.startedAt, source: 'web' });
    } else if (action.do === 'follow') {
      lastSent = remote.id;
      window.FocusUI.start({ minutes: minutesLeft(remote, Date.now()), selected: ['timer'], origin: 'Toolbox', timerOnly: true, taskId: undefined });
      const a = window.Articul8.state.activeSession;
      if (a) window.Articul8.change((s) => { s.activeSession.id = remote.id; s.activeSession.taskTitle = remote.title; }, 'focus');
    } else if (action.do === 'end-local') {
      ended = local.id;
      window.FocusUI.finish();
    }
  }

  // The student ended the session here: tell the server, so the other devices stop too.
  function onChange(e) {
    if (!e.detail || e.detail.reason !== 'focus' || !window.Articul8) return;
    if (localSession() || lastSent === null) return;
    ended = lastSent;
    lastSent = null;
    void call('DELETE');
  }

  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('articul8:change', onChange);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) void sync(); });
    setInterval(() => { void sync(); }, POLL_MS);
    setTimeout(() => { void sync(); }, 3000);
  }
  if (typeof module !== 'undefined') module.exports = { decide, minutesLeft, sessionMinutes };
})();
