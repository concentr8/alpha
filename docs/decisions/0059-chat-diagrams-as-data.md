# 0059 Chat diagrams are data, not markup from the model

Status: accepted (2026-12-01)

## Context
Jonas wants Claude in the app to draw what something is (for example his degree) instead of long text.

## Decision
Claude gets one more tool, `show_diagram`: a title, a center and up to 6 groups with up to 6 short items. The server
cuts everything to plain short strings; the app draws it with existing tokens (`.chat-diagram`). No SVG or HTML from
the model reaches the page, so a bad answer can only be dropped, never inject markup.

## Consequences
- The look is simple (center plus groups). TODO: richer shapes (steps, timelines) once Jack draws them.
- The card is marked `AI-GENERATED:` in the CSS so Jack can redraw it.
