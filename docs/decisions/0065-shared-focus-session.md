# 0065: One shared focus session, kept on the server

Status: accepted (2026-12-01)

## Context
The phone, the web app and the desktop app each had their own timer. Jonas wants a session started anywhere to run everywhere.

## Decision
The server holds one live session per student (start time + length). Apps poll `GET /api/session` every 5 seconds and
send start/end with `PUT` / `DELETE`.

## Why
Storing the start time (not the time left) means no drift. Polling needs no new infrastructure and works the same on
iOS, web and desktop. Push (websocket or APNs) can replace it later without changing the routes.

## Consequences
Up to 5 seconds delay between devices. Pause is not shared yet.
