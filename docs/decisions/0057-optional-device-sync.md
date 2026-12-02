# 0057 Optional device sync

Status: accepted (2026-12-01)

## Context
Students use Concentr8 on a Mac, an iPhone and in the browser. Data lives only in the browser on each device, so the devices
disagree. The privacy policy said tasks stay on the device.

## Decision
Sync is off by default. When a signed-in student switches it on in Settings, the app uploads a copy of its saved data (without
the profile picture) to the server, and other devices with sync on download it. The newest save wins. Switching it off, or
deleting the account, deletes the copy. The privacy policy says so.

## Consequences
Two devices that change data at the same minute can lose the older change. TODO: merge tasks one by one instead of replacing everything.
