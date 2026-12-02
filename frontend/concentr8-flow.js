// Purpose: collects the student's finished focus sessions (only after sign-in, and only if "Learn from my study" is on) and shows
//          "Your flow" on the Toolbox: a suggested order of tools that the student can start now or schedule for a time.
// Called by: index.html (script tag, Toolbox page, Settings form). Calls: window.Concentr8 (sign-in), window.Articul8 (saved sessions),
//            window.FocusUI.start (to run the flow), and the server's /api/study-events and /api/flow.
// Why a separate file: the big index.html stays small, and the privacy switch lives in one place.
// AI-GENERATED: no wireframe from Jack for the flow card; built from .detail-section, .wire-button and .detail-note.
(() => {
  const SHARE = 'concentr8-study-share', SENT = 'concentr8-study-sent', DUE = 'concentr8-flow-at', MAX_SENT = 400;
  const read = (key) => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* Storage blocked: nothing is remembered. */ } };
  const link = () => (window.Concentr8 && window.Concentr8.connection ? window.Concentr8.connection() : null);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Why on by default: a new student has nothing to learn from otherwise. Settings shows the switch and the privacy text explains it.
  const isOn = () => read(SHARE) !== 'off';
  const setOn = (on) => {
    write(SHARE, on ? 'on' : 'off');
    const c = link();
    if (!on && c) fetch(`${c.url}/api/study-events`, { method: 'DELETE', headers: { Authorization: `Bearer ${c.token}` } }).catch(() => {});
  };

  async function call(path, method = 'GET', body) {
    const c = link();
    if (!c) return null;
    const res = await fetch(`${c.url}${path}`, { method, headers: { Authorization: `Bearer ${c.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    return res.ok ? res.json() : null;
  }

  const sentIds = () => { try { return JSON.parse(read(SENT) || '[]'); } catch (_) { return []; } };
  // Why a minute of waiting: the student may still tap "helpful" after a session, and that answer is the best signal we get.
  const SETTLE_MS = 60 * 1000;
  const toEvent = (r) => ({ id: r.id, finishedAt: r.finishedAt, focusMs: r.focusMs, tools: r.tools || [], helpful: r.helpful, startHour: new Date(r.startedAt).getHours() });

  async function send() {
    if (!isOn() || !link() || !window.Articul8) return;
    const done = new Set(sentIds());
    const fresh = window.Articul8.state.sessions.filter((r) => Number.isFinite(r.finishedAt) && !done.has(r.id) && Date.now() - r.finishedAt > SETTLE_MS);
    if (!fresh.length) return;
    const answer = await call('/api/study-events', 'POST', { events: fresh.map(toEvent) }).catch(() => null);
    if (answer) write(SENT, JSON.stringify([...done, ...fresh.map((r) => r.id)].slice(-MAX_SENT)));
  }

  const STEP_TEXT = (s) => (s.tool === 'timer' ? `${s.minutes} min focus${s.with && s.with.length ? ` with ${s.with.join(', ')}` : ''}` : `${s.minutes} min ${s.tool}`);
  let flow = null;
  const flowTools = () => [...new Set(flow.steps.flatMap((s) => [s.tool, ...(s.with || [])]))];

  const card = () => '<section class="detail-section" id="flow-card" aria-label="Your flow"></section>';
  // A picture of the flow: one block per step, as wide as its minutes (never thinner than a readable minimum),
  // with the tool icon, the name and the minutes. Tools that run along with the timer sit under it as small chips.
  function toolBadge(id) {
    const P = window.Product;
    const tool = P && P.tool ? P.tool(id) : null;
    if (!tool) return esc(id);
    return `<span class="flow-icon">${P.icon(P.paths[tool.icon] || '', 18)}</span>${esc(tool.name)}`;
  }
  function timeline() {
    const total = flow.steps.reduce((n, s) => n + s.minutes, 0) || 1;
    const blocks = flow.steps.map((s, i) => {
      const grow = Math.max(12, Math.round((s.minutes / total) * 100));
      const extras = (s.with || []).map((w) => `<span class="flow-chip">${toolBadge(w)}</span>`).join('');
      return `<li class="flow-step${s.tool === 'timer' ? ' flow-step--focus' : ''}" style="flex:${grow} 1 0"><span class="flow-name">${toolBadge(s.tool === 'timer' ? 'timer' : s.tool)}</span><strong>${s.minutes} min</strong>${extras}</li>${i < flow.steps.length - 1 ? '<li class="flow-arrow" aria-hidden="true">→</li>' : ''}`;
    }).join('');
    return `<ol class="flow-line" aria-label="${esc(flow.steps.map(STEP_TEXT).join(', then '))}">${blocks}</ol>`;
  }
  async function fill() {
    const box = document.getElementById('flow-card');
    if (!box) return;
    flow = link() ? await call('/api/flow').catch(() => null) : null;
    if (!flow) { box.innerHTML = ''; return; }
    box.innerHTML = `<h2>Your flow</h2><p class="detail-note">${esc(flow.reason)}</p>${timeline()}`
      + `<div class="dialog-actions"><label>Start at <input type="time" id="flow-time" aria-label="Start time" value="${flow.bestHour === null ? '' : `${String(flow.bestHour).padStart(2, '0')}:00`}"></label><button class="wire-button" type="button" data-flow-schedule>Schedule</button><button class="wire-button solid" type="button" data-flow-start>Start now</button></div>`
      + `<p class="detail-note" id="flow-status" role="status" aria-live="polite">${read(DUE) ? 'A start is scheduled. Keep Concentr8 open.' : ''}</p>`;
  }

  // The tools go in as the existing "selected" list: the focus session already puts breathing first and the timer after it.
  function startNow() {
    if (!flow || !window.FocusUI) return;
    const timer = flow.steps.find((s) => s.tool === 'timer');
    window.FocusUI.start({ selected: flowTools(), minutes: timer ? timer.minutes : 25, origin: 'Toolbox' });
  }

  function schedule() {
    const time = document.getElementById('flow-time');
    const status = document.getElementById('flow-status');
    if (!time || !time.value) { if (status) status.textContent = 'Pick a start time first.'; return; }
    const [h, m] = time.value.split(':').map(Number);
    const at = new Date();
    at.setHours(h, m, 0, 0);
    if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
    write(DUE, String(at.getTime()));
    if (status) status.textContent = `Scheduled for ${at.toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}. Keep Concentr8 open.`;
  }

  // Checked every 20 seconds: when the chosen time has come, the flow starts by itself (the student asked for exactly that).
  function checkDue() {
    const due = Number(read(DUE));
    if (!due || Date.now() < due) return;
    try { localStorage.removeItem(DUE); } catch (_) { /* Nothing to remove. */ }
    if (Date.now() - due > 15 * 60 * 1000) return; // The page was closed at that time; starting much later would surprise them.
    link() && call('/api/flow').then((f) => { flow = f; if (flow) startNow(); }).catch(() => {});
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-flow-start')) startNow();
    if (b.hasAttribute('data-flow-schedule')) schedule();
  });
  window.addEventListener('articul8:change', () => setTimeout(send, SETTLE_MS + 500));
  window.addEventListener('load', () => { setTimeout(send, 3000); setInterval(checkDue, 20000); });

  window.Concentr8Flow = { isOn, setOn, card: () => { setTimeout(fill, 0); return card(); } };
})();
