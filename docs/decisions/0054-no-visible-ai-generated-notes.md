# 0054: AI-generated parts are marked in code only

Status: accepted (2026-12-01). Supersedes the earlier rule that AI-generated pages carry a visible `.preview-note`
(ADR 0045 already removed the notes from sign-in).

## Context
Students saw internal wording such as "AI generated" on pages. That says nothing useful to them and looks unfinished.

## Decision
Functions without a wireframe from Jack are still built from existing classes and marked with an `AI-GENERATED:` comment in
the code, so Jack can find and redraw them. No visible note is shown to students. `.preview-note` stays for real
information (for example "Blocking requires the desktop app").

## Consequences
AGENTS.md says so. The plans and billing placeholder no longer shows its note.
