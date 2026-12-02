# Concentr8 beta test plan

Run this before every beta release. Tick each line on a real browser (Chrome, Safari) and once on a phone-sized window.
"Auto" means a test already checks it (frontend `node --test test/*.test.js`, server `npm test`); the screen check is still needed.

## 1. First start
- [ ] Loading screen shows "Concentr8" with a moving line, then fades out (auto: boot.test.js)
- [ ] Onboarding asks for one task and lands in the chat
- [ ] With "less motion" on, the loading line is still

## 2. Account
- [ ] Continue with Google shows no "unverified app" warning (sign-in scope only)
- [ ] Signing out and in again keeps tasks (they live in the browser)
- [ ] Profile > Sign in & subscription lists Free $0, Plus $9.99, Pro $47.99 and the billing note, no "AI generated" text

## 3. Calendar
- [ ] Paste a private iCal address (Profile > Settings > Google Calendar): events appear, repeating events included
- [ ] D, W, M switch the view, J and K step; the two arrows are equal and close together
- [ ] Today's date has the dark filled badge; the header stays above all-day events when scrolling

## 4. Chat
- [ ] "I need to email my professor, 20 minutes" adds a to-do with an Undo line
- [ ] "I finished <task>" shows a "Done: <task>" button; pressing it ticks the task
- [ ] The AI panel opens with a short grow-in; no motion with "less motion"

## 5. Focus and rooms
- [ ] Start focus; Room > Video room opens a Jitsi call, Leave video returns to the grid
- [ ] Block App: apps show letter badges; the desktop app blocks a listed app

## 6. Settings
- [ ] Appearance: Light, Night, High contrast; the choice survives a reload and does not flash light first
- [ ] Phone call: three rows (morning, midday, night), one on by default, saving with all off is refused
- [ ] Saving shows "We will call you at ..." with the times that are switched on

## 7. Help and privacy
- [ ] `[` folds the sidebar, `?` lists all shortcuts, neither fires while typing
- [ ] Privacy policy has five sections and names Anthropic, Cartesia, Telnyx, Azure, Google, Jitsi

## 8. Founders only
- [ ] A normal account has no Admin entry; `/api/admin/stats` answers 403
- [ ] A founder (ADMIN_EMAILS set in Azure) sees Admin with counts; downloads and cost read "not measured yet"

## 9. Narrow screens
- [ ] Every page above is usable at 266 px and 390 px width (checked in Chrome on 2026-12-01 for Home, Profile pages, Room, Block App)

## 10. Server
- [ ] `/api/health` shows the new build and `googleSignin`, `googleEncryptionKey` true
- [ ] A test call ("Call me now") rings once, at the chosen number
