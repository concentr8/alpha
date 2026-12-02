// Purpose: connects Jack's web app to the Concentr8 server: the AI chat in the agent panel, Sign in with Google and the phone call setup.
// Called by: frontend/index.html (loaded before the main script). It calls window.Concentr8.ask() after the student
//            sends a chat message and window.Concentr8.callPage() when the page Profile > Phone call is drawn.
// Calls: the Concentr8 server (server/index.js): /api/register, /api/settings, /api/tasks, /api/call-now, /api/chat,
//        /api/me. It reads and changes the app state only through window.Articul8 (app-state.js).
// AI-GENERATED: Jack has no wireframe for the call setup page; it is built from existing classes (docs/design.md).
(() => {
  // Why a constant: the web app, the desktop app and the server are three different addresses, and the page has no build step.
  const API = 'https://concentr8-calls-dqakcah0a0f7edhn.swedencentral-01.azurewebsites.net';
  const STORAGE_KEY = 'concentr8-server-v1';
  const MESSAGES_SENT = 12; // the server only uses the last 12 as well
  const GUEST_KEY = 'concentr8-guest-v1'; // a random code that lets the server count free messages without an account

  // The token proves who the student is to the server; it stays in this browser, like all other data of the app.
  // From the phone number we keep only the last digits, to show which number is saved.
  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (_) { return {}; }
  }
  function save(settings) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (_) { /* private mode: the student signs up again next time */ }
  }
  let settings = load();

  // Without an account the chat is free for a few messages a day (docs/plans/guest-chat.md). The code is random, made once,
  // and tells the server nothing about the student. If storage is blocked, one code lives until the page is closed.
  let memoryGuestId = null;
  function guestId() {
    try {
      const saved = localStorage.getItem(GUEST_KEY);
      if (/^[a-f0-9]{32}$/.test(saved || '')) return saved;
    } catch (_) { /* storage blocked: use the code in memory */ }
    if (!memoryGuestId) memoryGuestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(GUEST_KEY, memoryGuestId); } catch (_) { /* kept in memory only */ }
    return memoryGuestId;
  }

  async function request(path, method, body) {
    let res;
    try {
      res = await fetch(API + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(settings.token ? { Authorization: `Bearer ${settings.token}` } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(30_000), // the server may need a few seconds to wake up
      });
    } catch (_) {
      return { ok: false, status: 0, error: 'The Concentr8 server is not reachable. Check your internet and try again.' };
    }
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, error: data.error || `The server answered ${res.status}.` };
  }

  // --- AI chat ---
  // Actions come from the server already checked. The app starts them as "pending" and the student confirms (a button or Enter);
  // only add_todo runs at once, always with an Undo line.
  // Jack: every answer goes to the chat that asked, even when the student switched to another chat meanwhile.
  function addAssistantMessage(chatId, text, actions = []) {
    const app = window.Articul8;
    // A reset or another tab may have removed the chat while the request ran.
    if (!app.state.chats.some(c => c.id === chatId)) return;
    const id = app.uid();
    const list = actions.map((a) => ({ ...a, state: a.type === 'open_tool' || a.type === 'show_diagram' ? 'shown' : 'pending' }));
    app.change((s) => {
      const chat = s.chats.find(c => c.id === chatId);
      chat.messages.push({ id, text, role: 'assistant', taskId: null, eventId: null, contextId: null, proposal: null, actions: list });
      chat.updatedAt = Date.now();
      // Preserve automatic adds and their Undo state without switching the visible chat.
      list.filter(a => a.type === 'add_todo').forEach(a => {
        const match = s.tasks.find(t => t.title === a.title);
        const task = match || { id: app.uid(), title: a.title, done: false, course: a.course || '', steps: (a.steps || []).map((text) => ({ id: app.uid(), text, done: false })) }; // steps and course only come from the demo (ADR 0042)
        if (a.minutes && !task.estimatedMinutes) task.estimatedMinutes = a.minutes; // the time the student confirmed in the chat (CON-35)
        if (!match) s.tasks.push(task);
        Object.assign(a, { state: 'done', taskId: task.id, undoable: !match });
        chat.activeTaskId = task.id;
        if (s.activeChatId === chatId) s.activeTaskId = task.id;
      });
    }, list.some(a => a.type === 'add_todo') ? 'tasks' : 'assistant');
    // The final due date the student named in the chat becomes the task's deadline (CON-35), unless the task has one.
    list.filter(a => a.type === 'add_todo' && a.due && !app.state.calendarEvents.some(e => e.taskId === a.taskId && e.kind === 'deadline')).forEach(a => {
      try { app.saveEvent({ title: a.title, kind: 'deadline', start: a.due + 'T17:00', end: a.due + 'T17:00', allDay: false, taskId: a.taskId, notes: '' }); } catch (_) { /* a bad date only means no deadline */ }
    });
  }

  const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // The last free messages say so, so the limit never comes as a surprise.
  function freeMessagesHint(remaining) {
    if (!(remaining >= 0 && remaining <= 2)) return '';
    const left = remaining === 0 ? 'No free messages left today' : `${remaining} free message${remaining === 1 ? '' : 's'} left today`;
    return ` (${left}. Continue with Google under Profile, Sign in & subscription for more.)`;
  }

  // Jack: each chat waits for its own answer; the others stay usable.
  const pendingChats = new Set();
  const isAsking = (chatId = window.Articul8?.state.activeChatId) => pendingChats.has(chatId);
  const notifyPending = () => window.dispatchEvent(new CustomEvent('concentr8:chat-pending'));
  // Jack's Quick Start: a focus chat gets this planning instruction on the student's last message.
  const focusInstruction = '\n\nQuick Start focus planning: first ask what I need to accomplish and how much time I have. Ask 1–2 concise questions to narrow the task to one achievable outcome. Then propose small steps and a realistic duration. Wait for my agreement before suggesting the timer. I can use the Start focus session button to review the task and minutes.';
  async function ask() {
    const app = window.Articul8;
    if (!app || isAsking()) return;
    const chatId = app.state.activeChatId;
    const chat = app.state.chats.find(c => c.id === chatId);
    if (!chat || !chat.messages.length) return;
    pendingChats.add(chatId);
    notifyPending();
    try {
      const messages = chat.messages.slice(-MESSAGES_SENT).map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', text: m.text }));
      if (chat.mode === 'focus') {
        const lastUser = messages.findLast(m => m.role === 'user');
        if (lastUser) lastUser.text = lastUser.text.slice(0, 1400) + focusInstruction;
      }
      const tasks = app.state.tasks.filter((t) => !t.done).map((t) => t.title);
      // Demo mode (ADR 0042): the fixed answer needs no server, so the demo works anywhere.
      const scripted = window.Concentr8Demo && window.Concentr8Demo.reply(messages, localDate());
      if (scripted) { await wait(900); addAssistantMessage(chatId, scripted.reply, scripted.actions); return; }
      const send = (asGuest) => (asGuest
        ? request('/api/chat/guest', 'POST', { guestId: guestId(), messages, tasks, today: localDate() })
        : request('/api/chat', 'POST', { messages, tasks, today: localDate() }));
      let guest = !settings.token;
      let r = await send(guest);
      if (!guest && r.status === 401) {
        // The server no longer knows the saved login (for example its data was reset). Answering with an error would make the
        // chat useless, so we forget the dead login and answer as a guest. Phone number digits and other settings stay.
        delete settings.token;
        save(settings);
        guest = true;
        r = await send(true);
      }
      if (r.ok && r.data.reply) addAssistantMessage(chatId, r.data.reply + (guest ? freeMessagesHint(r.data.remaining) : ''), Array.isArray(r.data.actions) ? r.data.actions : []);
      else if (guest && r.status === 429) addAssistantMessage(chatId, r.error); // the server text already says how to continue
      else addAssistantMessage(chatId, `I could not answer right now. ${r.error}`);
    } finally { pendingChats.delete(chatId); notifyPending(); }
  }

  // --- Sign in with Google (ADR 0032) ---
  // The app makes a random poll code, the server turns it into a Google address, the student signs in in a second window,
  // and the app collects the new token with the same poll code. Google never sees the code; the token never travels in a URL.
  const randomHex = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // --- Google windows: a small window on the web, the default browser in the desktop app (ADR 0035) ---
  const BLOCKED_WINDOW_TEXT = 'Sign-in window was blocked. Click to open it in your browser.';
  const isDesktop = () => Boolean(window.concentr8Desktop); // set by app/preload.js, only inside the desktop app

  // Why the empty window first: browsers allow a new window only during the click, and the Google address comes later from
  // the server. The desktop app sends every new window to the default browser (app/main.js), so there it opens nothing.
  function openGoogleWindow(name) {
    if (isDesktop()) return null;
    const popup = window.open('about:blank', name, 'popup,width=560,height=720');
    if (popup) { try { popup.opener = null; } catch (_) { /* we only need to see when it closes */ } }
    return popup;
  }

  // A new tab on the web (works right after a click), the default browser in the desktop app.
  function openInBrowser(url) {
    window.open(url, '_blank', 'noopener');
  }

  // Why a counter: when Google opened in the browser, the student may close that tab and click again. The new click
  // starts a new attempt, and the older one stops asking the server.
  let signInAttempt = 0;

  // onBrowser({ blocked, url }) is called when the sign-in continues in the browser instead of a small window:
  // blocked=false in the desktop app (the browser is already open), blocked=true on the web when the window was blocked
  // (then the caller shows a button that opens url). The Google link works once, so it is opened at most once.
  async function signIn({ onBrowser } = {}) {
    if (settings.token) return { ok: true };
    const attempt = ++signInAttempt;
    const poll = randomHex();
    const popup = openGoogleWindow('concentr8-google-signin');
    const closeWindow = () => { if (popup && !popup.closed) popup.close(); };
    const start = await request('/auth/google/start', 'POST', { poll });
    if (!start.ok) { closeWindow(); return { ok: false, error: start.status === 503 ? 'Google sign-in is not set up yet.' : start.error }; }
    let target;
    try { target = new URL(start.data.authorizationUrl); } catch (_) { target = null; }
    if (!target || target.origin !== new URL(API).origin || target.pathname !== '/auth/google/login') { closeWindow(); return { ok: false, error: 'The server returned an invalid sign-in link.' }; }
    if (popup) popup.location.href = target.href;
    else if (isDesktop()) { openInBrowser(target.href); if (onBrowser) onBrowser({ blocked: false, url: target.href }); }
    else if (onBrowser) onBrowser({ blocked: true, url: target.href });
    else return { ok: false, error: BLOCKED_WINDOW_TEXT };
    const until = Date.now() + 5 * 60 * 1000;
    let closedAt = 0;
    while (Date.now() < until) {
      await wait(1500);
      if (attempt !== signInAttempt) { closeWindow(); return { ok: false, cancelled: true }; }
      const r = await request('/auth/google/token', 'POST', { poll });
      if (r.status === 200 && r.data.token) {
        closeWindow();
        settings = { ...settings, token: r.data.token };
        save(settings);
        window.dispatchEvent(new CustomEvent('concentr8:auth'));
        await syncAccount();
        window.dispatchEvent(new CustomEvent('articul8:rerender'));
        return { ok: true };
      }
      if (r.status !== 202 && r.status !== 0) { closeWindow(); return { ok: false, error: r.error }; }
      // Without a window of our own (browser tab, desktop app) we cannot see a close, so we ask until the five minutes end.
      if (popup && popup.closed) { closedAt = closedAt || Date.now(); if (Date.now() - closedAt > 4000) return { ok: false, error: 'The sign-in was not finished.' }; }
    }
    closeWindow();
    return { ok: false, error: 'The sign-in took too long. Try again.' };
  }

  // --- Google first on the web: the whole tab goes to Google and comes back (ADR 0040) ---
  // Why the whole tab: a browser blocks a small window that no click asked for. The poll code waits in sessionStorage,
  // which survives the trip in this tab; the token still comes from the server, never through an address.
  const GOOGLE_TRIP_KEY = 'concentr8-google-trip';

  async function goToGoogle() {
    const poll = randomHex();
    try { sessionStorage.setItem(GOOGLE_TRIP_KEY, poll); } catch (_) { return { ok: false, error: '' }; } // without it the trip could not end
    const start = await request('/auth/google/start', 'POST', { poll, returnTo: location.origin + location.pathname });
    let target = null;
    try { target = new URL(start.data.authorizationUrl); } catch (_) { /* handled below */ }
    if (!start.ok || !target || target.origin !== new URL(API).origin || target.pathname !== '/auth/google/login') {
      try { sessionStorage.removeItem(GOOGLE_TRIP_KEY); } catch (_) { /* nothing to clean */ }
      return { ok: false, error: start.ok ? 'The server returned an invalid sign-in link.' : start.error };
    }
    location.assign(target.href);
    return { ok: true };
  }

  // Called on start. returned=false: this tab did not just come back from Google.
  async function finishGoogleTrip() {
    let poll = null;
    try { poll = sessionStorage.getItem(GOOGLE_TRIP_KEY); sessionStorage.removeItem(GOOGLE_TRIP_KEY); } catch (_) { /* no trip then */ }
    if (!poll) return { returned: false };
    const r = await request('/auth/google/token', 'POST', { poll });
    if (r.status !== 200 || !r.data.token) return { returned: true, ok: false };
    settings = { ...settings, token: r.data.token };
    save(settings);
    window.dispatchEvent(new CustomEvent('concentr8:auth'));
    await syncAccount();
    window.dispatchEvent(new CustomEvent('articul8:rerender'));
    return { returned: true, ok: true };
  }

  // The Google account tells the server the email (and name); the profile shows them instead of asking again.
  async function syncAccount() {
    if (!settings.token || !window.Articul8) return;
    const r = await request('/api/me', 'GET');
    if (r.status === 401) { signOut(); return; }
    if (r.ok && Boolean(r.data.isAdmin) !== Boolean(settings.isAdmin)) { settings = { ...settings, isAdmin: Boolean(r.data.isAdmin) }; save(settings); window.dispatchEvent(new CustomEvent('articul8:rerender')); }
    const profile = window.Articul8.state.profile;
    const newName = r.ok && r.data.name && !profile.name ? r.data.name : ''; // a name the student typed is never overwritten
    if (!r.ok || !r.data.email || (profile.email === r.data.email && !newName)) return;
    window.Articul8.change((s) => { s.profile.email = r.data.email; if (newName) s.profile.name = newName; }, 'profile');
    window.dispatchEvent(new CustomEvent('articul8:rerender'));
  }
  window.addEventListener('load', syncAccount);

  function signOut() {
    delete settings.token;
    save(settings);
    window.dispatchEvent(new CustomEvent('concentr8:auth'));
    window.dispatchEvent(new CustomEvent('articul8:rerender'));
  }

  // --- Admin numbers (Profile > Admin, founders only; the server refuses everyone else) ---
  // AI-GENERATED: no wireframe from Jack for this page; built from .profile-detail.
  const ADMIN_GROUPS = [
    ['People', [['learners', 'Learners'], ['signedInWithGoogle', 'Signed in with Google'], ['newThisWeek', 'New this week'], ['signupsToday', 'Sign-ups today'], ['guestsToday', 'Guests chatting today'], ['withSync', 'With device sync on'], ['downloads', 'Downloads']]],
    ['Phone calls', [['withPhoneCall', 'With a phone call'], ['callsToday', 'Calls today'], ['callsPlacedRecent', 'Calls placed (recent)'], ['callsCommittedRecent', 'Calls that led to a plan (recent)'], ['commitRatePercent', 'Plan rate (%)'], ['medianSecondsToCommit', 'Median seconds until a plan'], ['callsFailedRecent', 'Calls that failed (recent)'], ['pausedCalls', 'Said stop (paused)']]],
    ['Tasks', [['withOpenTasks', 'Learners with open tasks'], ['openTasksTotal', 'Open tasks in total']]],
    ['Cost', [['googleCloudCostUsd', 'Google Cloud cost (USD)']]],
  ];
  const adminValue = (v) => (v === null || v === undefined ? 'not measured yet' : esc(v));
  // A bar chart made of plain divs: one bar per day, the height is the count; no library needed.
  function adminBars(title, days, counts) {
    const max = Math.max(1, ...counts);
    const total = counts.reduce((a, n) => a + n, 0);
    const bars = counts.map((n, i) => `<span title="${esc(days[i])}: ${n}" style="flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:2px;font-size:11px"><span>${n || ''}</span><span style="width:100%;height:${Math.round((n / max) * 64) + 3}px;background:var(--action);border-radius:3px;opacity:${n ? 1 : .2}"></span></span>`).join('');
    return `<section class="report-card"><div class="report-split"><strong>${esc(title)}</strong><span>${total} in ${counts.length} days</span></div><div style="display:flex;gap:3px;align-items:flex-end;height:92px">${bars}</div></section>`;
  }
  const adminKinds = (obj) => Object.entries(obj || {}).map(([k, n]) => `${esc(k)}: ${n}`).join(' · ') || 'none yet';
  // One card per group; each number is a label/value row so it stays readable at phone width.
  const adminCard = (name, rows) => `<section class="report-card"><strong>${esc(name)}</strong><div style="display:grid;gap:var(--space-2);margin-top:var(--space-3)">${rows.map(([label, value]) => `<div class="report-split" style="margin:0;gap:var(--space-3);align-items:baseline;font-size:var(--text-sm)"><span>${esc(label)}</span><strong style="font-size:var(--text-sm);text-align:right">${value}</strong></div>`).join('')}</div></section>`;
  async function fillAdminPage() {
    const box = document.getElementById('admin-stats');
    if (!box) return;
    const r = await request('/api/admin/stats', 'GET');
    if (!r.ok) { box.innerHTML = `<p>${esc(r.error)}</p>`; return; }
    const d = r.data;
    const headline = [['learners', 'Learners'], ['newThisWeek', 'New this week'], ['callsToday', 'Calls today']]
      .map(([key, label]) => `<div class="report-tile"><div><strong style="font-size:var(--text-xl)">${adminValue(d[key])}</strong><div>${label}</div></div></div>`).join('');
    const cards = ADMIN_GROUPS.map(([name, rows]) => adminCard(name, rows.map(([key, label]) => [label, adminValue(d[key])]))).join('');
    const kinds = adminCard('Calls and slots', [['Calls by kind', adminKinds(d.callsByKind)], ['Learners with a slot on', adminKinds(d.usersWithSlot)]]);
    const charts = Array.isArray(d.trendDays) ? adminBars('Sign-ups', d.trendDays, d.signupsPerDay) + adminBars('Calls', d.trendDays, d.callsPerDay) : '';
    box.innerHTML = `<div class="report-grid"><div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:var(--space-4)">${headline}</div>${charts}${cards}${kinds}<div id="admin-platforms" class="report-wide"></div></div>`;
    fillPlatforms();
  }
  // Every outside service with its purpose, whether the server has it switched on, its cost, and a link to its bill.
  const platformState = (p) => (p.configured === null ? 'no setting needed' : p.configured ? 'set up' : 'not set up');
  async function fillPlatforms() {
    const box = document.getElementById('admin-platforms');
    if (!box) return;
    const r = await request('/api/admin/platforms', 'GET');
    if (!r.ok) { box.innerHTML = `<p>${esc(r.error)}</p>`; return; }
    box.innerHTML = '<h2>Platforms and costs</h2><div class="report-grid" style="margin:0">' + r.data.platforms.map((p) => `<section class="report-card"><strong>${esc(p.name)}</strong> <small>(${platformState(p)})</small><p>${esc(p.what)}</p><div class="report-split" style="margin:0"><span>Cost: ${p.cost === null ? 'not known yet' : esc(p.cost)}</span><a href="${esc(p.billing)}" target="_blank" rel="noopener">Open billing</a></div></section>`).join('') + '</div>';
  }
  function adminPage(heading) {
    return heading + '<div class="profile-detail"><p>Numbers only, no names or phone numbers. TODO: Google Cloud cost needs billing access; the Anthropic and Microsoft invoices arrive by mail.</p><div id="admin-stats"><p>Loading...</p></div></div>';
  }

  // --- Phone call setup (Profile > Phone call) ---
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const timezone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return 'America/Los_Angeles'; } };

  const t = (text) => (window.I18n ? window.I18n.t(text) : text);
  // Why defaults: the morning call is on, the other two start off so nobody gets a call they did not ask for (same as the server).
  const SLOT_DEFAULTS = { morning: { time: '08:00', enabled: true }, midday: { time: '12:30', enabled: false }, night: { time: '21:30', enabled: false } };
  const SLOT_LABELS = { morning: 'Morning call', midday: 'Midday call', night: 'Night call' };
  const slotsFromSettings = () => Object.fromEntries(Object.keys(SLOT_DEFAULTS).map((k) => [k, { ...SLOT_DEFAULTS[k], ...(settings.callSlots && settings.callSlots[k]), ...(k === 'morning' && settings.callTime && !(settings.callSlots && settings.callSlots.morning) ? { time: settings.callTime } : {}) }]));
  const slotRow = (kind, slot) => `<div class="check-line" data-call-slot="${kind}"><label><input name="${kind}-on" type="checkbox"${slot.enabled ? ' checked' : ''}>${esc(t(SLOT_LABELS[kind]))}</label><input name="${kind}-time" type="time" aria-label="${esc(t(SLOT_LABELS[kind]))}" value="${esc(slot.time)}"></div>`;

  function callPage(heading) {
    const saved = Boolean(settings.token);
    return heading
      + '<!-- AI-GENERATED: no wireframe from Jack for this page; built from .product-form, .wire-button and .preview-note. -->'
      + '<form class="product-form profile-form" id="call-form" novalidate>'
      + `<label>Phone number (US)<input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="${saved && settings.phoneEnd ? `Saved: number ending in ${esc(settings.phoneEnd)}` : '+1 415 555 1234'}"></label>`
      + Object.entries(slotsFromSettings()).map(([kind, slot]) => slotRow(kind, slot)).join('')
      + `<p class="detail-note">Up to three daily calls to plan your next task. Time zone: ${esc(timezone())}.</p>`
      + '<label class="check-line"><input name="consent" type="checkbox"' + (settings.consent ? ' checked' : '') + '>I agree that Concentr8 calls this number at this time.</label>'
      + '<label data-recovery hidden>Invite or recovery code<input name="recovery" type="password" autocomplete="off"></label>'
      + '<div class="dialog-actions">'
      + (saved ? '<button class="wire-button" type="button" data-call-delete>Delete my account</button>' : '')
      + '<button class="wire-button" type="button" data-call-now' + (saved ? '' : ' disabled') + '>Call me now</button>'
      + '<button class="wire-button solid" type="submit">Save</button></div>'
      + `<p class="detail-note" id="call-status" role="status" aria-live="polite">${saved ? 'Call scheduled.' : 'Save to enable a test call.'}</p>`
      + '</form>';
  }

  // Why: when the server is closed to strangers (OPEN_SIGNUPS=false), the code field must be there from the start.
  async function showCodeFieldIfNeeded() {
    if (settings.token) return;
    const r = await request('/api/health', 'GET');
    const field = document.querySelector('#call-form [data-recovery]');
    if (r.ok && r.data.inviteRequired && field) field.hidden = false;
  }

  const status = (text) => { const el = document.getElementById('call-status'); if (el) el.textContent = text; };

  // The server plans the call from these titles; the app keeps its own list, so we send it before every save and call.
  function syncTasks() {
    const tasks = window.Articul8.state.tasks.filter((t) => !t.done).map((t) => ({ id: t.id, title: t.title, course: t.course || '' }));
    return request('/api/tasks', 'POST', { tasks });
  }

  async function saveForm(form) {
    const phone = form.elements.phone.value.trim();
    const callSlots = Object.fromEntries(Object.keys(SLOT_DEFAULTS).map((k) => [k, { time: form.elements[k + '-time'].value, enabled: form.elements[k + '-on'].checked }]));
    const callTime = callSlots.morning.time;
    if (!form.elements.consent.checked) { status('Please tick the box so we may call you.'); return; }
    if (Object.values(callSlots).some((slot) => slot.enabled && !slot.time)) { status('Pick a time for every call you switched on.'); return; }
    if (!Object.values(callSlots).some((slot) => slot.enabled)) { status('Switch on at least one call.'); return; }
    if (!settings.token && !phone) { status('Enter your phone number.'); return; }
    status('Saving...');
    let r;
    if (settings.token) {
      r = await request('/api/settings', 'POST', { callSlots, timezone: timezone(), ...(phone ? { phoneNumber: phone } : {}) });
    } else {
      const recovery = form.elements.recovery.value.trim();
      r = await request('/api/register', 'POST', { phoneNumber: phone, consent: true, callTime, timezone: timezone(), ...(recovery ? { inviteCode: recovery } : {}) });
      if (r.ok) { settings.token = r.data.token; r = await request('/api/settings', 'POST', { callSlots }); }
      else if (r.status === 403 || r.status === 409) form.querySelector('[data-recovery]').hidden = false;
    }
    if (!r.ok) { status(r.error); return; }
    settings = { ...settings, callTime, callSlots, consent: true, ...(phone ? { phoneEnd: phone.replace(/\D/g, '').slice(-4) } : {}) };
    save(settings);
    await syncTasks();
    window.dispatchEvent(new CustomEvent('articul8:rerender'));
    status('Saved. We will call you at ' + Object.values(callSlots).filter((slot) => slot.enabled).map((slot) => slot.time).join(', ') + '.');
  }

  async function callNow() {
    status('Starting the call...');
    await syncTasks();
    const r = await request('/api/call-now', 'POST', {});
    status(r.ok ? 'Calling you now. Pick up your phone.' : r.error);
  }

  async function deleteAccount() {
    if (!window.confirm('Delete your account on the server? Your phone number and call settings are removed. Your tasks in this app stay.')) return;
    const r = await request('/api/me', 'DELETE');
    if (!r.ok && r.status !== 401) { status(r.error); return; }
    settings = {};
    save(settings);
    window.dispatchEvent(new CustomEvent('articul8:rerender'));
  }

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'call-form') return;
    e.preventDefault();
    saveForm(e.target);
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-call-now]')) callNow();
    if (e.target.closest('[data-call-delete]')) deleteAccount();
  });

  // The page is drawn by index.html after callPage() returns, so the check runs right after it.
  window.Concentr8 = { api: API, ask, isAsking, signIn, goToGoogle, finishGoogleTrip, signOut, isDesktop, openGoogleWindow, openInBrowser, blockedWindowText: BLOCKED_WINDOW_TEXT, isSignedIn: () => Boolean(settings.token), connection: () => (settings.token ? { url: API, token: settings.token } : null), callPage: (heading) => { setTimeout(showCodeFieldIfNeeded, 0); return callPage(heading); }, isAdmin: () => Boolean(settings.token && settings.isAdmin), adminPage: (heading) => { setTimeout(fillAdminPage, 0); return adminPage(heading); } };
})();
