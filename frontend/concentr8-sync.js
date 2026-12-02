// Purpose: optional sync of the student's data between devices (Mac, iPhone, browser), only after they switch it on in Settings (CON-81).
// Called by: index.html (script tag and the Settings form). Calls: window.Concentr8 (sign-in), the server's /api/sync, and the saved app data in localStorage.
// Why last write wins: two devices rarely change data in the same minute, and a simple rule is easy to explain to students.
(() => {
  const FLAG = 'concentr8-sync', STAMP = 'concentr8-sync-at', DATA_KEY = 'articul8-wireframe-v2', PUSH_DELAY_MS = 4000;
  let timer = null, busy = false;

  const read = (key) => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* Storage is full or blocked; sync simply does nothing. */ } };
  const link = () => (window.Concentr8 && window.Concentr8.connection ? window.Concentr8.connection() : null);
  const isOn = () => read(FLAG) === 'on' && Boolean(link());

  async function call(method, body) {
    const c = link();
    const res = await fetch(`${c.url}/api/sync`, {
      method,
      headers: { Authorization: `Bearer ${c.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify({ data: body }) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`sync answered ${res.status}`);
    return res.json();
  }

  // Why the picture is left out: it is large, and every device has its own sign-in picture.
  function snapshot() {
    const saved = JSON.parse(read(DATA_KEY) || 'null');
    if (!saved) return null;
    if (saved.profile) saved.profile = { ...saved.profile, avatar: '' };
    return saved;
  }

  async function push() {
    if (!isOn() || busy) return;
    const data = snapshot();
    if (!data) return;
    busy = true;
    try { write(STAMP, (await call('PUT', data)).updatedAt); } catch (_) { /* The next change tries again. */ } finally { busy = false; }
  }

  async function pull() {
    if (!isOn() || busy) return;
    busy = true;
    try {
      const remote = await call('GET');
      if (!remote.data || remote.updatedAt === read(STAMP)) return;
      const local = JSON.parse(read(DATA_KEY) || '{}');
      remote.data.profile = { ...(remote.data.profile || {}), avatar: (local.profile && local.profile.avatar) || '' };
      write(DATA_KEY, JSON.stringify(remote.data));
      write(STAMP, remote.updatedAt);
      location.reload();
    } catch (_) { /* Offline: keep working with the data on this device. */ } finally { busy = false; }
  }

  // Why the server wins when it already has data: a new device should receive the account's data, not wipe it.
  async function setOn(on) {
    if (!on) { try { localStorage.removeItem(FLAG); localStorage.removeItem(STAMP); } catch (_) { /* Nothing to remove. */ } try { await call('DELETE'); } catch (_) { /* Deleted with the account at the latest. */ } return; }
    write(FLAG, 'on');
    if (!isOn()) return;
    try {
      const remote = await call('GET');
      if (remote.data) await pull(); else await push();
    } catch (_) { /* Settings shows nothing; the next change tries again. */ }
  }

  window.addEventListener('articul8:change', (event) => {
    if (!isOn() || event.detail?.reason === 'restore') return;
    clearTimeout(timer);
    timer = setTimeout(push, PUSH_DELAY_MS);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  window.addEventListener('load', () => setTimeout(pull, 1500));

  window.Concentr8Sync = { isOn, setOn };
})();
