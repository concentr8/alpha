# Plan: one focus session on phone, computer and web

Status: go given by Jonas on 2026-12-01.

## What the student gets
Start a focus session on the iPhone and the web app (and the desktop app) start the same timer. Start it in the web app
and the iPhone app starts the app blocker. Ending it anywhere ends it everywhere.

## How
- The server keeps ONE live session per student: `{id, title, minutes, startedAt, source}` (`source` is `web` or `phone`).
- `GET /api/session` returns it (or `null` when none is running or the time is over).
- `PUT /api/session` starts one (body: `id`, `title`, `minutes`, `startedAt` in ms, `source`). `DELETE /api/session` ends it.
- Every app asks `GET /api/session` every 5 seconds and when it comes back to the foreground, and follows what it finds.
  Polling, not push: it is simple, works on every device and needs no new service.
- The server stores the start time, never "seconds left", so the devices never drift apart.

## Parts
1. `server/session.js` (pure logic, tested) and the three routes in `server/index.js`.
2. `frontend/concentr8-session.js`: pushes the web session start/end, follows a session from another device
   (starts a timer-only session with the remaining minutes, ends the local one when the server says it ended).
   `frontend/index.html` only gets one script tag.
3. iPhone: `ios/Concentr8/SessionSync.swift` talks to the three routes; `SessionController` pushes start/stop and
   follows remote sessions (starts or stops the Screen Time schedule).

## Not in this change
- Pause/resume is not shared (only start and end).
- A guest without an account has no shared session (needs the link code or sign-in).
- TODO: Apple needs a schedule of 15 minutes or more for the blocker, so shorter remote sessions only run the timer.

## Check
Server tests, a web test for the pure helpers, and a visual check in the browser. The iPhone part is tried on the real phone.
