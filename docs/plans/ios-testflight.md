# Plan: iPhone app updates through TestFlight

Go from Jonas: 2026-12-01 ("test flight").

## Why
Xcode is not on Jonas's Mac any more, so he cannot install new iPhone builds. A cloud Mac builds the app and sends it to TestFlight; Jonas updates from the TestFlight app on his phone.

## What gets built
- `.github/workflows/ios-testflight.yml` runs on a macOS runner when `ios/**` changes on `main` (or by hand).
- Steps: install XcodeGen, `xcodegen generate`, archive with automatic signing through the App Store Connect API key, export an `.ipa`, upload it to TestFlight.
- Build number = the GitHub run number, so every upload is newer than the last.

## Secrets Jonas adds himself (GitHub: concentr8/alpha → Settings → Secrets → Actions)
1. `APPSTORE_KEY_ID`, `APPSTORE_ISSUER_ID`, `APPSTORE_KEY_P8`: from App Store Connect → Users and Access → Integrations → App Store Connect API (role: App Manager). Claude never sees these values.
2. `APPLE_TEAM_ID`: the 10-character team ID from the Apple Developer account.

## One-time steps in App Store Connect (human)
- Create the app record for bundle ID `app.concentr8.ios` and add Jonas as internal tester.

## Risk
Screen Time (Family Controls) needs the *distribution* entitlement for the app and for each of the three extensions. Apple grants it by request (developer.apple.com/contact/request/family-controls-distribution). Without it TestFlight rejects the build. Until it is granted the workflow still builds and proves the project compiles.

## TODO
- The first run needs the secrets and the app record before it can upload.
