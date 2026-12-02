# 0055: Admin dashboard for the founders only

Status: accepted (2026-12-01).

## Context
The founders want to see usage (learners, calls, sign-ups, costs, downloads) without opening the server by hand.

## Decision
`GET /api/admin/stats` returns counts only and answers 403 unless the signed-in email is in the server setting
ADMIN_EMAILS. `/api/me` tells the app `isAdmin`; only then Profile shows an "Admin" entry. The addresses live in the
server settings, not in the code. Costs and downloads are not measured yet and show as "not measured yet" (null, not 0).

## Consequences
- The app hides the page, but the server is what protects it.
- TODO: Google Cloud costs (billing export) and download counts (GitHub releases) need a connection of their own.
