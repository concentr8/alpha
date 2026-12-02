# 0052: Calendar connects with the private iCal address

Status: accepted (2026-12-01). Adds to ADR for Google Calendar; the Google connection stays but is hidden from the main path until Google has verified the app.

## Context
Reading a calendar through Google's API needs a sensitive permission. Until Google verifies the app, every student sees an
"unverified app" screen. Verification needs a domain we own, a privacy policy on it and a demo video (weeks).
Sign in with Google itself (openid, email, profile) shows no such screen.

## Decision
Students paste the private iCal address of their calendar (Google, Outlook, iCloud or bCourses). The server stores it
encrypted with TOKEN_ENCRYPTION_KEY, fetches it, expands repeating events and serves the same read-only events as before.
Only known hosts over HTTPS are accepted, redirects are refused, up to three calendars per student, answers are cached 5 minutes.
No new dependency: a small own reader with tests.

## Consequences
- No warning screen, no waiting for Google.
- A private address works like a password: the server never logs or returns it, only the calendar name.
- Windows time zone names (Outlook) fall back to the student's own time zone. Left for later if a student reports it.
- Google verification (CON-90 follow-up) stays on the list once concentr8.me and the privacy policy exist.
