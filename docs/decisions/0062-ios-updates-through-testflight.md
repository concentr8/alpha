# 0062 iPhone updates through TestFlight

Status: accepted (2026-12-01)

## Context
Installing the iPhone app needed Xcode on Jonas's Mac, which he removed.

## Decision
A GitHub Actions macOS job builds and uploads every `ios/` change to TestFlight with an App Store Connect API key. Secrets live only in GitHub Actions secrets.

## Consequences
Updates arrive in the TestFlight app. Needs the Family Controls distribution entitlement from Apple (see docs/plans/ios-testflight.md).
