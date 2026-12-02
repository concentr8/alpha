# Plan: December wishlist for the current beta

Status: Go given by Jonas on 2026-12-01 (several times; "you do everything", no questions after each pull request).
Tracking: Linear CON-59 (parent) with CON-60..CON-89. One small pull request per item, merged by Claude after the checks pass.
Frozen file: `frontend/index.html` may be edited for these items (Jonas agreed on 2026-12-01).

## Order
1. Sidebar icons (CON-81)
2. Report page (CON-74)
3. Calendar bug and polish (CON-78, CON-79)
4. Loading screen (CON-68)
5. Bear logo sketches (CON-67)
6. The rest, in the order of the Linear list.

## Rules for every item
- A short note on what the student sees; tests where there is logic; the live web app is checked in Chrome after the deploy.
- New texts get German, French and Spanish entries (ADR 0047).
- Anything that needs a secret: Jonas enters it himself in Azure; the server shows only works/fails in `/api/health` (ADR 0051).

## Item 1: Sidebar icons
Every main page in the sidebar (Home, Courses, Toolbox, To Do List, Data, Calendar) gets a simple line icon before its name,
in the style of the existing icons (24-grid, 1.7 stroke). No new colours or buttons. The page "Data" is renamed "Report" in item 2.

## Item 2: Report page (CON-74)
"Data" is now called "Report" (sidebar, page heading, "Session complete" button). Until 300 minutes of focus are recorded the
page shows only one sentence with the progress, plus "Reset all data" (which stays). Letter shortcuts D, W, Q, S, Y pick
Day, Week, Quarter, Semester, Year. The two arrows sit together next to the date, and History is closer to the section above.
Left for later: the admin overview (CON-75) and data collection (CON-73). The internal page key stays "Data" so no stored state breaks.

## Item 3: Calendar bug (CON-78)
The line that marks the current time was drawn over the sticky "Due" row when the student scrolled. The header and the
"Due" row now sit above the line (z-index 4 instead of 2). Nothing else changes in the picture.
Finding: Connect Google Calendar asks for a sensitive Google scope that Google has not verified, so students see a warning.
Sign in with Google itself (openid, email, profile) has no warning. Next: connect the calendar without that scope.

## Item 3b: Calendar with the private iCal address (CON-90)
Calendar settings get a field "Private calendar address". The server reads it (read-only, encrypted at rest, up to three).
See ADR 0052. Test: server/test/ical-feed.test.js; live: add a real address and see events on the right days.

## Item 3c: Calendar polish (CON-79)
Today's date in the calendar header is dark brown (ink) with a light number, so it no longer looks like the selected week.
New letters in the calendar: D day, W week, M month, J back one step, K forward one step (they press the existing buttons).
Existing: N new event, T today, arrow keys one day. Left for later: more letters for find time and the visibility list.

## Item 3d: Calendar arrows (CON-79, rest)
The back and forward arrows in the calendar are the same size (36 px) and sit closer together. The Report arrows were done in item 2.
Left for later: a help overlay that lists all letters.

## Item 4: Loading screen (CON-68)
A quiet screen with the name "Concentr8" and a small moving line shows until the page has loaded, then fades out. If scripts fail
it hides itself after six seconds. With "reduce motion" the line stands still. The bear logo joins it in item 5 (CON-67).

## Item 5: Bear logo sketches (CON-67)
30 black-and-white line sketches of a bear whose eyes are an eight lying on its side (20 of them) plus a few variants, in
`docs/design/bear-sketches/index.html`, and a prompt for an image tool. Jonas picks numbers; the chosen one then goes into the
loading screen, sidebar, icons and download page (later items).

## Item 6: Toolbox without favorites
The "Favorites" button and the star on every tool card are gone, so Suggested tools shows only the tools. The stored list
`tools.favorites` stays in saved data (old saves must still load) but nothing reads it.

## Item 7: Night mode and high contrast
Settings has a new "Appearance" choice: Light, Night, High contrast. It only swaps the colour names in `:root`
(`html[data-theme=...]`), so no component changes. The choice is saved in `settings.theme` and mirrored in localStorage
so the page does not flash light before the saved state loads.

## Item 8: Three calls in Settings
Profile > Phone call now shows a morning, a midday and a night call, each with its own time and switch. The server already
stored three slots (`callSlots`); the form only sends them. Morning is on by default, the other two start off. Saving needs
at least one call switched on.

## Item 9: Plans and billing placeholder
Profile > Sign in & subscription lists Free ($0), Plus ($9.99 per month) and Pro ($47.99 per month) and a Billing note.
Report history, bCourses sync, video rooms and team overview are in every plan; only the admin dashboard is excluded.
Plan names and differences are placeholders (marked AI generated) until Jack draws it. TODO: connect payment.

## Item 10: Chat can mark tasks done
The chat gets a fifth tool, `complete_todo`. When the student says they finished one of their open tasks, a "Done: title"
button appears; pressing it marks that task done. The app checks the title against the real open tasks, so the model can
never change a task that does not exist. Same pattern as the other chat buttons (ADR 0027). TODO: more actions
(start the timer, change call times) once Jack draws how they should look.

## Item 11: AI panel opens with an animation
The AI panel fades and grows in from the round AI button (0.2 s). Nothing moves for people who chose "less motion".

## Item 12: Video rooms
The Room page has a "Video room" button. It swaps the grid of people for a Jitsi call in an iframe (meet.jit.si), so
video never passes through Concentr8 and no new dependency is needed. The room name is `Concentr8-<host>`. Camera,
microphone and screen sharing are the only permissions the frame gets. Jitsi is a third party: it must be named in the
privacy policy (Item 14). TODO: private room names per group once teams exist.

## Item 13: Shortcuts and help list
`[` folds or opens the sidebar and `?` opens a list of every shortcut (calendar D W M J K, report D W Q S Y, Esc). They
never fire in text fields, with Ctrl/Cmd/Alt, or while a dialog is open. This finishes the help list left over from CON-79.

## Item 14: No visible "AI generated" notes
The only visible "AI generated" text (plans and billing) is removed. AI-generated parts keep the `AI-GENERATED:` comment in
the code (ADR 0054). `.preview-note` stays for real information.

Fix after looking at it on screen: the three call rows were stacked (checkbox above its name, times of different widths).
They are now one row each, name left and time right, checked in a 266 px wide window.

## Item 15: Privacy policy
Profile > Privacy policy now has five short sections: what stays on the device, what the server stores, who else sees data
(Anthropic, Cartesia, Telnyx, Azure, Google, Jitsi), what we do not do, and the student's choices. TODO: a public copy on
concentr8.me (needed for Google brand verification), and German/French/Spanish texts for the long paragraphs; a lawyer should
read it before the public beta.

## Item 16: Admin dashboard
Profile > Admin (founders only) shows counts: learners, Google sign-ins, phone calls, new this week, calls placed and
calls that led to a plan, calls and sign-ups today, guests today. Downloads and Google Cloud cost show "not measured yet".
Who is admin comes from the server setting ADMIN_EMAILS (ADR 0055). Jonas sets it once in Azure.

## Item 17: Block App icons
Every app on the block list gets a round badge with its first letter, drawn with existing tokens. Real logos would mean one
web request per app to a third party that then learns which apps the student blocks, so they are not used in the browser.
TODO: real logos in the desktop app, where the operating system already knows each app's icon.

## Item 18: Private calendar address works without Google calendar setup
Found by trying a real address on the live server: it answered "Not set up yet" because the calendar routes needed the
Google client and redirect settings even for iCal. Now iCal needs only TOKEN_ENCRYPTION_KEY; only the "Connect Google"
button needs the Google settings. The app also uses iCal events when it places tasks into free time.

## Item 3c: Big calendars no longer block the calendar page (CON-90)
A very large private calendar took about a minute to download. Now the last copy is served at once and refreshed in the
background (at most one refresh per calendar at a time). Only the very first load waits.

## Item 19: People photos (CON-75)
Body Doubling and the Room show a portrait photo instead of a letter. The photos are five friendly portraits chosen by Jonas
(frontend/people/), matched to the names by gender and cropped gently on the face. If a photo is missing, the letter stays.

## Item 20: bCourses courses and analysis (CON-72)
The Canvas import dialog shows the founder's real bCourses courses with the next assignment and how much is due in 14 days
(ADR 0056). Everyone else sees the demo import. TODO: import for all students needs a school-approved Canvas app.

## Item 21: Mac and iPhone sync (CON-81)
Optional sync (ADR 0057): Settings switch, server stores one copy, newest save wins, copy deleted when switched off.

## Item 22: Admin downloads (CON-85)
The Admin page shows the real number of app downloads (sum of the GitHub release files, cached one hour). TODO: Google Cloud cost
needs access to the billing data and stays "not measured yet".

## Item 23: Full-screen focus (CON-70)
A "Full screen" button on the focus page uses the browser's full screen: sidebar and AI button hide, the clock grows, Esc leaves.

## Item 24: Closing animation for the AI panel (CON-69)
The AI panel now fades out (0.18 s) when closed, like it fades in. No animation for "less motion".

## Item 25: Fuller Admin page and Block App tile icon
Admin now groups numbers into People, Phone calls, Tasks and Cost, adds plan rate, median time to a plan, failed calls, paused
learners, sync users, open tasks, and two 14-day bar charts (sign-ups, calls). Counts only. Cost stays "not measured yet".
The Block App tile icon is a circle with a slash instead of the old box.

## Item 26: Platforms and costs on the Admin page
Admin ends with "Platforms and costs": every outside service (Azure, Anthropic, Cartesia, Telnyx, ElevenLabs, Twilio, Google,
bCourses, GitHub, Joker, Jitsi, Linear, AWS closed) with its purpose, whether the server has it set up, the cost known so far
(from invoices in the founder's mail; unknown stays "not known yet") and a link to the bill. Source: server/platforms.js.
TODO: read the real amounts (Azure months after October, Joker invoice PDF, Cartesia, Telnyx) and replace the text.

## Item 27: Study data and personal flow (CON-73), Jonas: "please start" on 2026-12-01
Finished sessions are sent (length, tools, start hour, helpful; no task names) and the Toolbox shows "Your flow": for example
1 minute of breathing, then 25 minutes timer with a study room. "Start now" runs it, "Schedule" starts it at a chosen time while
Concentr8 is open. Admin shows counts. ADR 0058. Left: Claude wording, phone-call start, improvement graphs once there is data.

## Item 28: Room portraits fixed, moving study clips
Found on screen (Jonas's screenshot): the portraits were cut to forehead and hair because the image had no fixed height. They are now centered
in the tile, face high. In rooms each person also plays a short looping study clip from Pexels (free licence, matched to the name);
the portrait becomes a small round badge. If a clip cannot load, the portrait stays. Pexels is named in the privacy policy.

## Item 29: Clips match the portraits; today in the small month
Found live: Alex's clip showed a different-looking person than his portrait. Clips are re-matched. In the small month on the
Calendar page, today is now dark brown with a light number, so it no longer looks like the selected week.

## Item 30: Full-screen focus fix
Found on screen: in full screen the page was squeezed into the width of the hidden sidebar (title written one letter per line).
In full screen the page grid is now one column and the AI panel is hidden. Checked in the browser.
