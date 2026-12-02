# Plan: shared course directory and better assignments

Go from Jonas: 2026-12-01 ("work on the app meanwhile … add a central directory on the Azure backend").

## Problem
Most assignments are on the CS188 website or on bCourses. The To Do list only knew the next bCourses assignment per course, and nothing from course websites.

## What the student sees
- Adding a course (typing it, or the Canvas import) registers it. Claude finds the course website and reads it every day. Assignments found there appear as normal tasks with a deadline.
- The Canvas import now brings every upcoming assignment per course (up to 12), not only the first. The planner window is 45 days, not 14.

## How it works
- `server/course-directory.js`: one entry per course and term ("CS 188", "Fall 2026"): website, assignments, notes. Students only add to an entry, never wipe it.
- Claude finds the website with web search, reads the page text and returns validated JSON. Page text is untrusted and never followed as instructions.
- Next term: the old website address predicts the new one (`fa26` becomes `sp27`); the guess is kept only when the page exists.
- A refresh runs every 6 hours for current and future terms, at most 20 per run and once per 20 hours per course.
- The server only reads public http(s) addresses (no localhost, private networks or file links).
- `GET /api/tasks` adds the assignments of the followed courses; the app pulls them in `frontend/concentr8-courses.js`.

## TODO
- Claude's web search tool must be enabled for the Anthropic key; without it the website must be given by a student or guessed from an older term.
- Pages that need a login (Gradescope, Ed) cannot be read.
