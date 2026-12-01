# 0050. The call server runs on the TUM Azure subscription

Status: Accepted (2026-12-01). Supersedes the hosting line of the 2026-10-28 merge decision (Azure on the Gmail account, `concentr8-api`, West US 3).

## Context
- The web app (`frontend/concentr8-server.js`) and the end-to-end tests called `concentr8-api` on the Gmail Azure account.
  That web app is stopped (HTTP 403 "web app is stopped"), so nothing could be reached from the app.
- The server that really runs is `concentr8-calls` on the TUM "Azure for Students" subscription (Sweden Central, Linux B1,
  about 12 EUR a month forecast on student credit). Its `/api/health` showed an older build (`8806e27`, not in this repo)
  whose Claude self-test failed with a 400 because it still sent `thinking: disabled` (fixed in this repo by `noThinking()`).
- Jonas wants one place for everything, with costs he can see (budget alert).

## Decision
- The app, the tests and the deploy workflow use `concentr8-calls`. The old `concentr8-api` stays stopped and is not used.
- `.github/workflows/deploy-server.yml` is unchanged; only its settings change: variable `AZURE_WEBAPP_NAME` = `concentr8-calls`,
  variable `SERVER_HEALTH_URL` = the new `/api/health` address, secret `AZURE_WEBAPP_PUBLISH_PROFILE` = the profile of the TUM app.
  Jonas sets the secret himself (nobody else sees it).

## Consequences
- Until the secret is replaced, the deploy of the current server code to TUM cannot run; the live server keeps the old build.
- Google sign-in sends the student back to the server address in `GOOGLE_SIGNIN_REDIRECT_URI`; the new address must be an
  allowed redirect URI in the Google Cloud OAuth client, and the Azure setting must match it.
- The TUM student credit can end. Set a budget alert and keep the option to move the server again.
