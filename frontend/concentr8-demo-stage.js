/* AI-GENERATED: no wireframe needed, only the video demo shows these parts (plan: docs/plans/demo-video.md, ADR 0067).
   Purpose: the staged demo for the product video. It only runs for a link ending in ?demo=video (the Demo app opens that link).
   It plays the story: sign in, import the semester through the university VPN, a bear companion, breathing, a focus session
   with blocking, the phone mirroring the Mac, and the focus room with classmates. Everything is fake data, nothing leaves the computer.
   Called by: frontend/index.html (script tag after onboarding.js) and frontend/test/demo-stage.test.js (pure parts in Node).
   Calls: window.Concentr8Demo (staged, todos), window.Articul8 (state, change, upsertTask, saveEvent, reset), window.FocusUI.start/finish,
          window.BodyRooms.join, window.concentr8Desktop.onChange (real blocks from the Demo app). No server, no account.
   Keys (the director, hidden by default, Alt+D shows the panel): Alt+1 sign in, Alt+2 import, Alt+3 start session,
          Alt+4 fake a block (the Demo app blocks for real), Alt+5 phone, Alt+6 next day in the focus room, Alt+0 start over. */
(function (root, factory) {
  const stage = factory();
  if (typeof module === 'object' && module.exports) module.exports = stage;
  if (root && root.document) stage.mount(root);
})(typeof window === 'undefined' ? null : window, function () {
  // ---------- Pure parts (tested in Node) ----------
  const DEMO_FOCUS_MINUTES = 3; // Why 3: long enough to show the timer and the blocker, short enough for a five minute video.
  const SHOWN_MS = 6000; // how long the block reaction (bear, banner, phone shield) stays

  // What the import screen shows, in order. ms is how long a line spins before it gets its check mark.
  const IMPORT_LINES = [
    { text: 'Connecting through the university VPN', ms: 1100 },
    { text: 'Signed in to bCourses', ms: 800 },
    { text: 'Reading your courses', result: '3 courses', ms: 900 },
    { text: 'Reading assignments and deadlines', result: '3 assignments', ms: 1000 },
    { text: 'Reading your calendar', result: '9 events', ms: 900 },
    { text: 'Placing your study blocks', ms: 900 },
  ];

  const COURSES = [
    { id: 'cs188', name: 'COMPSCI 188' },
    { id: 'econ1', name: 'ECON 1' },
    { id: 'rhetor10', name: 'RHETOR 10' },
  ];

  // The bear's mood from what is going on. Pure, so every rule has a test.
  function petMood({ signedIn, session, blockedAt, now }) {
    if (!signedIn) return 'sleep';
    if (blockedAt && now - blockedAt < SHOWN_MS) return 'alarm';
    if (!session) return 'idle';
    if (session.status === 'review') return 'happy';
    const kind = session.phases && session.phases[session.index] ? session.phases[session.index].kind : '';
    if (session.status === 'running' && kind === 'breathing') return 'breathe';
    if (session.status === 'running' && kind === 'focus') return 'focus';
    return 'idle';
  }

  const BUBBLES = {
    sleep: 'Zzz… sign in to wake me up.',
    idle: 'Ready when you are.',
    breathe: 'Breathe in with me…',
    focus: "You've got this. I guard the door.",
    alarm: 'Caught it! Back to your work.',
    happy: 'Great session! Tomorrow we study with friends.',
  };

  const clock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  // What the phone shows. The phone mirrors the Mac: same session, and a shield when the Mac just closed a distraction.
  function phoneView({ session, task, blockedAt, blockedTarget, now }) {
    if (blockedAt && now - blockedAt < SHOWN_MS) {
      return { kind: 'shield', title: 'Are you focused?', line: `${blockedTarget || 'That site'} is blocked while you work on "${task}".` };
    }
    if (session && session.status !== 'review') {
      const phase = session.phases && session.phases[session.index];
      const spent = (session.phaseElapsedMs || 0) + (session.status === 'running' && session.phaseStartedAt ? now - session.phaseStartedAt : 0);
      const left = phase && phase.seconds ? phase.seconds * 1000 - spent : 0;
      return { kind: 'session', title: phase && phase.kind === 'breathing' ? 'Breathing' : 'Focus session', line: task, clock: clock(left) };
    }
    return { kind: 'home', title: 'Next up', line: task || 'Nothing planned yet' };
  }

  // Courses, to-dos (with steps and due dates) and the calendar deadlines that the import adds. today is "YYYY-MM-DD".
  function importPlan(todos, today) {
    const addDays = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    return { courses: COURSES, tasks: todos.map((t) => ({ title: t.title, course: t.course, minutes: t.minutes, steps: t.steps, due: addDays(today, t.in) })) };
  }

  const api = { IMPORT_LINES, COURSES, DEMO_FOCUS_MINUTES, SHOWN_MS, BUBBLES, petMood, phoneView, importPlan, clock, mount };
  if (typeof document === 'undefined') return api;

  // ---------- In the browser ----------
  function mount(win) {
    const demo = win.Concentr8Demo;
    if (!demo || !demo.staged || !demo.staged()) return;
    const doc = win.document;
    const $ = (sel, root = doc) => root.querySelector(sel);
    const el = (tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const app = () => win.Articul8;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

    let signedIn = false;
    let blockedAt = 0;
    let blockedTarget = '';
    let lastBlocks = 0;

    // ----- The bear: an original round cub in the colours of the app icon. -----
    const BEAR = `<svg viewBox="0 0 120 120" aria-hidden="true">
      <g class="bear-body">
        <circle cx="33" cy="35" r="15" fill="#875b4f"/><circle cx="33" cy="35" r="7" fill="#bb8f78"/>
        <circle cx="87" cy="35" r="15" fill="#875b4f"/><circle cx="87" cy="35" r="7" fill="#bb8f78"/>
        <ellipse cx="60" cy="67" rx="41" ry="37" fill="#875b4f"/>
        <ellipse cx="60" cy="80" rx="18" ry="14" fill="#f0a057"/>
        <ellipse cx="60" cy="73" rx="8" ry="6" fill="#2d2d2d"/>
        <path class="mouth" d="M52 84 Q60 91 68 84" fill="none" stroke="#2d2d2d" stroke-width="3" stroke-linecap="round"/>
        <g class="eyes-open"><circle cx="43" cy="62" r="5.5" fill="#181818"/><circle cx="77" cy="62" r="5.5" fill="#181818"/></g>
        <g class="eyes-closed"><path d="M37 63 Q43 68 49 63" fill="none" stroke="#181818" stroke-width="3.5" stroke-linecap="round"/><path d="M71 63 Q77 68 83 63" fill="none" stroke="#181818" stroke-width="3.5" stroke-linecap="round"/></g>
        <g class="eyes-wide"><circle cx="43" cy="62" r="7.5" fill="#fff"/><circle cx="77" cy="62" r="7.5" fill="#fff"/><circle cx="43" cy="62" r="3.5" fill="#181818"/><circle cx="77" cy="62" r="3.5" fill="#181818"/></g>
        <g class="cheeks"><circle cx="31" cy="76" r="5" fill="#e98c7a" opacity=".6"/><circle cx="89" cy="76" r="5" fill="#e98c7a" opacity=".6"/></g>
      </g>
      <text class="zzz" x="88" y="26" font-size="16" font-weight="700" fill="#655445">z</text>
      <text class="bang" x="54" y="18" font-size="26" font-weight="700" fill="#9b2948">!</text>
    </svg>`;

    // mood: sleep | idle | breathe | focus | alarm | happy (same names as petMood); the CSS below draws the face for it.
    const bear = (cls, mood) => `<div class="${cls} bear-wrap" data-mood="${mood}">${BEAR}</div>`;

    const style = el('style', '', `
      #demo-pet{position:fixed;right:20px;bottom:20px;z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none;transition:right .3s var(--ease)}
      body.demo-phone-open #demo-pet{bottom:580px}
      body.demo-phone-open .app{width:calc(100vw - 300px)} /* the phone sits beside the app, never on top of it */
      #demo-pet .bubble{background:var(--surface);border:1px solid var(--control);border-radius:var(--radius-panel);padding:8px 12px;font-size:var(--text-sm);max-width:230px;box-shadow:0 2px 10px var(--shadow-color)}
      #demo-pet .bear{width:84px;height:84px;filter:drop-shadow(0 3px 4px var(--shadow-color))}
      .bear-wrap svg{width:100%;height:100%}
      .bear-wrap .eyes-closed,.bear-wrap .eyes-wide,.bear-wrap .zzz,.bear-wrap .bang,.bear-wrap .cheeks{display:none}
      [data-mood=sleep] .eyes-open,[data-mood=breathe] .eyes-open,[data-mood=happy] .eyes-open{display:none}
      [data-mood=sleep] .eyes-closed,[data-mood=breathe] .eyes-closed,[data-mood=happy] .eyes-closed{display:block}
      [data-mood=alarm] .eyes-open{display:none}[data-mood=alarm] .eyes-wide,[data-mood=alarm] .bang{display:block}
      [data-mood=sleep] .zzz{display:block}[data-mood=happy] .cheeks{display:block}
      #demo-pet .bear-body{transform-origin:60px 100px;animation:pet-bob 3.2s ease-in-out infinite}
      [data-mood=breathe] .bear-body{animation:pet-breathe 8s ease-in-out infinite}
      [data-mood=focus] .bear-body{animation:pet-bob 5s ease-in-out infinite}
      [data-mood=alarm] .bear-body{animation:pet-shake .35s ease-in-out 4}
      [data-mood=happy] .bear-body{animation:pet-jump .7s ease-in-out infinite}
      @keyframes pet-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
      @keyframes pet-breathe{0%,100%{transform:scale(.94)}50%{transform:scale(1.08)}}
      @keyframes pet-shake{0%,100%{transform:rotate(0)}25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}
      @keyframes pet-jump{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
      .demo-scene{position:fixed;inset:0;z-index:80;background:var(--bg);display:grid;place-items:center;animation:demo-in var(--dur-slow) var(--ease)}
      @keyframes demo-in{from{opacity:0}to{opacity:1}}
      .demo-card{width:min(460px,92vw);display:grid;gap:var(--space-4);justify-items:center;text-align:center}
      .demo-card h1{font-family:var(--font-display);font-size:var(--text-xl);font-weight:var(--weight-bold)}
      .demo-card p{color:var(--muted)}
      .demo-card .bear-big{width:120px;height:120px}
      .demo-card input{width:100%;padding:12px 14px;border:1px solid var(--control);border-radius:var(--radius-control);background:var(--surface);font-size:var(--text-md)}
      .demo-primary{min-height:var(--size-main);padding:0 var(--space-6);border:1px solid var(--action-border);border-radius:var(--radius-control);background:var(--action);color:var(--action-ink);font-weight:var(--weight-medium);font-size:var(--text-md)}
      .demo-primary:hover{background:var(--action-hover)}
      .demo-lines{width:100%;display:grid;gap:var(--space-3);text-align:left;margin:var(--space-3) 0}
      .demo-line{display:flex;align-items:center;gap:var(--space-3);font-size:var(--text-md);opacity:.35;transition:opacity var(--dur-base)}
      .demo-line.on{opacity:1}.demo-line .mark{width:22px;height:22px;border-radius:50%;border:2px solid var(--control);display:grid;place-items:center;font-size:13px;flex-shrink:0}
      .demo-line.on .mark{border-top-color:var(--action);animation:demo-spin .8s linear infinite}
      .demo-line.done .mark{animation:none;background:var(--action);border-color:var(--action);color:var(--action-ink)}
      .demo-line .result{margin-left:auto;color:var(--muted);font-size:var(--text-sm)}
      @keyframes demo-spin{to{transform:rotate(360deg)}}
      #demo-toast{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:90;background:var(--ink);color:var(--bg);padding:12px 20px;border-radius:var(--radius-panel);font-size:var(--text-md);box-shadow:0 6px 20px var(--shadow-color)}
      #demo-phone{position:fixed;right:20px;bottom:20px;width:262px;height:540px;z-index:70;border:8px solid var(--ink);border-radius:36px;background:var(--bg);overflow:hidden;box-shadow:0 12px 32px var(--shadow-color);display:flex;flex-direction:column}
      #demo-phone .bar{display:flex;justify-content:space-between;padding:10px 20px 0;font-size:var(--text-xs);font-weight:var(--weight-bold)}
      #demo-phone .screen{flex:1;display:grid;align-content:center;justify-items:center;gap:var(--space-3);padding:var(--space-5);text-align:center}
      #demo-phone .screen h2{font-size:var(--text-lg);font-weight:var(--weight-medium)}#demo-phone .screen p{color:var(--muted);font-size:var(--text-sm)}
      #demo-phone .big{font-size:48px;font-weight:300;font-variant-numeric:tabular-nums}
      #demo-phone .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
      #demo-phone .chip{border:1px solid var(--line);border-radius:var(--radius-pill);padding:2px 10px;font-size:var(--text-xs)}
      #demo-phone .link{font-size:var(--text-xs);color:var(--muted)}
      #demo-phone .screen.shield{background:var(--ink);color:var(--bg)}#demo-phone .screen.shield p{color:var(--surface-sunken)}
      #demo-phone .btn{border:0;border-radius:var(--radius-pill);padding:10px 20px;background:var(--surface);color:var(--ink);font-weight:var(--weight-medium);font-size:var(--text-sm)}
      #demo-phone .small-bear{width:64px;height:64px}
      #demo-director{position:fixed;left:12px;bottom:12px;z-index:95;background:var(--surface);border:1px solid var(--control);border-radius:var(--radius-panel);padding:10px;display:grid;gap:6px;font-size:var(--text-sm)}
      #demo-director button{text-align:left;border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:4px 10px}
    `);
    doc.head.append(style);

    // ----- Bear -----
    const pet = el('div', '', `<div class="bubble" role="status"></div>${bear('bear', 'sleep')}`);
    pet.id = 'demo-pet';
    pet.setAttribute('data-mood', 'sleep');
    doc.body.append(pet);
    let shownMood = '';
    let breathPhase = 0;
    function paintPet() {
      const a = app();
      const mood = petMood({ signedIn, session: a ? a.state.activeSession : null, blockedAt, now: Date.now() });
      let text = BUBBLES[mood];
      if (mood === 'breathe') { breathPhase = Math.floor(Date.now() / 4000) % 2; text = breathPhase ? 'Breathe out… slowly.' : 'Breathe in with me…'; }
      if (mood !== shownMood) { pet.setAttribute('data-mood', mood); shownMood = mood; }
      const bubble = $('.bubble', pet);
      if (bubble.textContent !== text) bubble.textContent = text;
    }

    // ----- Scenes -----
    let scene = null;
    function closeScene() { if (scene) { scene.remove(); scene = null; } }
    function openScene(html) { closeScene(); scene = el('div', 'demo-scene', `<div class="demo-card">${html}</div>`); scene.setAttribute('role', 'dialog'); scene.setAttribute('aria-modal', 'true'); doc.body.append(scene); return scene; }
    function toast(text, ms = 4000) {
      $('#demo-toast')?.remove();
      const t = el('div', '', ''); t.id = 'demo-toast'; t.textContent = text; t.setAttribute('role', 'status'); doc.body.append(t);
      setTimeout(() => t.remove(), ms);
    }

    function showSignIn() {
      signedIn = false;
      const s = openScene(`${bear('bear-big', 'happy')}<h1>Concentr8</h1><p>Focus on what matters. Together.</p>
        <input type="email" value="taylor.demo@university.edu" aria-label="University email" autocomplete="off">
        <button class="demo-primary" type="button" data-demo-signin>Sign in</button>`);
      $('[data-demo-signin]', s).addEventListener('click', async (e) => {
        e.target.textContent = 'Signing in…'; e.target.disabled = true;
        await wait(900);
        app().change((st) => { st.profile = { ...st.profile, name: 'Taylor', email: 'taylor.demo@university.edu' }; st.onboarding = { ...st.onboarding, calendar: 'skipped' }; }, 'profile');
        signedIn = true;
        showImport();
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
      const s = openScene(`${bear('bear-big', 'happy')}<h1>Bringing in your semester</h1><p>Your courses, deadlines and calendar. Nothing to type.</p><div class="demo-lines">${rows}</div>`);
      const lines = [...s.querySelectorAll('.demo-line')];
      for (let i = 0; i < IMPORT_LINES.length; i++) {
        lines[i].classList.add('on');
        await wait(IMPORT_LINES[i].ms);
        lines[i].classList.add('done');
        lines[i].querySelector('.mark').textContent = '✓';
        if (IMPORT_LINES[i].result) lines[i].querySelector('.result').textContent = IMPORT_LINES[i].result;
        if (i === 2) seedImport();
      }
      await wait(500);
      const done = el('button', 'demo-primary', 'Open my week'); done.type = 'button';
      done.addEventListener('click', () => { closeScene(); try { win.Product.go('Home'); } catch (_) { /* Home is the start page anyway */ } });
      $('.demo-card', s).append(done);
      done.focus();
    }

    async function nextDay() {
      const a = app().state.activeSession;
      if (a && a.status !== 'review') win.FocusUI.finish();
      const s = openScene(`<h1>The next day</h1><p>Studying alone is hard. Together it is easier.</p>`);
      await wait(2200);
      closeScene();
      try { win.BodyRooms.join('alex', 'COMPSCI 188', true); } catch (_) { toast('Open Body Doubling in the Toolbox.'); }
    }

    function startSession() {
      const a = app();
      const task = a.state.tasks.find((t) => !t.done);
      if (!task) { showImport(); return; }
      win.FocusUI.start({ taskId: task.id, minutes: DEMO_FOCUS_MINUTES, selected: ['breathing', 'timer', 'block', 'music'], origin: 'Home' });
    }

    function onBlock(target) {
      blockedAt = Date.now();
      blockedTarget = target || 'That site';
      const a = app().state.activeSession;
      toast(`Closed ${blockedTarget}. Back to "${a ? a.taskTitle : 'your work'}".`, 4500);
    }

    // ----- Phone -----
    let phone = null;
    function togglePhone() {
      if (phone) { phone.remove(); phone = null; doc.body.classList.remove('demo-phone-open'); return; }
      phone = el('div', '', ''); phone.id = 'demo-phone'; phone.setAttribute('aria-label', 'Phone preview');
      doc.body.append(phone); doc.body.classList.add('demo-phone-open');
      paintPhone();
    }
    let phoneKey = '';
    function paintPhone() {
      if (!phone) return;
      const a = app();
      const sess = a.state.activeSession;
      const next = a.state.tasks.find((t) => !t.done);
      const view = phoneView({ session: sess, task: sess ? sess.taskTitle : next && next.title, blockedAt, blockedTarget, now: Date.now() });
      const chips = (a.state.tools.blockedApps || []).slice(0, 6).map((n) => `<span class="chip">${n.replace(/[<>&]/g, '')}</span>`).join('');
      const key = JSON.stringify([view, chips]);
      if (key === phoneKey) return;
      phoneKey = key;
      const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
      const body = view.kind === 'shield'
        ? `<div class="screen shield">${bear('small-bear', 'alarm')}<h2>${esc(view.title)}</h2><p>${esc(view.line)}</p><button class="btn" type="button">Back to work</button></div>`
        : view.kind === 'session'
          ? `<div class="screen"><p class="link">Synced with your Mac</p><h2>${esc(view.title)}</h2><div class="big">${view.clock}</div><p>${esc(view.line)}</p><div class="chips">${chips}</div><p class="link">Apps are shielded</p></div>`
          : `<div class="screen">${bear('small-bear', 'idle')}<p>${esc(view.title)}</p><h2>${esc(view.line)}</h2><p class="link">Start on your Mac and this phone follows.</p></div>`;
      phone.innerHTML = `<div class="bar"><span>9:41</span><span>Concentr8</span></div>${body}`;
    }

    // ----- Director -----
    let panel = null;
    function togglePanel() {
      if (panel) { panel.remove(); panel = null; return; }
      panel = el('div', '', ['1 Sign in', '2 Import', '3 Start session', '4 Fake a block', '5 Phone', '6 Next day: focus room', '0 Start over'].map((t) => `<button type="button" data-demo-act="${t[0]}">${t}</button>`).join(''));
      panel.id = 'demo-director'; doc.body.append(panel);
      panel.addEventListener('click', (e) => { const b = e.target.closest('[data-demo-act]'); if (b) run(b.dataset.demoAct); });
    }
    function startOver() {
      closeScene(); if (phone) togglePhone();
      app().reset(); seedSettings(); blockedAt = 0; showSignIn();
    }
    function run(act) {
      ({ 1: showSignIn, 2: showImport, 3: startSession, 4: () => onBlock('youtube.com'), 5: togglePhone, 6: nextDay, 0: startOver })[act]?.();
    }
    doc.addEventListener('keydown', (e) => {
      if (!e.altKey) return;
      if (e.code === 'KeyD') { e.preventDefault(); togglePanel(); return; }
      const m = /^Digit([0-6])$/.exec(e.code);
      if (m) { e.preventDefault(); run(m[1]); }
    });

    // Real blocks of the Demo app (app/desktop/blocker.js) move the bear and the phone too.
    if (win.concentr8Desktop && win.concentr8Desktop.onChange) {
      win.concentr8Desktop.onChange((status) => {
        if (status.blocks > lastBlocks) onBlock(status.lastTarget);
        lastBlocks = status.blocks || 0;
      });
    }

    // The same settings every take: a short focus time and the block list the phone shows.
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
      try { fresh = win.sessionStorage.getItem('concentr8-demo-stage-v1') !== '1'; win.sessionStorage.setItem('concentr8-demo-stage-v1', '1'); } catch (_) { /* then every load starts over */ }
      if (fresh) { app().reset(); seedSettings(); showSignIn(); } else { signedIn = Boolean(app().state.profile.name); }
      setInterval(() => { paintPet(); paintPhone(); }, 250);
      paintPet();
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', begin); else begin();
    win.Concentr8DemoStage = { run, onBlock };
  }

  return api;
});
