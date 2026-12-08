# Architecture

Status: skeleton with placeholders. Update this file in every pull request that
adds, moves or removes a file.

## Big picture
    Browser (frontend/index.html)  ->  Backend API (backend/src)  ->  Provider (Dial or ElevenLabs+Twilio)
                                              |                          Claude API (writes the call script)
                                              +-> Scheduler (runs jobs at each user's local time)

The frontend is mostly frozen (ADR 0001); approved page-specific changes are
listed in their plan and decision record. Calendar redesign is scoped to its
existing inline blocks plus the pure helper documented in ADR 0028.

## File map
| File | Purpose | Status |
|---|---|---|
| frontend/index.html | Whole UI in one file: Jack's redesign of 2026-11-03 (ADR 0036). Stores local data, chats included, in the browser (localStorage); Calendar exposes a separate in-memory read-only extension point. | Replaced by Jack's version |
| docs/evidence/mobile-layout/ | Before/after screenshots at phone width (proof for ADR 0014) | New |
| docs/evidence/calendar/ | 1440/390 before/after screenshots; README explains synthetic fixtures, per-PR images and browser checks | New |
| frontend/music/ | Four music loops for the Music page (ADR 0015) | New |
| docs/music-credits.md | Source and terms of every audio file | New |
| docs/design.md | Look of the frontend: tokens and components to reuse | Updated for 2026-10-31 Calendar redesign (ADR 0028) |
| backend/src/main.py | Creates the app, CORS, plugs in routers, /health | Works |
| backend/src/config.py | Reads all settings and secrets from the environment | Works |
| backend/src/calls/schemas.py | Data shapes: schedule input, stored schedule, call log entry | Works |
| backend/src/calls/router.py | Web addresses under /calls, thin; turns errors into HTTP statuses | Works |
| backend/src/calls/service.py | Business rules: consent, time zone, stop, calling hours, placing a call | Works (fake provider) |
| backend/src/calls/store.py | Remembers schedules and call status, in memory (ADR 0008) | Works, data lost on restart |
| backend/src/calls/phone.py | Hides phone numbers for logs | Works |
| backend/src/calls/scheduler.py | Runs the call jobs at the planned times | Not built |
| backend/Procfile | Start command for Heroku (see docs/deploy-heroku.md) | New |
| backend/src/voice/service.py | Speaks text and transcribes recordings with ElevenLabs, size limits, audio cache | New |
| backend/src/voice/limits.py | Spending limits: per visitor per hour, daily budget for the app | New |
| backend/src/voice/router.py | `/voice/speak` and `/voice/transcribe`, thin | New |
| backend/src/providers/base.py | Interface all voice providers follow, plus a fake one | Works |
| backend/src/providers/registry.py | Picks the provider named in VOICE_PROVIDER | Works |
| backend/src/providers/dial_provider.py | Dial adapter | Placeholder |
| backend/src/providers/elevenlabs_provider.py | ElevenLabs + Twilio adapter (API notes inside) | Placeholder |
| backend/src/providers/llm_claude.py | Claude writes the call script | Placeholder (fixed text) |
| backend/tests/test_voice_*.py | Tests for the voice rules, limits and addresses | New |
| backend/tests/ | Tests, mirror src/ | 3 files |
| docs/backend-overview.md | The backend on one page, for non-programmers | New |
| .github/workflows/ci.yml | Runs pytest on every pull request | New, untested on GitHub yet |
| .github/workflows/pages.yml | Publishes frontend/ as a website (GitHub Pages) | New |
| server/ | Concentr8 call server (Node, no dependencies), imported unchanged from intentguard-v2 | New, tests run in CI |
| .github/workflows/deploy-server.yml | Tests server/, deploys it to the Azure web app `concentr8-calls` (TUM subscription, Sweden Central; ADR 0050), then checks `/api/health` | New |
| docs/plans/download-site.md | Plan: download site, app builds, stable releases | New |
| docs/plans/ios-app.md | Plan: Concentr8 iPhone app with app blocking, focus check, tasks and chat | New, go given |
| docs/plans/ios-app-phase-1.md | Spec for the first unattended run of the iPhone app: layout, done-when, rules | New |
| docs/decisions/0043-ios-app-swiftui-and-xcodegen.md | ADR: iPhone app is native SwiftUI, project generated with XcodeGen | New, proposed |
| docs/decisions/0044-shield-screen-without-visible-ai-marker.md | ADR: the shield screen shows no "AI generated" text; the marker stays in the code and the pull request | New, proposed |
| ios/project.yml | XcodeGen definition of the iPhone app and its three Screen Time extensions; `xcodegen generate` writes the Xcode project (not committed) | New |
| ios/Shared/DesignTokens.swift | Colours and corner sizes from docs/design.md as Swift constants | New |
| ios/Shared/AppGroup.swift | App Group name and storage keys shared by the app and the extensions | New |
| ios/Shared/FocusSessionClock.swift | Plain focus session logic: start, stop, remaining time (no UI) | New |
| ios/Shared/AnswerStore.swift | The three "Are you focused?" answers and their storage with a time in the App Group | New |
| ios/Shared/SelectionStore.swift | Remembers the apps the student chose to block, for the Monitor extension | New |
| ios/Concentr8Tests/FocusSessionClockTests.swift | Tests for session timing with fixed dates | New, not run yet (no Xcode on the run machine) |
| ios/Concentr8Tests/AnswerStoreTests.swift | Tests for storing answers in a throw-away storage | New, not run yet (no Xcode on the run machine) |
| ios/Concentr8/Concentr8App.swift | Entry point of the iPhone app | New |
| ios/Concentr8/HomeView.swift | Home screen: choose apps to block, start and stop a focus session, link with a code, real next tasks (AI generated) | New |
| ios/Concentr8/TaskStore.swift | Links the phone with a code (ADR 0064), keeps its token in the Keychain, loads tasks from /api/tasks | New, not compiled locally |
| server/test/link-code.test.js | Tests: iPhone link code is one-use, expires, gives a phone token | New |
| ios/Concentr8/SessionController.swift | Screen Time permission, chosen apps, starts and stops the DeviceActivity schedule, follows the shared session | New, needs a real iPhone to try |
| ios/Concentr8/SampleTasks.swift | Sample data for the next-tasks list until the server contract is known | New |
| ios/Concentr8/Info.plist | App settings (name, version, launch screen) | New |
| ios/Concentr8/Concentr8.entitlements | Family Controls and App Group for the app | New, signing by a human |
| ios/Concentr8/Assets.xcassets/ | Images of the app: `AppIcon`, the desktop icon (`app/build/icon.png`) redrawn edge to edge, because iOS cuts the corners itself | New |
| ios/Concentr8Monitor/DeviceActivityMonitorExtension.swift | Monitor extension: shields the chosen apps while a session runs, lifts the shield at the end | New, needs a real iPhone to try |
| ios/Concentr8Monitor/Info.plist | Settings of the Monitor extension | New |
| ios/Concentr8Monitor/Concentr8Monitor.entitlements | Family Controls and App Group for the Monitor extension | New, signing by a human |
| ios/Concentr8ShieldConfig/ShieldConfigurationExtension.swift | Shield screen "Are you focused?" (AI generated, marker only in the code, ADR 0044); only two buttons fit | Tried on an iPhone 12 Pro; readable colours and icon added |
| ios/Concentr8ShieldConfig/Assets.xcassets/ | Images of the ShieldConfig extension: `ShieldIcon` (the round bear from the desktop icon) shown on the shield screen | New |
| ios/Concentr8ShieldConfig/Info.plist | Settings of the ShieldConfig extension | New |
| ios/Concentr8ShieldConfig/Concentr8ShieldConfig.entitlements | Family Controls and App Group for the ShieldConfig extension | New, signing by a human |
| ios/Concentr8ShieldAction/ShieldActionExtension.swift | Stores the shield answer with a time in the App Group | New, needs a real iPhone to try |
| ios/Concentr8ShieldAction/Info.plist | Settings of the ShieldAction extension | New |
| ios/Concentr8ShieldAction/Concentr8ShieldAction.entitlements | Family Controls and App Group for the ShieldAction extension | New, signing by a human |
| docs/decisions/0021-app-in-alpha-downloads-on-site-repo.md | ADR: builds in alpha, stable downloads on the site repo | New |
| app/main.js | Desktop app: opens `frontend/index.html` in a window; web links (and the Google sign-in) go to the default browser | New |
| app/desktop/links.js | Decides which addresses may go to the default browser: only http and https (ADR 0035) | New |
| app/preload.js | The one door from the page to the desktop part: `window.concentr8Desktop` (ADR 0024) | New |
| app/desktop/rules.js | Decides work, neutral or distraction for the program or page on screen | New (ported from the Cal Hacks app) |
| app/desktop/apps.js | Turns names in the block list ("YouTube") into app and website rules | New |
| app/desktop/platform.js | Reads the front program and browser tab, closes tabs, hides apps (AppleScript, Mac only) | New (ported) |
| app/desktop/platform-other.js | Same as platform.js for Windows (PowerShell) and Linux (xdotool, X11): program and window title, Ctrl+W, minimize | New |
| app/desktop/relevance.js | Plain rules first, then the AI check through the server (`/api/relevance`) | New (ported) |
| app/desktop/blocker.js | The focus loop: warn, wait 15 seconds, close, go back to the last work page. Demo mode (Demo app only, ADR 0067): close at the first sighting, look every 0.4 seconds, fixed list of distraction sites | New (ported) |
| app/desktop/bridge.js | Electron side of the door: starts and stops the blocker, shows notifications | New |
| app/test/desktop.test.js | Tests for the blocker with a fake screen and clock (`npm test` in app/) | New |
| frontend/concentr8-blocker.js | Hints and AI switch on the Block App page; starts the blocker during a session (AI generated) | New |
| app/package.json | App name, version, build settings (electron-builder) | New |
| app/build/icon.png | App icon | New (from the Cal Hacks app) |
| .github/workflows/app-beta.yml | Builds Mac, Windows, Linux apps on every merge and publishes a beta (Pre-release) | New |
| .github/workflows/promote-stable.yml | Copies a tested beta into a stable release on the website repo | New |
| .github/workflows/ios-testflight.yml | Builds the iPhone app on a cloud Mac and uploads it to TestFlight (ADR 0062) | New, needs Apple secrets |
| server/course-directory.js | Shared course directory per term: website, assignments, Claude web lookup, next-term website guess, daily refresh (ADR 0063) | New |
| server/test/course-directory.test.js, course-directory-api.test.js | Tests: directory logic and routes | New |
| frontend/concentr8-courses.js | Registers the student's courses in the directory and pulls its assignments into the To Do list | New |
| ios/Concentr8/SessionSync.swift | Phone side of the shared focus session: reads, starts and ends it on the server | New |
| ios/Concentr8Tests/SessionSyncTests.swift | Tests: reading the shared session from the server's answer | New |
| frontend/concentr8-session.js | Shares the running focus session with the student's other devices through the server | New |
| frontend/concentr8-insights.js | Report diagrams (boxes with arrows, bars) from the finished sessions, plus the next-time suggestion | New |
| frontend/concentr8-session-done.js | "Great, your study today" screen when a focus session ends; notes breathing/room for the Report | New |
| frontend/concentr8-breathing.js | Breathing phase of a focus session shows the Toolbox circle and counts breaths instead of a countdown | New |
| frontend/test/breathing.test.js | Test for the breath counter | New |
| frontend/test/insights.test.js, frontend/test/session-done.test.js | Tests for the two files above | New |
| frontend/test/session-sync.test.js | Tests: when the web app sends, follows or ends the shared session | New |
| server/session.js | The one live focus session per student: clean input, time-out | New |
| server/test/session.test.js | Tests: session rules and the /api/session routes | New |
| docs/plans/shared-focus-session.md | Plan: one focus session on phone, web and desktop | New |
| docs/decisions/0065-shared-focus-session.md | Why the session lives on the server and apps poll it | New |
| frontend/test/courses-sync.test.js | Tests: course codes, terms, new tasks only once | New |
| scripts/count-strings.js | Counts the English texts in the app (step 0 of docs/plans/languages.md); reads only, changes nothing | New |
| frontend/concentr8-server.js | Connects the web app to the server: AI chat (one answer per chat, Quick Start planning), Google sign-in and phone call setup (ADR 0022, 0032, 0036) | New |
| frontend/chat-history.js | Jack's chat history: stored chats, a new chat reuses an empty one, short chat titles. Pure, no network or storage (ADR 0036) | New |
| frontend/chat-scroll.js | Jack's chat scrolling: a conversation follows new messages only while the student is at the bottom (ADR 0037) | New |
| docs/plans/call-and-chat.md | Plan: phone call setup and AI chat in the app | New |
| docs/decisions/0027-chat-actions-and-tools-in-chat.md | ADR: chat actions from the model, tools inside the chat, no stored chat | New |
| docs/decisions/0022-frontend-talks-to-the-concentr8-server.md | ADR: what changed in the frozen frontend and why | New |
| server/voice.js | ElevenLabs speech for the app: read aloud and voice input, limits and audio cache (ADR 0023) | New |
| server/key-checks.js | Checks that the bCourses token and the Pixabay key work; /api/health shows only works/fails (ADR 0051) | New |
| server/test/key-checks.test.js | Tests: the checks never repeat a token, a key or an answer body | New |
| server/ical-feed.js | Reads a private iCal calendar address (checks the host, expands repeating events); no Google permission needed (ADR 0052) | New |
| server/test/ical-feed.test.js | Tests: address check, time zones, all-day events, repeats, changed dates | New |
| docs/decisions/0051-health-shows-whether-keys-work.md | ADR: /api/health shows whether the bCourses token and the Pixabay key work, never the secrets | New |
| server/test/voice.test.js | Tests for the voice routes | New |
| server/test/chat-actions.test.js | Tests for the chat `actions` (tool use): only valid actions get through, at most 2, bad times and unknown tools are dropped | New |
| server/test/guest-chat.test.js | Tests for the AI chat without login (`POST /api/chat/guest`): limits per guest, per address and overall | New |
| docs/plans/voice-on-azure.md | Plan: voice on the Azure server | New |
| docs/plans/chat-followups.md | Plan: follow-ups of the chat actions (due date, Back from chat cards, French "tu", translations) | New, waiting for a human go |
| docs/plans/chat-interview-and-google-login.md | Plan: chat asks first, time estimates, Google sign-in (CON-53 backend items) | New, waiting for a human go |
| docs/plans/simplicity-redesign.md | Plan: redesign of first start and Home for simplicity (flows, tokens, components, pull requests with acceptance criteria) | New, waiting for a human go |
| docs/decisions/0045-simplicity-redesign-decisions.md | ADR: five decisions for the redesign (warm colours, optional calendar step, rows instead of swipe cards, no visible AI note, Playwright) | New |
| docs/decisions/0046-design-tokens-simplicity-redesign.md | ADR: design tokens of the redesign (warm colours with contrast fixes, sizes, motion, one focus ring) | New |
| docs/evidence/simplicity/ | Before/after screenshots for each pull request of the simplicity redesign | New |
| docs/decisions/0047-translation-layer.md | ADR: translation layer with English text as the key; ?lang= for testing until the language switch | New |
| frontend/i18n.js | Translation layer: I18n.t(text, values), English fallback, fills {patterns} without translating the student's words | New |
| frontend/i18n/de.js, fr.js, es.js | German ("du"), French ("tu") and Spanish (Spain) texts keyed by the English text | New |
| frontend/test/i18n.test.js | Tests for the translation layer; fails when a text passed to t() lacks a translation | New |
| frontend/onboarding.js | Step 2 of the first start: calendar with a quiet "Not now" (no first-to-do step since 2026-12-01, ADR 0060) | New |
| frontend/test/onboarding.test.js | Tests for which first-start step shows when and which calendar is picked | New |
| docs/decisions/0048-first-start-in-three-steps.md | ADR: first start in three steps, calendar step right after sign-in, samples only in demo mode | New |
| docs/decisions/0050-call-server-runs-on-tum-azure.md | ADR: the app, tests and deploy use the call server on the TUM Azure subscription (`concentr8-calls`) | New |
| docs/plans/server-on-tum-azure.md | Plan: move the app to the running call server and deploy the current server code there | New, go given |
| docs/plans/wishlist-december.md | Plan: order and rules for the December wishlist items (CON-59..CON-89) | New, go given |
| docs/test-plan.md | The checklist to run before every beta release | New |
| frontend/home-next.js | Home's Next card, rows, add row and Undo notes; sorting and due-date words (ADR 0049) | New |
| frontend/test/home-next.test.js | Tests for the order of to-dos on Home, due-date words and time left | New |
| e2e/package.json, e2e/README.md | End-to-end browser tests: Playwright as the only dev dependency, `node --test`; how to run them (not in CI, which has no browser) | New |
| e2e/helpers.js | Shared test setup: serves frontend/ locally, launches Chrome (CHROME_PATH), mocks the Concentr8 server and Google with switchable scenarios | New |
| e2e/first-start.test.js | Browser tests for the first start: status line, calendar step in one click, see ADR 0060 | New |
| e2e/home.test.js | Browser tests for Home in demo mode: one-click focus, order, N key, Undo, empty card, reload, chat card, targets, 320 px, German | New |
| docs/decisions/0049-home-leads-with-the-next-to-do.md | ADR: Home leads with the next to-do, one-click focus, fresh Home on every start | New |
| frontend/index.html `simplicity-components.css` block | `c8-` building blocks of the redesign (buttons, checkbox, Next card, rows, field, messages, onboarding) | New |
| docs/design/baseline.md | Steps, clicks, screens, words and time of the five core tasks on main at 158af01; the yardstick for the redesign | New |
| docs/design/audit.md | Heuristic evaluation and three persona walkthroughs of first start and Home, with severity | New |
| docs/design/research.md | Sourced research (ADHD, onboarding, motion, WCAG 2.2 AA) and teardown of five reference apps | New |
| docs/design/mockups/ | Static before/after mockups (`index.html`), proposed tokens (`tokens.css`), screenshots of main (`before/`) | New |
| docs/design/test-report.md | Phase 3 of the simplicity redesign: the five core tasks before and after, the audit repeated, what was tested, fixed and left open | New |
| docs/design/user-test-script.md | 15-minute moderated test with 5 Berkeley students: tasks, what to observe, questions | New |
| docs/plans/sign-in-on-first-open.md | Plan: the Google sign-in page opens when a signed-out student starts the app | New |
| docs/plans/todos-on-calendar.md | Plan: new to-dos are placed on the calendar by themselves, with or without Google Calendar | New |
| docs/decisions/0041-todos-placed-on-the-calendar.md | ADR: new to-dos get a block by themselves, and the rules that protect the week | New |
| docs/plans/demo-without-google.md | Plan: a `?demo` link opens the app without a Google account | New, waiting for a human go |
| docs/decisions/0042-demo-link-without-google.md | ADR: the one exception to the Google sign-in, for demos | New, proposed |
| frontend/concentr8-demo.js | Demo mode: `?demo` skips Google sign-in; fixed chat answer with three to-dos and their steps (ADR 0042). AI generated | New |
| frontend/test/demo.test.js | Tests for demo mode: switch on/off, the fixed answer, due dates | New |
| frontend/concentr8-demo-stage.js | Staged story of the product video, only with `?demo=video`: sign-in, connect Google Calendar and bCourses, scripted chat, simulated "I can't focus" call, focus room countdown, celebration, seeded Report diagrams (boxes with arrows, bars), director keys (Alt+D, Alt+0 to 9) (ADR 0068) | Changed |
| frontend/test/demo-stage.test.js | Tests: staged switch, chat answers, import plan, seeded week, Report diagram numbers, call script | Changed |
| .github/workflows/app-demo.yml | Builds "Concentr8 Demo" (Mac, Windows) by hand and publishes it as its own Pre-release `demo-<number>`, never latest, never a beta (ADR 0067) | New |
| docs/plans/demo-video.md | Plan: demo version for the product video, five minute story, how to run and film it | New, built on Jonas's request |
| docs/decisions/0067-demo-app-for-the-product-video.md | ADR: separate Demo app, staged demo story, instant blocker | New |
| docs/evidence/demo-video/ | Screenshots of the staged demo in Chrome (sign-in, import, home, breathing, phone shield, focus room) | New | (old story, outdated, see demo-story)
| docs/evidence/demo-story/ | Screenshots of the new demo story in Chrome (connect, chat, breathing, blocker, call, room, celebration, report) | New |
| docs/plans/cartesia-demo-agent.md | Plan: what to paste into the Cartesia stuck agent so the real call says what the demo call says | New |
| docs/decisions/0068-demo-story-with-chat-call-and-report.md | ADR: new demo story, no bear, no phone preview, simulated call, seeded Report | New |
| frontend/task-placement.js | Gives a new to-do a block in the first free slot, with or without Google Calendar (ADR 0041) | New |
| frontend/test/task-placement.test.js | Tests for placing to-dos: slots, deadlines, waiting for Google, deleted and finished blocks | New |
| frontend/focus-partner.js | Picks the ONE person a student meets in a Focus room: new person every hour, per course and per visit (ADR 0071) | New |
| frontend/test/focus-partner.test.js | Tests for the Focus room partner: stable on redraw, changes by hour, course and visit; room shows two tiles | New |
| docs/decisions/0038-sign-in-required-on-start.md | ADR: students sign in with Google before the app opens; no guest mode | New |
| docs/decisions/0040-google-first-on-start.md | ADR: a signed-out student goes straight to Google; the Concentr8 page is only the fallback | New |
| docs/decisions/0039-calendar-optional-in-settings.md | ADR: the calendar is optional and connected in Settings, so sign-in is Google's standard page | New |
| frontend/test/signin.test.js | Tests for the sign-in page on start: opens signed out, cannot be closed, stays away when signed in | New |
| docs/decisions/0023-voice-on-the-node-server.md | ADR: voice moves from Heroku to the Node server | New |
| .env.example | Names of required secrets | Works |
| docs/plans/calendar-redesign.md | Approved calendar-only redesign plan | New |
| docs/plans/calendar-wireframes.md | Text wireframes for Jack before implementation | New |
| docs/plans/calendar-find-time.md | Approved calendar-only availability plan | New |
| docs/plans/google-calendar.md | Approved read-only OAuth, frontend contract and future ICS fallback | New |
| docs/plans/google-signin.md | Plan: sign in with Google only, calendar required | New, waiting for a human go |
| docs/plans/estimate-time-first.md | Plan: chat to-dos keep their confirmed time estimate and show it in the to-do list and calendar (CON-35) | New |
| docs/plans/brain-dump-and-profile-picture.md | Plan: Home brain dump, due dates from the chat, profile picture (CON-32, 33, 34, 36) | New |
| docs/plans/start-focus-minimal.md | Plan: Start focus dialog with one field, everything else under Advanced | New |
| docs/plans/quickstart-button.md | Plan: Quick start button on Home, one click into a 10 minute focus session (CON-38) | New |
| server/google-calendar.js | Per-student read-only OAuth, encrypted refresh credentials, calendar selection and event pagination | New |
| server/test/google-calendar.test.js | Mocked OAuth, cookie/state/PKCE, isolation, selection, range, timezone and disconnect tests | New |
| frontend/concentr8-google-calendar.js | Runtime Settings dialog and in-memory read-only calendar adapter; calls the same Concentr8 server | New |
| docs/decisions/0030-google-calendar-readonly.md | OAuth identity, credential storage and read-only data boundaries | New |
| server/google-signin.js | Sign in with Google: ticket, state, cookie, PKCE, account by Google `sub`, token handed to the app once (ADR 0032) | New |
| server/test/google-signin.test.js | Mocked Google: whole flow, openid email only, bad tokens, wrong cookie or state, expiry, closed sign-ups, limits, no leaks | New |
| docs/decisions/0032-sign-in-with-google.md | ADR: Google sign-in, phone only for calls, calendar stays a separate opt-in | New |
| docs/decisions/0033-calendar-required-after-sign-in.md | ADR: after signing in the calendar step is required; phone and Canvas come later, optional | New |
| docs/decisions/0034-google-name-with-profile-scope.md | ADR: sign-in also asks for the Google name (`profile` scope); the app fills the name only while it is empty | New |
| docs/decisions/0036-jack-redesign-takes-over-the-frontend.md | ADR: Jack's redesign becomes the frontend; what came from him and what was kept | New |
| docs/decisions/0035-google-sign-in-in-default-browser.md | ADR: desktop sign-in opens in the default browser; a blocked window shows "Open in browser" | New |
| frontend/concentr8-signin.js | Step 1 of the first start: sends a signed-out student to Google (ADR 0038, 0040) and shows "Opening Google sign-in…" meanwhile (ADR 0048); its "Continue with Google" screen is the fallback and cannot be closed; continues in the browser when no window can open (ADR 0035) | Updated |
| server/test/calendar-availability.test.js | Pure availability boundaries and conflict tests | New |
| docs/decisions/0029-calendar-availability.md | Working hours, task estimates and availability semantics | New |
| frontend/calendar-tools.js | Dependency-free local date and deterministic quick-add helpers used by CalendarUI and its Node tests | New (ADR 0028) |
| server/test/chat-history.test.js | Node tests for chat-history.js: restore and clean saved chats, switching, titles | New |
| server/test/chat-scroll.test.js | Node tests for chat-scroll.js with a fake log and fake animation frames | New |
| frontend/test/chat-history.test.js | VM regression tests for saved chats, drafts, in-flight replies, reset and Quick Start; mocked storage and fetch; included in server npm test | Restored |
| frontend/test/chat-scroll.test.js | Regression tests for layout-aware scrolling, resize, hidden views and cleanup using fake frames and observers; included in server npm test | Restored |
| frontend/test/boot.test.js | Tests: the loading screen is in the page, hides itself, respects reduced motion | New |
| frontend/test/theme.test.js | Tests: night mode and high contrast exist, are saved in settings, applied before first paint | New |
| frontend/test/call-slots.test.js | Tests: the phone call page offers three calls and sends callSlots | New |
| frontend/test/pricing.test.js | Tests: plans and billing placeholder shows the three prices | New |
| frontend/test/agent-animation.test.js | Tests: the AI panel opening animation and its reduced-motion rule | New |
| frontend/test/video-room.test.js | Tests: the Room page opens a Jitsi video room with limited permissions | New |
| frontend/test/shortcuts.test.js | Tests: sidebar shortcut and the shortcuts list | New |
| frontend/test/privacy.test.js | Tests: the privacy policy names every service that receives data | New |
| frontend/test/admin-page.test.js | Tests: the admin page is only offered to admins | New |
| frontend/test/app-icons.test.js | Tests: block list letter badges, no logo requests | New |
| frontend/test/ical-calendar-list.test.js | Tests: iCal calendars are on the visible-calendars list, events may load for 70 s | New |
| server/test/admin-stats.test.js | Tests: only ADMIN_EMAILS may read /api/admin/stats, counts only | New |
| frontend/people/ | Five friendly portrait photos from Jonas (alex, sam, adam, cathy, mina), cropped on the face | New |
| frontend/test/people-photos.test.js | Tests: photos in Body Doubling and Room, letter as fallback | New |
| server/bcourses.js | Reads the owner's courses and upcoming assignments from bCourses and counts the work due in 14 days (ADR 0056) | New |
| server/test/bcourses.test.js | Tests: course list, workload numbers, no token | New |
| frontend/test/bcourses-import.test.js | Tests: founders get real courses, others the demo | New |
| frontend/concentr8-flow.js | Sends finished sessions (signed in, switchable) and shows "Your flow" on the Toolbox with Start now and Schedule (ADR 0058) | New |
| frontend/test/flow.test.js | Tests: signed-in only, no task names, card and switch exist | New |
| server/flows.js | Cleans study events and suggests a flow from what helped this student | New |
| server/test/flows.test.js | Tests: cleaning, cap, default flow, learning, routes | New |
| frontend/concentr8-sync.js | Optional sync of the student's data between devices (last write wins); off until switched on in Settings (ADR 0057) | New |
| frontend/test/sync.test.js | Tests: off by default, no picture uploaded, Settings switch with DE/FR/ES texts | New |
| server/test/sync.test.js | Tests: save, load and delete of the sync copy | New |
| server/downloads.js | Adds up the app downloads from the public GitHub releases for the Admin page; null when unknown | New |
| server/test/downloads.test.js | Tests: sum, null on failure, one hour cache | New |
| server/platforms.js | The list of outside services with purpose, set-up flag and known cost, for the Admin page | New |
| server/test/platforms.test.js | Tests: list complete, no secret value shown, unknown cost stays null | New |
| server/test/ical-refresh.test.js | Tests: an old calendar copy is served at once and refreshed in the background | New |
| server/test/calendar-tools.test.js | Node built-in tests for calendar date boundaries and quick-add valid, invalid and ambiguous input | New |
| docs/decisions/0028-calendar-redesign.md | Calendar-only design, parsing, timezone and read-only external-event boundaries | New |

## How a call happens (target flow)
1. User agrees to calls and picks days and a time. The API stores the schedule
   with the time of consent (works today, in memory).
2. The scheduler fires at that local time.
3. service.py checks the rules, asks Claude for a short script, asks the
   provider to place the call, stores only the status.

## Where to read next
- Calendar changes and setup: docs/plans/google-calendar.md and server/README.md.
- Why things are built this way: docs/decisions/
- The backend on one page: docs/backend-overview.md
- What we are building now: docs/plans/call-feature.md
- Mac app with app blocking (draft): docs/plans/mac-app.md
- ElevenLabs across the app (draft): docs/plans/elevenlabs.md
- Spoken meditation and voice input (built): docs/plans/voice-and-sound.md
- AI assistant connected to an LLM (draft): docs/plans/ai-assistant.md
- Put the backend online: docs/deploy-heroku.md
- Phone layout (built): docs/plans/mobile-layout.md

## Rules GitHub should enforce (repo owner sets them once)
Settings > Branches > rule for `main`: require a pull request with 1 approval,
require the `tests` check to pass, block force pushes. Branch protection may
not be available for private repos on a free plan.
| docs/decisions/0037-jack-warm-design-2026-11-04.md | ADR: Jack's warm design of 2026-11-04 merged the way ADR 0036 describes | New |
| docs/design/bear-sketches/ | 30 black-and-white bear logo sketches (SVG) with a gallery page, for Jonas to choose from (CON-67) | New |
| docs/design/bear-logo-prompt.md | The prompt that describes the bear logo for an image or vector tool | New |

## Cache busting
The module scripts in `frontend/index.html` carry `?v=YYYYMMDD`. Browsers keep old scripts otherwise, so students and
Jonas kept seeing old screens after a release. Change the number whenever a module changes.
