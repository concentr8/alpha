/* AI-GENERATED: no wireframe needed, only the video demo shows these parts (plan: docs/plans/demo-video.md, ADR 0068).
   Purpose: the staged demo for the product video. It only runs for a link ending in ?demo=video (the Demo app opens that link).
   It plays the story: sign in, connect Google Calendar and bCourses, ask the chat for ten minutes, breathing, a focus session
   with blocking, an "I can't focus" call, the focus room with a countdown, a celebration and a Report with seeded insights.
   An iPhone chip says the phone follows the session; the real phone is filmed with screen sharing.
   Everything is fake data, nothing leaves the computer. The call here is a simulation, the real call is the server feature.
   Called by: frontend/index.html (script tag after onboarding.js) and frontend/test/demo-stage.test.js (pure parts in Node).
   Calls: window.Concentr8Demo (staged, todos), window.Articul8 (state, change, upsertTask, saveEvent, reset), window.FocusUI.start/advance/finish,
          window.BodyRooms.join/leave, window.Product.go, window.concentr8Desktop.onChange (real blocks from the Demo app).
   Keys (the director, hidden by default, Alt+D shows the panel): Alt+1 sign in, Alt+2 connect, Alt+3 type the first chat line,
          Alt+4 type "ok do it", Alt+5 fake a block (the Demo app blocks for real), Alt+6 the call, Alt+7 focus room,
          Alt+8 celebration, Alt+9 skip ahead (breathing, focus, room), Alt+0 start over. */
(function (root, factory) {
  const stage = factory();
  if (typeof module === 'object' && module.exports) module.exports = stage;
  if (root && root.document) stage.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  // ---------- Pure parts (tested in Node) ----------
  const DEMO_FOCUS_MINUTES = 3; // Why 3: long enough to show the timer and the blocker, short enough for a five minute video.
  const ROOM_SECONDS = 20; // the countdown in the focus room: 20 s keeps the pitch moving (Jonas, 2026-12-07), Option+9 skips it
  const FIRST_LINE = 'Hey, I have ten minutes. What can I do?';
  const SECOND_LINE = 'ok do it';

  // The iPhone row is as fake as the others. The real phone is shown with screen sharing (docs/plans/demo-video.md).
  const CONNECTORS = [
    { id: 'google', name: 'Google Calendar', detail: 'Your events and free time' },
    { id: 'bcourses', name: 'bCourses', detail: 'Courses and assignments (demo account)' },
    { id: 'iphone', name: 'iPhone', detail: 'Shield distracting apps on your phone too' },
  ];

  // What the import shows after both are connected, in order. ms is how long a line spins before it gets its check mark.
  const IMPORT_LINES = [
    { text: 'Reading your courses', result: '6 courses', ms: 800 },
    { text: 'Reading assignments and deadlines', result: '9 assignments', ms: 900 },
    { text: 'Reading your calendar', result: '14 events', ms: 800 },
    { text: 'Placing your study blocks', ms: 800 },
  ];

  const COURSES = [
    { id: 'cs188', name: 'COMPSCI 188' },
    { id: 'econ1', name: 'ECON 1' },
    { id: 'rhetor10', name: 'RHETOR 10' },
    { id: 'datac8', name: 'DATA C8' },
    { id: 'math54', name: 'MATH 54' },
    { id: 'psych1', name: 'PSYCH 1' },
  ];

  // A fuller semester for the pitch (Jonas, 2026-12-07: "more courses and tasks"). All are due after the Computer Vision
  // project (due in 3 days), so the chat and the Next card still start there.
  const MORE_TODOS = [
    { title: 'Data 8 Lab 9: Bootstrapping', course: 'DATA C8', minutes: 45, in: 4, steps: ['Open the lab notebook', 'Run the first two cells', 'Answer question 1', 'Run the autograder'] },
    { title: 'COMPSCI 188 Quiz 12: Bayes Nets', course: 'COMPSCI 188', minutes: 30, in: 5, steps: ['Reread the lecture summary', 'Do one practice question', 'Take the quiz'] },
    { title: 'Math 54 Problem Set 11: Eigenvalues', course: 'MATH 54', minutes: 75, in: 6, steps: ['Read all problems once', 'Solve problem 1', 'Do the rest', 'Check one answer by hand'] },
    { title: 'Psych 1 Reading: Chapter 9, Memory', course: 'PSYCH 1', minutes: 40, in: 8, steps: ['Skim the headings', 'Read the first section', 'Write three key ideas'] },
    { title: 'ECON 1 Midterm 2 review sheet', course: 'ECON 1', minutes: 90, in: 9, steps: ['List the topics', 'Do the practice midterm', 'Mark what to review'] },
    { title: 'RHETOR 10 Reading response 6', course: 'RHETOR 10', minutes: 30, in: 10, steps: ['Read the article', 'Write one paragraph response'] },
  ];

  // The simulated call. who: ai | you. ms is the pause before the line appears.
  const CALL_SCRIPT = [
    { who: 'ai', text: "Hi Taylor, it's Concentr8. I saw you drifted for a moment.", ms: 900 },
    { who: 'ai', text: 'That was good, you held your focus for a while first. It happens to everyone.', ms: 2600 },
    { who: 'ai', text: 'I recommend you hop into a body doubling room. Working next to others makes it easier.', ms: 3200 },
    { who: 'you', text: 'Okay, let us do that.', ms: 3200 },
    { who: 'ai', text: 'Opening a room with Alex from COMPSCI 188.', ms: 1800 },
  ];

  const clock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  const addDays = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  // Courses, to-dos (with steps and due dates) that the import adds. today is "YYYY-MM-DD".
  function importPlan(todos, today) {
    return { courses: COURSES, tasks: [...todos, ...MORE_TODOS].map((t) => ({ title: t.title, course: t.course, minutes: t.minutes, steps: t.steps, due: addDays(today, t.in) })) };
  }

  // The week before the video: six earlier sessions with fixed numbers. breathing says if the student breathed first.
  // Why fixed: the Report must read the same in every take. Times are Pacific winter time, like the app's day borders.
  const SEEDED_WEEK = [
    { back: 6, hour: 9, min: 24, breathing: true, kind: 'focus', task: 'Microeconomics Homework 2' },
    { back: 5, hour: 20, min: 9, breathing: false, kind: 'focus', task: 'Rhetoric Essay 2: Persuasive Writing' },
    { back: 4, hour: 10, min: 27, breathing: true, kind: 'room', task: 'Computer Vision Project: Object Detection' },
    { back: 3, hour: 21, min: 8, breathing: false, kind: 'focus', task: 'Microeconomics Homework 2' },
    { back: 2, hour: 9, min: 22, breathing: true, kind: 'room', task: 'Computer Vision Project: Object Detection' },
    { back: 1, hour: 15, min: 12, breathing: false, kind: 'focus', task: 'Rhetoric Essay 2: Persuasive Writing' },
  ];

  function seedSessions(today) {
    return SEEDED_WEEK.map((s, i) => {
      const day = addDays(today, -s.back);
      const startedAt = Date.parse(`${day}T${String(s.hour).padStart(2, '0')}:00:00-08:00`);
      return { id: `demo-week-${i}`, taskId: '', taskTitle: s.task, startedAt, finishedAt: startedAt + s.min * 60000, focusMs: s.min * 60000, steps: [], breathing: s.breathing, kind: s.kind };
    });
  }

  // The Report diagrams, worked out from the sessions so the numbers always agree with the charts.
  // kind is "focus" (alone) or "room" (body doubling). Returns numbers and box chains only, the drawing is in mount().
  function insights(records) {
    const avg = (list) => (list.length ? Math.round(list.reduce((n, r) => n + r.focusMs, 0) / list.length / 60000) : 0);
    const hourOf = (r) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(new Date(r.startedAt)));
    const bands = [
      { label: 'Morning', list: records.filter((r) => hourOf(r) < 12) },
      { label: 'Afternoon', list: records.filter((r) => hourOf(r) >= 12 && hourOf(r) < 18) },
      { label: 'Evening', list: records.filter((r) => hourOf(r) >= 18) },
    ].map((b) => ({ label: b.label, avg: avg(b.list), count: b.list.length })).filter((b) => b.count);
    const best = bands.reduce((top, b) => (!top || b.avg > top.avg ? b : top), null);
    const room = avg(records.filter((r) => r.kind === 'room'));
    const bars = {
      breathing: [{ label: 'With breathing', value: avg(records.filter((r) => r.breathing)), tone: 'breathing' }, { label: 'Without', value: avg(records.filter((r) => !r.breathing)), tone: 'break' }],
      mode: [{ label: 'Body doubling', value: room, tone: 'room' }, { label: 'Alone', value: avg(records.filter((r) => r.kind !== 'room')), tone: 'focus' }],
      bands: bands.map((b) => ({ label: b.label, value: b.avg, tone: b.label === (best && best.label) ? 'focus' : 'break' })),
    };
    const pattern = [{ tone: 'breathing', title: 'Breathing exercise', min: 1 }, { tone: 'room', title: 'Body doubling', min: room }, { tone: 'break', title: 'Break', min: 5 }];
    const next = [...pattern, { tone: 'focus', title: 'Focus alone', min: 25 }];
    return { bars, pattern, next, when: best ? best.label.toLowerCase() : 'morning', sentence: 'It always helps you when you take a breath.' };
  }

  const api = { CONNECTORS, IMPORT_LINES, COURSES, CALL_SCRIPT, DEMO_FOCUS_MINUTES, ROOM_SECONDS, FIRST_LINE, SECOND_LINE, importPlan, seedSessions, insights, clock, mount };
  if (typeof document === 'undefined') return api;

  // ---------- In the browser ----------
  function mount(win) {
    const demo = win.Concentr8Demo;
    if (!demo || !demo.staged || !demo.staged()) return;
    const doc = win.document;
    const $ = (sel, root = doc) => root.querySelector(sel);
    const el = (tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const app = () => win.Articul8;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

    let lastBlocks = 0;
    let blocksToday = 0;
    let roomLeft = 0;
    let roomTimer = null;

    const style = el('style', '', `
      .demo-scene{position:fixed;inset:0;z-index:80;background:var(--bg);display:grid;place-items:center;animation:demo-in var(--dur-slow) var(--ease)}
      @keyframes demo-in{from{opacity:0}to{opacity:1}}
      .demo-card{width:min(480px,92vw);display:grid;gap:var(--space-4);justify-items:center;text-align:center}
      .demo-card h1{font-family:var(--font-display);font-size:var(--text-xl);font-weight:var(--weight-bold)}
      .demo-card p{color:var(--muted)}
      .demo-card input{width:100%;padding:12px 14px;border:1px solid var(--control);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-md)}
      .demo-primary{min-height:var(--size-main);padding:0 var(--space-6);border:1px solid var(--action-border);border-radius:var(--radius-control);background:var(--action);color:var(--action-ink);font-weight:var(--weight-medium);font-size:var(--text-md)}
      .demo-primary:hover{background:var(--action-hover)}
      .demo-secondary{min-height:40px;white-space:nowrap;padding:0 var(--space-5);border:1px solid var(--control);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-md)}
      .demo-secondary[disabled]{color:var(--muted)}
      .demo-lines{width:100%;display:grid;gap:var(--space-3);text-align:left;margin:var(--space-3) 0}
      .demo-line{display:flex;align-items:center;gap:var(--space-3);font-size:var(--text-md);opacity:.35;transition:opacity var(--dur-base)}
      .demo-line.on{opacity:1}.demo-line .mark{width:22px;height:22px;border-radius:50%;border:2px solid var(--control);display:grid;place-items:center;font-size:13px;flex-shrink:0}
      .demo-line.on .mark{border-top-color:var(--action);animation:demo-spin .8s linear infinite}
      .demo-line.done .mark{animation:none;background:var(--action);border-color:var(--action);color:var(--action-ink)}
      .demo-line .result{margin-left:auto;color:var(--muted);font-size:var(--text-sm)}
      @keyframes demo-spin{to{transform:rotate(360deg)}}
      .demo-connect{width:100%;display:grid;gap:var(--space-3);text-align:left}
      .demo-connect-row{display:flex;align-items:center;gap:var(--space-4);padding:var(--space-4);border:1px solid var(--line);border-radius:var(--radius-panel);background:var(--surface)}
      .demo-connect-row strong{display:block;font-weight:var(--weight-medium)}.demo-connect-row span.sub{color:var(--muted);font-size:var(--text-sm)}
      .demo-connect-row .demo-secondary{margin-left:auto}
      .demo-connect-row.linked .demo-secondary{border-color:var(--action);color:var(--action)}
      #demo-toast{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:90;background:var(--ink);color:var(--bg);padding:12px 20px;border-radius:var(--radius-panel);font-size:var(--text-md);box-shadow:0 6px 20px var(--shadow-color)}
      #demo-iphone{position:fixed;top:16px;right:20px;z-index:60;display:flex;align-items:center;gap:var(--space-2);padding:8px 14px;border:1px solid var(--line);border-radius:var(--radius-pill);background:var(--surface);font-size:var(--text-sm);box-shadow:0 2px 10px var(--shadow-color)}
      #demo-iphone::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--progress)}
      #demo-help{position:fixed;right:92px;bottom:20px;z-index:60;min-height:44px;padding:0 var(--space-5);border:1px solid var(--control);border-radius:var(--radius-pill);background:var(--surface);box-shadow:0 2px 10px var(--shadow-color);font-size:var(--text-md)}
      #demo-help:hover{border-color:var(--action)}
      .demo-avatar{width:84px;height:84px;border-radius:50%;background:var(--action);color:var(--action-ink);display:grid;place-items:center;font-size:32px;font-weight:var(--weight-bold);position:relative}
      .demo-avatar.ringing::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:2px solid var(--action);animation:demo-ring 1.2s ease-out infinite}
      @keyframes demo-ring{from{transform:scale(.85);opacity:.9}to{transform:scale(1.35);opacity:0}}
      .demo-transcript{width:100%;display:grid;gap:var(--space-3);text-align:left;min-height:220px;align-content:start}
      .demo-say{max-width:88%;padding:10px 14px;border-radius:var(--radius-panel);background:var(--surface-sunken);animation:demo-in var(--dur-base) var(--ease)}
      .demo-say.you{justify-self:end;background:var(--action);color:var(--action-ink)}
      #demo-room-clock{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:60;background:var(--ink);color:var(--bg);padding:8px 16px;border-radius:var(--radius-pill);font-size:var(--text-md);font-variant-numeric:tabular-nums}
      .demo-done .ring{width:120px;height:120px}
      .demo-done .ring circle{fill:none;stroke:var(--action);stroke-width:6;stroke-linecap:round;stroke-dasharray:326;stroke-dashoffset:326;animation:demo-draw .9s .2s var(--ease) forwards}
      .demo-done .ring path{fill:none;stroke:var(--action);stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:70;stroke-dashoffset:70;animation:demo-draw .5s 1s var(--ease) forwards}
      @keyframes demo-draw{to{stroke-dashoffset:0}}
      .demo-confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none}
      .demo-confetti i{position:absolute;top:-20px;width:9px;height:16px;border-radius:2px;animation:demo-fall 3.2s ease-in forwards}
      @keyframes demo-fall{to{transform:translate(var(--dx),105vh) rotate(var(--rot))}}
      .demo-flow{display:flex;flex-wrap:wrap;align-items:center;gap:var(--space-3);margin-top:var(--space-3)}
      .demo-arrow{width:32px;height:16px;color:var(--control);flex-shrink:0}
      .demo-box{display:grid;gap:2px;min-width:140px;padding:var(--space-3) var(--space-4);border-radius:var(--radius-panel);border:1px solid var(--line)}
      .demo-box span{font-size:var(--text-sm)}.demo-box strong{font-size:var(--text-lg);font-weight:var(--weight-medium)}
      .tone-breathing{background:var(--progress-soft);color:var(--ink)}
      .tone-focus{background:var(--action);color:var(--action-ink)}
      .tone-room{background:var(--ink);color:var(--bg)}
      .tone-break{background:var(--surface-muted);color:var(--ink)}
      .demo-next{border-color:var(--action)}
      .demo-bars{display:grid;gap:var(--space-3);margin-top:var(--space-3)}
      .demo-bar{display:grid;grid-template-columns:110px 1fr 64px;align-items:center;gap:var(--space-3);font-size:var(--text-sm)}
      .demo-bar .track{height:18px;border-radius:var(--radius-pill);background:var(--surface-muted);overflow:hidden}
      .demo-bar .track i{display:block;height:100%;border-radius:var(--radius-pill)}
      .demo-bar strong{text-align:right;font-weight:var(--weight-medium)}
      .demo-line-last{grid-column:1/-1;color:var(--muted);font-size:var(--text-sm)}
      #demo-director{position:fixed;left:12px;bottom:12px;z-index:95;background:var(--surface);border:1px solid var(--control);border-radius:var(--radius-panel);padding:10px;display:grid;gap:6px;font-size:var(--text-sm)}
      #demo-director button{text-align:left;border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:4px 10px}
    `);
    doc.head.append(style);

    // ----- Scenes -----
    let scene = null;
    function closeScene() { if (scene) { scene.remove(); scene = null; } }
    function openScene(html, cls = '') { closeScene(); scene = el('div', 'demo-scene', `<div class="demo-card ${cls}">${html}</div>`); scene.setAttribute('role', 'dialog'); scene.setAttribute('aria-modal', 'true'); doc.body.append(scene); return scene; }
    function toast(text, ms = 4000) {
      $('#demo-toast')?.remove();
      const t = el('div', '', ''); t.id = 'demo-toast'; t.textContent = text; t.setAttribute('role', 'status'); doc.body.append(t);
      setTimeout(() => t.remove(), ms);
    }

    function showSignIn() {
      const s = openScene(`<h1>Concentr8</h1><p>Focus on what matters. Together.</p>
        <input type="email" value="taylor.demo@university.edu" aria-label="University email" autocomplete="off">
        <button class="demo-primary" type="button" data-demo-signin>Sign in</button>`);
      $('[data-demo-signin]', s).addEventListener('click', async (e) => {
        e.target.textContent = 'Signing in…'; e.target.disabled = true;
        await wait(900);
        app().change((st) => { st.profile = { ...st.profile, name: 'Taylor', email: 'taylor.demo@university.edu' }; st.onboarding = { ...st.onboarding, calendar: 'skipped' }; }, 'profile');
        showConnect();
      });
    }

    // Both buttons are fake: they only spin and turn into "Connected". Nothing is read from Google or bCourses.
    function showConnect() {
      const rows = CONNECTORS.map((c) => `<div class="demo-connect-row" data-connector="${c.id}"><div><strong>${esc(c.name)}</strong><span class="sub">${esc(c.detail)}</span></div><button class="demo-secondary" type="button">Connect</button></div>`).join('');
      const s = openScene(`<h1>Connect your semester</h1><p>Concentr8 plans around what you already have.</p><div class="demo-connect">${rows}</div>`);
      const linked = new Set();
      s.querySelectorAll('.demo-connect-row').forEach((row) => {
        const button = $('button', row);
        button.addEventListener('click', async () => {
          button.disabled = true; button.textContent = 'Connecting…';
          await wait(900);
          row.classList.add('linked'); button.textContent = '✓ Connected';
          linked.add(row.dataset.connector);
          if (linked.size === CONNECTORS.length) { await wait(700); showImport(); }
        });
      });
    }

    function seedImport() {
      const a = app();
      const plan = importPlan(demo.todos, localDate());
      a.change((st) => { plan.courses.forEach((c) => { if (!st.courses.some((x) => x.name === c.name)) st.courses.push({ id: c.id, name: c.name, why: '', source: 'demo' }); }); }, 'courses');
      plan.tasks.forEach((t) => {
        const id = a.upsertTask({ title: t.title, course: t.course, estimatedMinutes: t.minutes, steps: t.steps.map((text) => ({ id: a.uid(), text, done: false })) }, 'tasks');
        try { a.saveEvent({ title: t.title, kind: 'deadline', start: `${t.due}T17:00`, end: `${t.due}T17:00`, allDay: false, taskId: id, notes: '' }); } catch (_) { /* a bad date only means no deadline */ }
      });
    }

    async function showImport() {
      const rows = IMPORT_LINES.map((l) => `<div class="demo-line"><span class="mark"></span><span>${l.text}</span><span class="result"></span></div>`).join('');
      const s = openScene(`<h1>Bringing in your semester</h1><p>Your courses, deadlines and calendar. Nothing to type.</p><div class="demo-lines">${rows}</div>`);
      const lines = [...s.querySelectorAll('.demo-line')];
      for (let i = 0; i < IMPORT_LINES.length; i++) {
        lines[i].classList.add('on');
        await wait(IMPORT_LINES[i].ms);
        lines[i].classList.add('done');
        lines[i].querySelector('.mark').textContent = '✓';
        if (IMPORT_LINES[i].result) lines[i].querySelector('.result').textContent = IMPORT_LINES[i].result;
        if (i === 0) seedImport();
      }
      await wait(500);
      const done = el('button', 'demo-primary', 'Open my week'); done.type = 'button';
      done.addEventListener('click', () => { closeScene(); try { win.Product.go('Home'); } catch (_) { /* Home is the start page anyway */ } });
      $('.demo-card', s).append(done);
      done.focus();
    }

    // ----- The chat: types the line like a student and sends it. The answers come from Concentr8Demo.reply. -----
    async function say(text) {
      try { win.Product.go('Home'); } catch (_) { /* already there */ }
      await wait(300);
      const box = $('#main-composer textarea');
      if (!box) { toast('Open the chat on Home first.'); return; }
      box.focus(); box.value = '';
      for (const ch of text) { box.value += ch; box.dispatchEvent(new Event('input', { bubbles: true })); await wait(38); }
      await wait(350);
      box.form.requestSubmit();
    }

    function startSession() {
      const a = app();
      const first = demo.todos[0].title;
      const task = a.state.tasks.find((t) => t.title === first && !t.done) || a.state.tasks.find((t) => !t.done);
      if (!task) { showImport(); return; }
      win.FocusUI.start({ taskId: task.id, minutes: DEMO_FOCUS_MINUTES, selected: ['breathing', 'timer', 'block', 'music'], origin: 'Home' });
    }
    win.addEventListener('concentr8-demo-go', startSession);

    function onBlock(target) {
      blocksToday += 1;
      const a = app().state.activeSession;
      toast(`Closed ${target || 'That site'}. Back to "${a ? a.taskTitle : 'your work'}". Your iPhone shields it too.`, 4500);
    }

    // ----- The "I can't focus" button, only while the focus phase runs -----
    const help = el('button', '', "I can't focus"); help.id = 'demo-help'; help.type = 'button'; help.hidden = true;
    help.addEventListener('click', showCall);
    doc.body.append(help);
    function paintHelp() {
      const a = app() && app().state.activeSession;
      const phase = a && a.phases && a.phases[a.index];
      help.hidden = !(a && a.status === 'running' && phase && phase.kind === 'focus' && !scene && !roomTimer);
    }

    // ----- The iPhone chip: tells the viewer the phone follows the session. The phone itself is filmed with screen sharing. -----
    const phoneChip = el('div', '', ''); phoneChip.id = 'demo-iphone'; phoneChip.hidden = true; phoneChip.setAttribute('role', 'status');
    doc.body.append(phoneChip);
    function paintPhoneChip() {
      const a = app() && app().state.activeSession;
      // Why only when linked: without the account link nothing reaches the phone, so the chip must not claim it.
      const linked = Boolean(win.Concentr8 && win.Concentr8.isSignedIn && win.Concentr8.isSignedIn());
      const on = linked && Boolean(a && a.status !== 'review') && !scene && !roomTimer;
      phoneChip.hidden = !on;
      if (on) phoneChip.textContent = `iPhone synced · ${(app().state.tools.blockedApps || []).length} apps shielded`;
    }

    // ----- The call (simulated) -----
    async function showCall() {
      const s = openScene(`<div class="demo-avatar ringing" aria-hidden="true">C8</div><h1>Concentr8 is calling</h1><p class="demo-state">Ringing…</p><div class="demo-transcript" aria-live="polite"></div>`);
      await wait(1800);
      $('.demo-avatar', s).classList.remove('ringing');
      $('h1', s).textContent = 'On the call';
      $('.demo-state', s).textContent = 'Connected';
      const box = $('.demo-transcript', s);
      for (const line of CALL_SCRIPT) {
        await wait(line.ms);
        if (scene !== s) return;
        box.append(el('div', `demo-say ${line.who}`, esc(line.text)));
      }
      await wait(1400);
      if (scene === s) joinRoom();
    }

    // ----- The focus room with a countdown -----
    function roomClock() {
      let pill = $('#demo-room-clock');
      if (!pill) { pill = el('div', '', ''); pill.id = 'demo-room-clock'; pill.setAttribute('role', 'timer'); doc.body.append(pill); }
      pill.textContent = `Focus room · ${clock(roomLeft * 1000)}`;
    }
    function joinRoom() {
      const a = app().state.activeSession;
      if (a && a.status !== 'review') win.FocusUI.finish();
      closeScene();
      try { win.BodyRooms.join('alex', 'COMPSCI 188', true); } catch (_) { toast('Open Body Doubling in the Toolbox.'); }
      roomLeft = ROOM_SECONDS;
      roomClock();
      clearInterval(roomTimer);
      roomTimer = setInterval(() => { roomLeft -= 1; roomClock(); if (roomLeft <= 0) celebrate(); }, 1000);
    }

    // ----- Celebration, then the Report -----
    // The real session of the take is only seconds long, so the Report gets one believable session of today instead.
    function recordToday() {
      const minutes = 25;
      const now = Date.now();
      const first = (demo.todos[0].steps || [])[0] || 'First step';
      app().change((st) => {
        st.sessions = st.sessions.filter((r) => r.id !== 'demo-today' && !String(r.id).startsWith('demo-week-') && !(r.finishedAt > now - 3600000));
        st.sessions.push(...seedSessions(localDate()));
        st.sessions.push({ id: 'demo-today', taskId: '', taskTitle: demo.todos[0].title, startedAt: now - minutes * 60000, finishedAt: now, focusMs: minutes * 60000, steps: [{ id: 'demo-step', text: first }], breathing: true, kind: 'room' });
        if (st.activeSession && st.activeSession.status === 'review') st.activeSession = null;
      }, 'sessions');
      return minutes;
    }
    function celebrate() {
      clearInterval(roomTimer); roomTimer = null;
      $('#demo-room-clock')?.remove();
      try { win.BodyRooms.leave(); } catch (_) { /* nothing to leave */ }
      const a = app().state.activeSession;
      if (a && a.status !== 'review') win.FocusUI.finish();
      const minutes = recordToday();
      const parts = [`${minutes} minutes focused`, '1 breathing exercise'];
      if (blocksToday) parts.push(`${blocksToday} ${blocksToday === 1 ? 'distraction' : 'distractions'} stopped`);
      const confetti = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 29) % 100}%;background:${['var(--action)', 'var(--progress)', 'var(--ink)', 'var(--control)'][i % 4]};--dx:${((i * 37) % 160) - 80}px;--rot:${(i * 83) % 720}deg;animation-delay:${(i % 9) * 0.12}s"></i>`).join('');
      const s = openScene(`<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><path d="M38 62l16 16 30-34"/></svg>
        <h1>Great, your study today</h1><p>${esc(parts.join(' · '))}</p><button class="demo-primary" type="button">See your report</button>`, 'demo-done');
      s.append(el('div', 'demo-confetti', confetti));
      const go = $('button', s);
      go.addEventListener('click', () => { closeScene(); try { win.Product.go('Data'); } catch (_) { toast('Open the Report page.'); } });
      go.focus();
    }

    // ----- Report: diagrams, no walls of text. Boxes joined by arrows, coloured bars, one short line at the bottom. -----
    const arrow = '<svg class="demo-arrow" viewBox="0 0 32 16" aria-hidden="true"><path d="M2 8h24M20 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const flow = (steps) => `<div class="demo-flow">${steps.map((st, i) => `${i ? arrow : ''}<div class="demo-box tone-${st.tone}"><span>${esc(st.title)}</span><strong>${st.min} min</strong></div>`).join('')}</div>`;
    const bars = (items) => { const max = Math.max(1, ...items.map((b) => b.value)); return `<div class="demo-bars">${items.map((b) => `<div class="demo-bar"><span>${esc(b.label)}</span><div class="track"><i class="tone-${b.tone}" style="width:${Math.round(b.value / max * 100)}%"></i></div><strong>${b.value} min</strong></div>`).join('')}</div>`; };
    function paintInsights() {
      const grid = $('.report-grid');
      if (!grid || $('#demo-insights')) return;
      const records = app().state.sessions.filter((r) => typeof r.breathing === 'boolean');
      if (!records.length) return;
      const d = insights(records);
      const card = el('div', '', `
        <section class="report-card report-wide"><h2>What works for you</h2>${flow(d.pattern)}</section>
        <section class="report-card report-wide demo-next"><h2>Suggested for tomorrow ${esc(d.when)}</h2>${flow(d.next)}</section>
        <section class="report-card"><h2>Breathing first</h2>${bars(d.bars.breathing)}</section>
        <section class="report-card"><h2>Body doubling or alone</h2>${bars(d.bars.mode)}</section>
        <section class="report-card report-wide"><h2>Time of day</h2>${bars(d.bars.bands)}</section>
        `);
      grid.prepend(...card.children);
      // The one sentence goes to the very bottom, small. The marker tells the next tick that the diagrams are already there.
      const last = el('p', 'demo-line-last', esc(d.sentence)); last.id = 'demo-insights';
      grid.append(last);
    }

    // ----- Director -----
    let panel = null;
    function togglePanel() {
      if (panel) { panel.remove(); panel = null; return; }
      panel = el('div', '', ['1 Sign in', '2 Connect', '3 Chat: ten minutes', '4 Chat: ok do it', '5 Fake a block', '6 The call', '7 Focus room', '8 Celebration', '9 Skip ahead', '0 Start over'].map((t) => `<button type="button" data-demo-act="${t[0]}">${t}</button>`).join(''));
      panel.id = 'demo-director'; doc.body.append(panel);
      panel.addEventListener('click', (e) => { const b = e.target.closest('[data-demo-act]'); if (b) run(b.dataset.demoAct); });
    }
    function skip() {
      if (roomTimer) { roomLeft = 1; return; }
      const a = app().state.activeSession;
      if (a && a.status !== 'review') win.FocusUI.advance();
    }
    function startOver() {
      closeScene(); clearInterval(roomTimer); roomTimer = null; $('#demo-room-clock')?.remove();
      app().reset(); seedSettings(); blocksToday = 0; showSignIn();
    }
    function run(act) {
      ({ 1: showSignIn, 2: showConnect, 3: () => say(FIRST_LINE), 4: () => say(SECOND_LINE), 5: () => onBlock('youtube.com'), 6: showCall, 7: joinRoom, 8: celebrate, 9: skip, 0: startOver })[act]?.();
    }
    doc.addEventListener('keydown', (e) => {
      if (!e.altKey) return;
      if (e.code === 'KeyD') { e.preventDefault(); togglePanel(); return; }
      const m = /^Digit([0-9])$/.exec(e.code);
      if (m) { e.preventDefault(); run(m[1]); }
    });

    // Real blocks of the Demo app (app/desktop/blocker.js) show the same banner.
    if (win.concentr8Desktop && win.concentr8Desktop.onChange) {
      win.concentr8Desktop.onChange((status) => {
        if (status.blocks > lastBlocks) onBlock(status.lastTarget);
        lastBlocks = status.blocks || 0;
      });
    }

    // The same settings every take: a short focus time and the block list.
    function seedSettings() {
      app().change((st) => {
        st.settings = { ...st.settings, focusMinutes: DEMO_FOCUS_MINUTES };
        st.tools.blockedApps = ['YouTube', 'Instagram', 'TikTok', 'Reddit', 'Netflix'];
      }, 'settings');
    }

    // ----- Start -----
    function begin() {
      if (!app()) { setTimeout(begin, 50); return; }
      let fresh = true;
      try { fresh = win.sessionStorage.getItem('concentr8-demo-stage-v2') !== '1'; win.sessionStorage.setItem('concentr8-demo-stage-v2', '1'); } catch (_) { /* then every load starts over */ }
      if (fresh) { app().reset(); seedSettings(); showSignIn(); }
      setInterval(() => { paintHelp(); paintPhoneChip(); paintInsights(); }, 300);
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', begin); else begin();
    win.Concentr8DemoStage = { run, onBlock };
  }

  return api;
});
