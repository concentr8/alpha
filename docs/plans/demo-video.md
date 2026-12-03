# Plan: demo version for the product video

Status: BUILT on Jonas's request (voice message, 2026-12-02). Waiting for the team's review. ADR: 0067.
Purpose: read by the team; says what the demo shows, how to run it, and how to film a five minute video with it.

## Goal
Jonas films one clean five minute video without preparing anything. He opens the Demo app and plays the story. Everything works the
same way on every take: no Google account, no server, no waiting.

## The story (five minutes)
| Time | Scene | What happens on screen | How |
|---|---|---|---|
| 0:00 | Sign in | The sleeping bear, "Sign in" with a ready email. | starts by itself (Alt+1) |
| 0:20 | Import | "Bringing in your semester": VPN, bCourses, courses, assignments, calendar, study blocks, each with a check mark. 3 courses, 3 to-dos with steps and deadlines appear. | after sign-in (Alt+2) |
| 0:50 | Home | The next to-do, the bear says "Ready when you are." Say the one sentence: Concentr8 plans, you start. | Open my week |
| 1:10 | Breathing | Start focus: one minute of breathing. The bear closes its eyes and breathes with the circle. | Start focus (Alt+3) |
| 2:10 | Learning | The 3 minute focus timer runs, small steps on the right. The bear watches. | goes on by itself |
| 2:30 | Blocker (Mac) | Open YouTube or Instagram in Chrome: it is closed at once, Chrome goes back to the work page, a notification says so, the bear is alarmed. | real in the Demo app; Alt+4 fakes it in the web |
| 3:00 | Phone | The phone preview beside the app follows the timer and shows the "Are you focused?" shield at the same moment. | Alt+5 (open it before the blocker scene) |
| 3:30 | Next day | Title card "The next day". Why alone is hard. | Alt+6 |
| 3:45 | Body doubling | The focus room with classmates, your tile, the timer. Say: same room, nobody talks, everybody works. | opens by itself |
| 4:30 | End | End focus, the bear jumps ("Great session"). One line to close. | End focus |

Tips: press Alt+5 before the focus scene so the phone is already beside the app. Alt+0 starts over for the next take.
Scenes can be played in any order, so a mistake is cut and replayed, not redone from the start.

## What was built
1. `app/desktop/blocker.js`, `apps.js`, `bridge.js`, `main.js`, `preload.js`: demo mode of the blocker. Instant block, 0.4 second look interval,
   fixed list (YouTube, Instagram, TikTok, Reddit, Netflix, X, Twitch, Discord, Facebook, WhatsApp), no AI check. Only the Demo app
   turns it on (`--demo`, `--demo-video` or `concentr8Demo` in the package).
2. `frontend/concentr8-demo-stage.js`: sign-in, import, bear, phone preview, director. Only active with `?demo=video`.
3. `frontend/concentr8-demo.js`: `staged()` and the to-do list for the import. `frontend/index.html`: one script tag, and the sample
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
- `frontend/test/demo-stage.test.js`: bear mood, phone view, import plan.
- In Chrome with screenshots: sign-in, import, home, breathing, focus, phone shield, next day, room (see docs/evidence/demo-video/).
- NOT checked here: the real Mac blocker (needs a Mac and the permissions above). The unit tests use a fake screen.

## Not in this change
- The real iPhone app (needs an account for the shared session, ADR 0065). TODO if the video needs the real phone.
- The Jitsi video frame in the focus room (a real call is not repeatable on every take).
- Translations of the demo texts.
