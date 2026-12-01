# Plan: Move the app to the call server on TUM Azure

Status: Go given by Jonas on 2026-12-01 ("do that now").
Goal: the app talks to a server that runs, and the server runs the current code (Claude answers again).

## What changes for the student
AI chat and the phone call setup work again, because the app calls the running server.

## Steps
1. `frontend/concentr8-server.js` and `e2e/helpers.js` use the `concentr8-calls` address (ADR 0050).
2. Deploy settings (Jonas): variables `AZURE_WEBAPP_NAME`, `SERVER_HEALTH_URL`, secret `AZURE_WEBAPP_PUBLISH_PROFILE`.
3. Re-run "Deploy call server"; the check step must show `selfTest: working`.
4. Check the Google sign-in redirect address (Azure setting `GOOGLE_SIGNIN_REDIRECT_URI` and the Google Cloud OAuth client).

## Checks
- `cd server && npm test` and the end-to-end tests pass unchanged (they mock the server, only the address changed).
- After the deploy: `/api/health` shows the new commit and `claude.selfTest.ok: true`.

## Not done here
- Health lines for bCourses and Pixabay (separate change, needs the go for CON-65 / CON-64).
