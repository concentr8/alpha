# 0067: A separate Demo app and a staged demo story for the product video

Status: accepted (2026-12-02, asked for by Jonas)

## Context
The product video must show one clean story: sign in, import the semester, a breathing exercise, a focus session, the blocker, the phone
following the Mac, and body doubling with classmates. A take must not depend on a Google account, the Claude server, a VPN, a slow
network or a 15 second wait before a distraction is closed. ADR 0042 gave us a plain `?demo` link, but it starts with sample data
already filled in and still blocks with a warning and a 15 second grace time.

## Decision
- `?demo=video` is the staged story (`frontend/concentr8-demo-stage.js`). Plain `?demo` stays as it was (ADR 0042).
- The staged story starts empty, plays a sign-in and an import with fake data, shows a bear companion that reacts to the session,
  and a phone preview that mirrors the session and shows a shield when something was blocked.
- A director (Alt+D, Alt+0 to Alt+6) plays the scenes in any order. It is hidden by default.
- The desktop Demo app blocks at the first sighting: no warning, no 15 second wait, the screen is read about 2.5 times a second, and a fixed
  list of well-known distraction sites is blocked without any setup. No AI check, so it works offline.
- The Demo app is its own build (`app-demo.yml`): own name, own app id, own Pre-release `demo-<number>`, never the latest release and never a beta.
  `app/main.js` knows it is the Demo app from `concentr8Demo` in the packaged `package.json`, not from anything the page says.

## Why
The video is shot in one take, again and again. Fake but real-looking data and a fixed block list give the same result every time.
Keeping it in a separate build means students can never get the instant, offline demo behaviour by accident.

## Consequences
- The phone is a preview inside the app window, not the real iPhone app. The real phone sync (ADR 0065) needs an account.
- The focus room shows the existing photo grid and clips (they load from the internet); the Jitsi video frame is not used in the story.
- Demo data is English only and is not translated.
