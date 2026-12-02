# 0060 Onboarding has no first-to-do step

Status: accepted (2026-12-01). Supersedes the step 3 part of ADR 0048.

## Context
Jonas likes signing in with Google but does not want to be forced to add a task to get into the app.

## Decision
The first start is sign-in and the calendar step only. Nobody is asked for a task. Tasks come from the Home card,
the chat or the to-do list when the student wants them.

## Consequences
- `firstTodo` in `state.onboarding` is no longer written; old values are ignored.
- The first-start screens read "Step 2 of 2".
