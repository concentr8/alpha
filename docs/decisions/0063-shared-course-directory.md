# 0063 Shared course directory on the server

Status: accepted (2026-12-01)

## Context
Course information (website, assignments) is the same for every student of a course, but each app found it alone and mostly not at all.

## Decision
The server keeps one directory entry per course and term, filled by students and by Claude, and re-read daily. Apps register their courses and pull assignments as tasks.

## Consequences
Server fetches public course sites, so addresses are checked against private networks. The directory is stored in the same data file as users and is capped at 2000 entries.
