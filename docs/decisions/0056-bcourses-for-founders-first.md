# 0056 bCourses for founders first

Status: accepted (2026-12-01)

## Context
The bCourses (Canvas) token on the server belongs to the owner. Other students have no way to give us their own token
without a school-approved app.

## Decision
Only founders (ADMIN_EMAILS) can import real bCourses courses. Everyone else keeps the demo import. Students can still add
their private bCourses calendar address (ADR 0052) to see deadlines.

## Consequences
Real course import for all students needs a school-approved Canvas app. That is a later task.
