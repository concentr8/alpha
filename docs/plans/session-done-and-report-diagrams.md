# Plan: finish screen and Report diagrams in the real app

Asked for by Jonas (2026-12-03): the demo's finish screen and diagram Report should also be in the beta.

## What the student sees
- When a focus session ends (at least one minute): "Great, your study today" with a drawn check mark, confetti, one line of what happened, buttons Continue and See your report.
- Report: boxes joined by arrows in colours (breathing, body doubling, focus, break) for "what works for you" and "suggested for tomorrow", bars for breathing vs. none, body doubling vs. alone, and time of day. No text blocks; one short sentence at the very bottom.

## How
- `frontend/concentr8-session-done.js` listens to `articul8:change`; it also writes a small note per session (breathing, room) to localStorage, because the saved session record does not hold it.
- `frontend/concentr8-insights.js` reads sessions plus notes and adds the diagram cards at the top of the Report. Old sessions without notes only feed "time of day".
- Both are separate files; Jack's `index.html` only gets two script tags.

## Left alone
- Existing Report cards (text "Your pattern" / "Try next") stay below; hiding them needs Jack. Not shown in the staged demo (it has its own finale). Texts are English only (TODO: i18n).
