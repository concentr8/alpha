# Plan: demo version for the product video

Status: BUILT on Jonas's request (voice messages 2026-12-02 and 2026-12-03). Waiting for the team's review. ADRs: 0067, 0068.
Purpose: read by the team; says what the demo shows, how to run it, and how to film a five minute video with it.

## Goal
Jonas films one clean five minute video without preparing anything. He opens the Demo app and plays the story. Everything works the
same way on every take: no Google account, no server, no waiting.

## The story (five minutes)
Changed 2026-12-03 (ADR 0068): no bear, no phone preview. The phone is shown with Apple screen sharing (see the iPhone part below).
| Time | Scene | What happens on screen | How |
|---|---|---|---|
| 0:00 | Sign in | "Sign in" with a ready email. | starts by itself (Alt+1) |
| 0:15 | Connect | Two cards: Google Calendar, bCourses. Click both, each says Connected. | Alt+2 |
| 0:35 | Import | Courses, assignments, calendar are read, 3 to-dos with steps appear. "Open my week". | automatic |
| 1:00 | Chat | Type "Hey, I have ten minutes. What can I do?". The answer: one minute breathing, then a focus sprint, blocker on. | Alt+3 types it |
| 1:30 | Go | Type "ok do it". Breathing starts, then focus. | Alt+4 types it |
| 2:15 | Blocker (Mac) | Open YouTube or Instagram in Chrome: closed at once, back to the work page, banner says so. | real in the Demo app; Alt+5 fakes it in the web |
| 2:45 | Call | Press "I can't focus". Concentr8 calls: "That was good, it happens. Hop into a body doubling room." You say yes. | button, or Alt+6 |
| 3:30 | Focus room | Your partner, your tile, a 20-second countdown that runs down. | opens by itself (Alt+7) |
| 4:15 | Celebration | "Great, your study today" with a drawn check mark and confetti. | when the countdown ends (Alt+8) |
| 4:30 | Report | Diagrams, not text: boxes with arrows (Breathing 1 min, Body doubling 25 min, Break, then the suggestion for tomorrow), bars for breathing, body doubling and time of day, one short line at the bottom. | See your report |

Alt+9 skips the breathing, the focus time or the room countdown, so a take can be shortened. Alt+0 starts over.
Scenes can be played in any order, so a mistake is cut and replayed, not redone from the start.

## The iPhone part (added 2026-12-03)
In the Mac demo (no phone drawing): the connect scene has an "iPhone" row, a chip "iPhone synced, 5 apps shielded" stays top right while a
session runs, and the block banner says "Your iPhone shields it too". These are demo texts only. Cut to the real phone at these points:
after "ok do it" (the session follows on the phone) and right after the Mac block (open a blocked app on the phone, the shield shows).

### Making the real phone follow the Mac (checklist, 2026-12-03)
The session sync (ADR 0065) only runs when the Mac app is linked to the same account as the phone. The fake demo sign-in is not a link.
1. In the Demo app: Profile, Phone call: enter the invite or recovery code and press Save. The chip "iPhone synced" only shows when linked.
2. On the phone: signed in to the same account, app open (it checks the server every few seconds while it is open).
3. Both online. The phone follows within about 2 seconds in the Demo app.
Fixed in code: the Mac sent only the focus minutes with the start of the whole session, so the phone ended the session too early.
Not shared yet (ADR 0065): pause. Not tested here: the real phone.

### The real phone (plan, not built)
Jonas shows the real iPhone with Apple iPhone Mirroring or screen sharing. Nothing is drawn in the demo for it. To keep it repeatable:
1. Before filming: install the iOS app, sign in with the same demo account on the phone and the Mac (the shared session of ADR 0065
   needs an account), pick the apps to block on the phone once.
2. Film: start the focus session in the Demo app on the Mac. Cut to the phone: the session follows and the chosen apps are shielded.
   Open one of the blocked apps: the shield shows. Cut back to the Mac.
3. Risks: the shared session needs the network and the account, and the shield needs Screen Time permission on the phone. Do one
   dry run the day before. If it fails on the day, film the phone part as its own take and cut it in.
4. TODO (decision for Jonas): is the account sign-in on the phone allowed to be shown, or is a screen-recording cut better?

## What was built
1. `app/desktop/blocker.js`, `apps.js`, `bridge.js`, `main.js`, `preload.js`: demo mode of the blocker. Instant block, 0.4 second look interval,
   fixed list (YouTube, Instagram, TikTok, Reddit, Netflix, X, Twitch, Discord, Facebook, WhatsApp), no AI check. Only the Demo app
   turns it on (`--demo`, `--demo-video` or `concentr8Demo` in the package).
2. `frontend/concentr8-demo-stage.js`: sign-in, connect, import, scripted chat lines, "I can't focus" call (simulated), room countdown, celebration, seeded Report card, director. Only active with `?demo=video`.
3. `frontend/concentr8-demo.js`: `staged()`, the to-do list for the import and the two fixed chat answers. `frontend/index.html`: one script tag, and the sample
   data is not filled in for the staged demo (it starts empty, then the import fills it). These are the only changes to the frozen file.
4. `frontend/concentr8-blocker.js`: in the Demo app an empty block list still blocks.
5. `.github/workflows/app-demo.yml`: "Concentr8 Demo" for Mac and Windows as its own Pre-release `demo-<number>`.

## How to run
- Release: GitHub, Actions, "App demo", Run workflow (choose this branch). Install the `Concentr8-Demo-arm64.dmg` from the new Pre-release `demo-<number>`.
  It installs next to the real Concentr8.
- First start on the Mac: allow Concentr8 Demo under System Settings, Privacy & Security, Automation (Chrome and System Events).
  Open YouTube once in Chrome before filming to see that the block works.
- Web try-out without installing: `index.html?demo=video` (no real blocking in a browser; Alt+4 fakes it).
- From the repo: `cd app && npx electron . --demo-video`.

## Checked
- `npm test` in `app/`: the block happens at the first sighting, normal mode still warns first, the demo list blocks known sites.
- `frontend/test/demo-stage.test.js`: chat answers, import plan, seeded week, insights, call script.
- In Chrome with screenshots: connect, chat, breathing, blocker banner, call, room, celebration, report (docs/evidence/demo-story/).
- NOT checked here: the real Mac blocker (needs a Mac and the permissions above). The unit tests use a fake screen.

## Not in this change
- The real iPhone app in the demo (see the iPhone part above).
- The real phone call (Cartesia). The call in the demo is a simulation. The real call now shows Cartesia's reason when it refuses (server/index.js).
- The Jitsi video frame in the focus room (a real call is not repeatable on every take).
- Translations of the demo texts.

Update 2026-12-07: the import brings 6 courses and 9 assignments (DATA C8, MATH 54 and PSYCH 1 added); the Computer Vision
project stays the first one due. The focus room countdown is 20 seconds.
