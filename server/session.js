'use strict';
// Purpose: the one live focus session of a student, shared by phone, web and desktop app (ADR 0065).
// Called by: index.js (routes /api/session). Calls: nothing (plain functions, tested in test/session.test.js).
//
// Why start time and not "time left": every device computes the remaining time itself, so they never drift apart.

const MAX_MINUTES = 240;

// Returns a clean session from untrusted input, or null when it is unusable.
function clean(body, now) {
  const id = String(body && body.id || '').slice(0, 64);
  const minutes = Math.round(Number(body && body.minutes));
  const startedAt = Number(body && body.startedAt);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) return null;
  // A start time far in the future or the past would keep a session alive for ever.
  if (!Number.isFinite(startedAt) || Math.abs(startedAt - now) > 10 * 60_000) return null;
  const source = body.source === 'phone' ? 'phone' : 'web';
  return { id, title: String(body.title || '').slice(0, 200), minutes, startedAt, source };
}

// The session counts as running until its time is over.
function live(session, now) {
  if (!session) return null;
  return session.startedAt + session.minutes * 60_000 > now ? session : null;
}

module.exports = { clean, live, MAX_MINUTES };
