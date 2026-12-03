# 0068: The demo story: connect, chat, "I can't focus" call, focus room, report

Status: accepted (2026-12-03, asked for by Jonas). Supersedes the story part of ADR 0067 (the separate Demo app and the instant blocker stay).

## Context
After the first Demo app Jonas asked for a different story. The bear "looks terrible", the phone preview is not needed (he mirrors the
real iPhone with Apple screen sharing), and the story should show the product idea in order: connect, ask the chat, focus, call for help,
body doubling, report.

## Decision
- Removed from `frontend/concentr8-demo-stage.js`: the bear and the phone preview.
- New story, all with fake data: sign in, connect Google Calendar and bCourses (two buttons that only spin), chat "Hey, I have ten
  minutes. What can I do?", the chat suggests breathing plus a focus sprint, "ok do it" starts it, blocker, "I can't focus" button,
  simulated call, focus room with a countdown, celebration "Great, your study today", Report.
- The chat answers come from `frontend/concentr8-demo.js` (`?demo=video` only). The answer to "ok do it" sends a window event; the
  stage starts the session when it hears it. The chat code itself is unchanged.
- The call is a simulation (ringing, scripted transcript). Why: a real call needs the phone, the network and Cartesia on every take.
  The real call feature is in `server/index.js` and is not touched by the demo.
- The Report gets six seeded sessions of the week before and one believable session for today, and a card "What the AI noticed". Its
  sentences are computed from the seeded sessions (`insights()`), so they agree with the charts. The Report page code is not changed:
  the card is added to the page from the stage.
- Director keys: Alt+D panel, Alt+1 to 9 scenes, Alt+0 start over.

## Consequences
- The real session of a take is only minutes long, so the stage writes the "14 minutes" session itself. This is demo data, never real use.
- The seeded Report is correct for any date (days are relative to today) but the day borders use Pacific time like the app.
- Needs a new Demo app release after merge (App demo workflow) to be in the installed app.
- The screenshots of the old story in docs/evidence/demo-video/ are outdated. They were left in place (no deletes without asking).
