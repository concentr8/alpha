# 0066: Video rooms run on meet.ffmuc.net

Status: accepted (2026-12-01). Supersedes the host choice in ADR 0053 (the iframe idea stays).

## Context
On meet.jit.si the Focus room said "The conference has not started because no moderator is present" and asked for a login.

## Decision
The frame uses the open Jitsi server meet.ffmuc.net (Freifunk Munich). It needs no login and no moderator, and we pass the
student's first name so no name prompt appears.

## Consequences
We depend on a volunteer-run server. TODO: our own Jitsi server or a paid plan if the room is used by many students.
