'use strict';
// Purpose: checks that the bCourses token and the Pixabay key set on the server really work, and says only "works"
//          or "fails" (with an HTTP status), so a person or the deploy check can look at /api/health without ever seeing a secret.
// Called by: server/index.js (at start-up, twice a day, and in /api/health).
// Calls: the bCourses (Canvas) API `/api/v1/users/self` and the Pixabay API, both with one tiny GET request.
// Why only the status: the token and the key must never reach a log or a response, so we keep the HTTP status and the
//   error name, never the URL (the Pixabay key is part of it), never the answer body, and never the student's data.

const TIMEOUT_MS = 10_000;

function result(ok, detail) {
  return { ok, at: new Date().toISOString(), ...(detail ? { detail } : {}) };
}

/** One GET request: "works" when the service answers 200. `request` is a plain description of the call, never logged. */
async function ask(url, headers) {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return res.ok ? result(true) : result(false, `answered ${res.status}`);
  } catch (err) {
    return result(false, err.name);
  }
}

/** bCourses: the token belongs to the owner only, so we only ask who it is. null when no token is set. */
async function checkCanvas(env) {
  if (!env.CANVAS_TOKEN) return null;
  const base = (env.CANVAS_BASE_URL || 'https://bcourses.berkeley.edu').replace(/\/+$/, '');
  return ask(`${base}/api/v1/users/self`, { Authorization: `Bearer ${env.CANVAS_TOKEN}` });
}

/** Pixabay: a search for one word with three results, the smallest request the API allows. null when no key is set. */
async function checkPixabay(env) {
  if (!env.PIXABAY_API_KEY) return null;
  const url = `https://pixabay.com/api/?key=${encodeURIComponent(env.PIXABAY_API_KEY)}&q=study&per_page=3`;
  return ask(url, {});
}

module.exports = { checkCanvas, checkPixabay };
