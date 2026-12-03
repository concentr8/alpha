/* AI-GENERATED: no wireframe from Jack for the "session done" screen; it is built from existing tokens (docs/design.md) so Jack can redraw it.
   Purpose: when a focus session ends, a short celebration screen says "Great, your study today" with a drawn check mark and confetti,
            and what the student did. It also notes whether the student breathed first and whether the session was in a body doubling
            room, so the Report can draw its diagrams (concentr8-insights.js).
   Called by: frontend/index.html (script tag after concentr8-insights.js) and frontend/test/session-done.test.js (pure part in Node).
   Calls: window.Articul8 (state), window.Product.go, localStorage "concentr8-session-kinds-v1". No server.
   Why not in index.html: Jack's focus code stays untouched (ADR 0069); this file only listens to "articul8:change".
   Not shown for sessions shorter than a minute, and not in the staged demo (it has its own finale). */
(function (root, factory) {
  const mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  if (root && root.document) mod.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  // ---------- Pure part (tested in Node) ----------
  const MIN_MS = 60000;

  // What the Report needs to know: did a breathing phase come first, and was the student in a body doubling room at the end.
  function kindsOf(session, hash) {
    const phases = (session && session.phases) || [];
    return { breathing: phases.some((p) => p.kind === 'breathing'), kind: String(hash || '').startsWith('#room') ? 'room' : 'focus' };
  }

  // The line under the headline: only things that happened.
  function summaryLine(session, steps) {
    const minutes = Math.round((session.focusMs || 0) / 60000);
    const parts = [`${minutes} ${minutes === 1 ? 'minute' : 'minutes'} focused`];
    if (kindsOf(session, '').breathing) parts.push('1 breathing exercise');
    if (steps > 0) parts.push(`${steps} ${steps === 1 ? 'step' : 'steps'} done`);
    return parts.join(' · ');
  }

  const worthCelebrating = (session) => Boolean(session) && session.status === 'review' && (session.focusMs || 0) >= MIN_MS;

  const api = { MIN_MS, kindsOf, summaryLine, worthCelebrating, KEY: 'concentr8-session-kinds-v1' };
  if (typeof document === 'undefined') return Object.assign(api, { mount() {} });

  // ---------- In the browser ----------
  function mount(win) {
    const doc = win.document;
    const style = doc.createElement('style');
    style.textContent = `
      .done-scene{position:fixed;inset:0;z-index:85;background:var(--bg);display:grid;place-items:center;text-align:center}
      .done-card{width:min(480px,92vw);display:grid;gap:var(--space-4);justify-items:center}
      .done-card h1{font-family:var(--font-display);font-size:var(--text-xl);font-weight:var(--weight-bold)}
      .done-card p{color:var(--muted)}
      .done-actions{display:flex;gap:var(--space-3);flex-wrap:wrap;justify-content:center}
      .done-ring{width:120px;height:120px}
      .done-ring circle{fill:none;stroke:var(--action);stroke-width:6;stroke-linecap:round;stroke-dasharray:326;stroke-dashoffset:326;animation:done-draw .9s .2s var(--ease) forwards}
      .done-ring path{fill:none;stroke:var(--action);stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:70;stroke-dashoffset:70;animation:done-draw .5s 1s var(--ease) forwards}
      @keyframes done-draw{to{stroke-dashoffset:0}}
      .done-confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}
      .done-confetti i{position:absolute;top:-20px;width:9px;height:16px;border-radius:2px;animation:done-fall 3.2s ease-in forwards}
      @keyframes done-fall{to{transform:translate(var(--dx),105vh) rotate(var(--rot))}}
      @media (prefers-reduced-motion:reduce){.done-ring circle,.done-ring path{animation:none;stroke-dashoffset:0}.done-confetti{display:none}}`;
    doc.head.append(style);

    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const staged = () => Boolean(win.Concentr8Demo && win.Concentr8Demo.staged && win.Concentr8Demo.staged());
    let seen = null;
    const current = () => (win.Articul8 && win.Articul8.state.activeSession) || null;

    function note(session) {
      let notes = {};
      try { notes = JSON.parse(win.localStorage.getItem(api.KEY) || '{}'); } catch (_) { /* start a new note */ }
      notes[session.id] = kindsOf(session, win.location.hash);
      const ids = Object.keys(notes);
      if (ids.length > 300) delete notes[ids[0]]; // old sessions fall out first
      try { win.localStorage.setItem(api.KEY, JSON.stringify(notes)); } catch (_) { /* then the Report only knows the time of day */ }
    }

    function show(session) {
      const record = win.Articul8.state.sessions.find((r) => r.id === session.id);
      const confetti = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 29) % 100}%;background:${['var(--action)', 'var(--progress)', 'var(--ink)', 'var(--control)'][i % 4]};--dx:${((i * 37) % 160) - 80}px;--rot:${(i * 83) % 720}deg;animation-delay:${(i % 9) * 0.12}s"></i>`).join('');
      const scene = doc.createElement('div');
      scene.className = 'done-scene'; scene.setAttribute('role', 'dialog'); scene.setAttribute('aria-modal', 'true'); scene.setAttribute('aria-label', 'Session done');
      scene.innerHTML = `<div class="done-card"><svg class="done-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><path d="M38 62l16 16 30-34"/></svg>
        <h1>Great, your study today</h1><p>${esc(summaryLine(session, record ? record.steps.length : 0))}</p>
        <div class="done-actions"><button class="wire-button" type="button" data-done-continue>Continue</button><button class="wire-button" type="button" data-done-report>See your report</button></div></div>
        <div class="done-confetti">${confetti}</div>`;
      const close = () => { scene.remove(); doc.removeEventListener('keydown', onKey); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      scene.querySelector('[data-done-continue]').addEventListener('click', close);
      scene.querySelector('[data-done-report]').addEventListener('click', () => { close(); try { win.Product.go('Data'); } catch (_) { /* stay on the summary */ } });
      doc.addEventListener('keydown', onKey);
      doc.body.append(scene);
      scene.querySelector('[data-done-continue]').focus();
    }

    function onChange() {
      const s = current();
      if (!s || s.status !== 'review' || s.id === seen) return;
      seen = s.id;
      note(s);
      if (worthCelebrating(s) && !staged()) show(s);
    }

    // A session that was already finished when the app opened is not celebrated again.
    const start = current();
    if (start && start.status === 'review') seen = start.id;
    win.addEventListener('articul8:change', () => setTimeout(onChange, 0));
  }

  return Object.assign(api, { mount });
});
