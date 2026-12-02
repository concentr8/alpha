# 0053: Video rooms run in a Jitsi frame

Status: accepted (2026-12-01).

## Context
Students asked for video in the focus rooms. Building video ourselves needs servers for media, costs money and takes weeks.

## Decision
The Room page embeds a Jitsi Meet call (meet.jit.si) in an iframe. The room name is `Concentr8-<host>`. The frame gets only
camera, microphone, screen sharing and fullscreen, and sends no referrer. No new dependency, no media through our server.

## Consequences
- Jitsi is a third party and is named in the privacy policy.
- Anyone who knows a room name can join it. TODO: private room names per group once teams exist.
- If Jitsi is down, the grid of people still works; the button just shows an empty frame.
