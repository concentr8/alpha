# 0069: Finish screen and Report diagrams in the real app

Status: accepted (2026-12-03, asked for by Jonas).

## Context
The demo (ADR 0068) got a finish screen and a diagram Report. Jonas wants both in the beta. The Report code in the frozen `index.html` cannot say if a session had breathing or a body doubling room.

## Decision
- Two new files add the screen and the diagrams without editing Jack's code (only two script tags). A per-session note in localStorage (`concentr8-session-kinds-v1`) carries breathing/room.
- Marked `AI-GENERATED:` because there is no wireframe.

## Consequences
- Notes live on one device; sessions from other devices only count for time of day. TODO: store the note in the session record when Jack agrees.
