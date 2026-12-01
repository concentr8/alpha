# 0051. /api/health shows whether the bCourses token and the Pixabay key work

Status: Accepted (2026-12-01). Follows the Claude self-test (`claude.selfTest`).

## Context
Jonas enters the bCourses token and the Pixabay key in Azure himself and nobody else may see them. Without a check,
nobody (not even the deploy workflow) could tell whether a typed key is right.

## Decision
- `server/key-checks.js` makes one tiny request per key at start-up and twice a day and keeps `{ ok, at, detail }`.
- `/api/health` shows `bcourses` and `pixabay` as `{ set, ok, at, detail }`. `detail` is only "answered <status>" or an error name.
- Never shown or logged: the token, the key, the request address (the Pixabay key is in it), the answer body, student data.

## Consequences
- A wrong or expired key is visible from outside within one restart.
- One extra request per key twice a day (Pixabay allows 100 per minute).
