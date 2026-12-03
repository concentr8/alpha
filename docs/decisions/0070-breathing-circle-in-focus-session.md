# 0070: Breathing circle instead of a countdown in the focus session

Status: accepted (2026-12-03, asked for by Jonas).

## Context
The breathing phase of a focus session showed the normal timer ring with "00:57". Students read it as "work for one minute", and nobody saw a breathing exercise.

## Decision
- `frontend/concentr8-breathing.js` swaps the dial for the Toolbox circle (`.practice-orb`) while the phase kind is `breathing`. It breathes in for 3 s and out for 3 s, and counts "10 breaths left" down to "Last breath". No clock is shown.
- `index.html` only gets a script tag. Marked `AI-GENERATED:` (no wireframe).

## Consequences
- Pause and Skip stay as they were. The phase still lasts 60 s and then moves on by itself. TODO: let the student pick the number of breaths.
