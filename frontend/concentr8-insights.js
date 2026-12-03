/* AI-GENERATED: no wireframe from Jack for the Report diagrams; they are built from existing tokens (docs/design.md) so Jack can redraw them.
   Purpose: the Report shows what works for the student as diagrams (boxes joined by arrows in colours, bars), not as text.
            It works out the numbers from the finished sessions: with or without breathing, body doubling or alone, time of day.
   Called by: frontend/index.html (script tag after concentr8-session.js) and frontend/test/insights.test.js (pure part in Node).
            The staged demo (concentr8-demo-stage.js) puts fake sessions in the same state, so it draws the same diagrams.
   Calls: window.Articul8 (state.sessions) and localStorage "concentr8-session-kinds-v1" (written by concentr8-session-done.js).
   Why a separate store for breathing and room: the saved session records do not say if the student breathed first or sat in a
   body doubling room, and the Report code in index.html is frozen (ADR 0069). Old sessions without that note count only for time of day. */
(function (root, factory) {
  const mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  if (root && root.document) mod.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  // ---------- Pure part (tested in Node) ----------
  // records: {startedAt, focusMs, breathing?: boolean, kind?: 'focus' | 'room'}. Returns null when there is nothing to draw.
  function insights(records) {
    const used = records.filter((r) => Number.isFinite(r.focusMs) && r.focusMs > 0);
    if (!used.length) return null;
    const avg = (list) => (list.length ? Math.round(list.reduce((n, r) => n + r.focusMs, 0) / list.length / 60000) : 0);
    const hourOf = (r) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(new Date(r.startedAt)));
    const known = used.filter((r) => typeof r.breathing === 'boolean');
    const withBreath = known.filter((r) => r.breathing);
    const without = known.filter((r) => !r.breathing);
    const rooms = known.filter((r) => r.kind === 'room');
    const alone = known.filter((r) => r.kind !== 'room');

    const bands = [
      { label: 'Morning', list: used.filter((r) => hourOf(r) < 12) },
      { label: 'Afternoon', list: used.filter((r) => hourOf(r) >= 12 && hourOf(r) < 18) },
      { label: 'Evening', list: used.filter((r) => hourOf(r) >= 18) },
    ].filter((b) => b.list.length).map((b) => ({ label: b.label, value: avg(b.list) }));
    const best = bands.reduce((top, b) => (!top || b.value > top.value ? b : top), null);

    const both = (a, b) => a.length > 0 && b.length > 0;
    const bars = {
      breathing: both(withBreath, without) ? [{ label: 'With breathing', value: avg(withBreath), tone: 'breathing' }, { label: 'Without', value: avg(without), tone: 'break' }] : null,
      mode: both(rooms, alone) ? [{ label: 'Body doubling', value: avg(rooms), tone: 'room' }, { label: 'Alone', value: avg(alone), tone: 'focus' }] : null,
      bands: bands.map((b) => ({ ...b, tone: best && b.label === best.label ? 'focus' : 'break' })),
    };

    const bestKind = bars.mode ? (bars.mode[0].value >= bars.mode[1].value ? 'room' : 'focus') : (rooms.length && !alone.length ? 'room' : 'focus');
    const kindList = bestKind === 'room' ? rooms : (alone.length ? alone : used);
    const useBreath = bars.breathing ? bars.breathing[0].value > bars.breathing[1].value : withBreath.length > 0;
    const pattern = [
      ...(useBreath ? [{ tone: 'breathing', title: 'Breathing exercise', min: 1 }] : []),
      { tone: bestKind, title: bestKind === 'room' ? 'Body doubling' : 'Focus', min: avg(kindList) },
      { tone: 'break', title: 'Break', min: 5 },
    ];
    const other = bestKind === 'room' ? { tone: 'focus', title: 'Focus alone', min: 25 } : { tone: 'room', title: 'Body doubling', min: 25 };
    const next = bars.mode ? [...pattern, other] : null;

    let sentence = null;
    if (bars.breathing && bars.breathing[0].value > bars.breathing[1].value) {
      const always = Math.min(...withBreath.map((r) => r.focusMs)) > Math.max(...without.map((r) => r.focusMs));
      sentence = `It ${always ? 'always ' : ''}helps you when you take a breath.`;
    } else if (bars.mode && bars.mode[0].value > bars.mode[1].value) {
      sentence = 'You stay longer when you study with others.';
    }
    return { bars, pattern, next, when: best ? best.label.toLowerCase() : 'morning', sentence };
  }

  const api = { insights, KEY: 'concentr8-session-kinds-v1' };
  if (typeof document === 'undefined') return Object.assign(api, { mount() {} });

  // ---------- In the browser ----------
  function mount(win) {
    const doc = win.document;
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const style = doc.createElement('style');
    style.textContent = `
      .ins-flow{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-3);margin-top:var(--space-3)}
      .ins-arrow{width:32px;height:16px;color:var(--control);flex-shrink:0}
      .ins-box{display:grid;gap:2px;min-width:140px;padding:var(--space-3) var(--space-4);border-radius:var(--radius-panel);border:1px solid var(--line)}
      .ins-box span{font-size:var(--text-sm)}.ins-box strong{font-size:var(--text-lg);font-weight:var(--weight-medium)}
      .ins-tone-breathing{background:var(--progress-soft);color:var(--ink)}
      .ins-tone-focus{background:var(--action);color:var(--action-ink)}
      .ins-tone-room{background:var(--ink);color:var(--bg)}
      .ins-tone-break{background:var(--surface-muted);color:var(--ink)}
      .ins-next{border-color:var(--action)}
      .ins-bars{display:grid;gap:var(--space-3);margin-top:var(--space-3)}
      .ins-bar{display:grid;grid-template-columns:110px 1fr 64px;align-items:center;gap:var(--space-3);font-size:var(--text-sm)}
      .ins-bar .track{height:18px;border-radius:var(--radius-pill);background:var(--surface-muted);overflow:hidden}
      .ins-bar .track i{display:block;height:100%;border-radius:var(--radius-pill)}
      .ins-bar strong{text-align:right;font-weight:var(--weight-medium)}
      .ins-last{grid-column:1/-1;color:var(--muted);font-size:var(--text-sm)}`;
    doc.head.append(style);

    const arrow = '<svg class="ins-arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M2 8h24M20 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const flow = (steps) => `<div class="ins-flow">${steps.map((st, i) => `${i ? arrow : ''}<div class="ins-box ins-tone-${st.tone}"><span>${esc(st.title)}</span><strong>${st.min} min</strong></div>`).join('')}</div>`;
    const bars = (items) => { const max = Math.max(1, ...items.map((b) => b.value)); return `<div class="ins-bars">${items.map((b) => `<div class="ins-bar"><span>${esc(b.label)}</span><div class="track"><i class="ins-tone-${b.tone}" style="width:${Math.round(b.value / max * 100)}%"></i></div><strong>${b.value} min</strong></div>`).join('')}</div>`; };

    function records() {
      let notes = {};
      try { notes = JSON.parse(win.localStorage.getItem(api.KEY) || '{}'); } catch (_) { /* no notes: only time of day */ }
      return win.Articul8.state.sessions.map((r) => ({ ...r, ...(notes[r.id] || {}) }));
    }

    function paint() {
      const grid = doc.querySelector('.report-grid');
      if (!grid || doc.querySelector('#ins-last') || !win.Articul8) return;
      const d = insights(records());
      if (!d) return;
      const card = (cls, title, body) => `<section class="report-card ${cls}"><h2>${esc(title)}</h2>${body}</section>`;
      const html = [
        card('report-wide', 'What works for you', flow(d.pattern)),
        d.next ? card('report-wide ins-next', `Suggested for tomorrow ${d.when}`, flow(d.next)) : '',
        d.bars.breathing ? card('', 'Breathing first', bars(d.bars.breathing)) : '',
        d.bars.mode ? card('', 'Body doubling or alone', bars(d.bars.mode)) : '',
        card('report-wide', 'Time of day', bars(d.bars.bands)),
      ].join('');
      const holder = doc.createElement('div');
      holder.innerHTML = html;
      grid.prepend(...holder.children);
      // The one short sentence goes to the very bottom. Its id tells the next tick that the diagrams are already there.
      const last = doc.createElement('p');
      last.id = 'ins-last'; last.className = 'ins-last';
      if (d.sentence) last.textContent = d.sentence;
      grid.append(last);
    }
    setInterval(paint, 400);
  }

  return Object.assign(api, { mount });
});
