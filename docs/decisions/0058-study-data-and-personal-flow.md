# 0058 Study data and a personal flow

Status: accepted (2026-12-02)

## Context
Jonas wants Concentr8 to learn from how each student studies, to suggest a flow (for example one minute of breathing, then a
timer with a study room), and to give the founders numbers on whether it helps (CON-73). With few data points, a model would
invent patterns.

## Decision
- Each finished focus session sends only: id, finish time, focus length, tools used, start hour, helpful yes/no. No task names.
- It is on by default for signed-in students, with a switch in Settings; switching it off deletes the stored events. The privacy
  policy says so. TODO: a lawyer should confirm "on by default" for students in the EU.
- The suggestion is rule-based (what was helpful, usual length, best hour). It says when it is only the default.
- The student can start the flow now or schedule a time; the schedule works while Concentr8 is open.

## Consequences
TODO: let Claude phrase the reason once there is enough data; a phone call for the scheduled start; the Admin dashboard shows
only counts (learners with data, sessions) until there is enough to show an improvement.
