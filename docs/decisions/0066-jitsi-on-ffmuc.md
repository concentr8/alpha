# 0066: Video rooms run on meet.ffmuc.net

Status: accepted (2026-12-01). Supersedes the host choice in ADR 0053 (the iframe idea stays).

## Context
On meet.jit.si the Focus room said "The conference has not started because no moderator is present" and asked for a login.

## Decision
The Video room button opens the call in its own tab on the open Jitsi server meet.ffmuc.net (Freifunk Munich). It needs no login
and no moderator, and we pass the student's first name so no name prompt appears. Why not a frame: meet.ffmuc.net and meet.golem.de refuse to be embedded (tested), and meet.jit.si asks for a login.

## Consequences
The call is no longer inside the page. We depend on a volunteer-run server. TODO: our own Jitsi server (embeddable) or a paid plan if the room is used by many students.
