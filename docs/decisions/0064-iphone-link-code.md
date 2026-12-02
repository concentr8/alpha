# 0064 The iPhone app links to the account with a short code

Status: accepted (2026-12-01)

## Context
The iPhone app showed sample tasks. It needs the student's real account without a Google sign-in setup for iOS yet.

## Decision
The signed-in web app (Profile, "Link iPhone app") asks the server for an 8-character code (changed to a 4-digit code on 2026-12-01: easier to type; the 10-minute life, one use and a limit of 10 wrong guesses keep it safe) (10 minutes, one use). The phone swaps it for its own token, kept in the Keychain. Each phone has its own token (at most 5 per account), so signing in again on the web does not log the phone out. Wrong codes are rate limited.

## Consequences
Google sign-in on the phone can replace this later without changing the server tasks API.
