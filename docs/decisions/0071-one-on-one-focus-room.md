# 0071 One-on-one Focus room with a rotating partner

Status: accepted (2026-12-07). Supersedes the "everyone in one room" part of ADR 0061.

## Context
Feedback: you click a Focus room that shows one person and then suddenly see five people. That felt wrong.

## Decision
- A Focus room matches the student with ONE person. The room shows only that person and "You".
- Body Doubling shows that one person on the Focus room card. Each course page shows one "Focus room" row with one person and "Join room".
- The person changes every hour, differs between courses, and changes again each time the student comes back to a Focus room button.
  A redraw of the same page keeps the same person, so the button always leads to the person shown.
- The pick lives in `frontend/focus-partner.js` (pure, tested in node). It only counts visits in localStorage; nothing goes to the server.

## Consequences
- The "Video room" button still opens the shared video call of ADR 0066; it is unchanged by this decision.
- The "Your flow" tile row of ADR 0061 stays as it is.

## Update 2026-12-07 (later the same day)
- Course pages list every classmate: one is "Online" with "Join room", the others are "Offline".
  Who is online differs per course and changes once per hour (not per visit, so it does not flicker while clicking around).
- The Body Doubling card keeps the per-visit rotation above.
- The demo's focus room countdown is 20 seconds instead of 75 (the pitch felt too long).
