/* AI-GENERATED: no wireframe from Jack for this screen; it reuses the Toolbox breathing orb (.practice-orb) and existing tokens so Jack can redraw it.
   Purpose: the breathing phase of a focus session shows the calm breathing circle and counts breaths ("10 breaths left"),
            not a countdown. A timer made students think "I have to work for a minute"; nobody read it as a breathing exercise.
   Called by: frontend/index.html (script tag after concentr8-session-done.js) and frontend/test/breathing.test.js (pure part in Node).
   Calls: window.Articul8 (state.activeSession) and the focus screen the page already draws (.focus-clock, .timer-dial).
   Why a separate file: Jack's focus code in index.html stays untouched (ADR 0070); this file only swaps the dial for the circle. */
(function (root, factory) {
  const mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  if (root && root.document) mod.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  // ---------- Pure part (tested in Node) ----------
  const BREATH_MS = 6000; // 3 s in, 3 s out: slow enough to feel calm, 10 breaths in the 60 s phase
  const IN_MS = 3000;

  // elapsedMs: time spent in the phase; totalMs: length of the phase. Returns what the circle shows.
  function breathState(elapsedMs, totalMs) {
    const total = Math.max(1, Math.round(totalMs / BREATH_MS));
    const done = Math.min(total, Math.floor(elapsedMs / BREATH_MS));
    const left = total - done;
    const inhale = elapsedMs % BREATH_MS < IN_MS;
    return { inhale, left, label: left <= 1 ? 'Last breath' : `${left} breaths left`, word: inhale ? 'Breathe in' : 'Breathe out' };
  }

  const api = { BREATH_MS, breathState };
  if (typeof document === 'undefined') return Object.assign(api, { mount() {} });

  // ---------- In the browser ----------
  function mount(win) {
    const doc = win.document;
    const style = doc.createElement('style');
    style.textContent = `
      .br-wrap{display:grid;justify-items:center;gap:var(--space-4);margin:var(--space-5) 0}
      .br-wrap .practice-orb{transition:transform ${IN_MS}ms ease-in-out}
      .br-wrap .practice-orb.inhale{transform:scale(1.25)}
      .br-word{font-size:var(--text-lg)}
      .br-left{font-size:var(--text-sm);color:var(--muted)}
      .focus-clock.br-on .timer-dial,.focus-clock.br-on .breath-instruction{display:none}`;
    doc.head.append(style);

    function elapsed(a) { return (a.phaseElapsedMs || 0) + (a.status === 'running' && a.phaseStartedAt ? Date.now() - a.phaseStartedAt : 0); }

    function tick() {
      const a = win.Articul8 && win.Articul8.state.activeSession;
      const phase = a && a.phases && a.phases[a.index];
      const clock = doc.querySelector('.focus-clock');
      if (!clock) return;
      const on = Boolean(a && phase && phase.kind === 'breathing' && a.status !== 'review' && a.status !== 'ready');
      clock.classList.toggle('br-on', on);
      let wrap = clock.querySelector('.br-wrap');
      if (!on) { if (wrap) wrap.remove(); return; }
      if (!wrap) {
        wrap = doc.createElement('div'); wrap.className = 'br-wrap'; wrap.setAttribute('role', 'status');
        wrap.innerHTML = '<div class="practice-orb" aria-hidden="true"></div><div class="br-word"></div><div class="br-left"></div>';
        (clock.querySelector('.timer-dial') || clock.firstElementChild).insertAdjacentElement('beforebegin', wrap);
      }
      const s = breathState(a.status === 'paused' ? (a.phaseElapsedMs || 0) : elapsed(a), (phase.seconds || 60) * 1000);
      wrap.querySelector('.practice-orb').classList.toggle('inhale', s.inhale && a.status === 'running');
      wrap.querySelector('.br-word').textContent = a.status === 'paused' ? 'Paused' : s.word;
      wrap.querySelector('.br-left').textContent = s.label;
    }
    setInterval(tick, 250);
  }

  return Object.assign(api, { mount });
});
