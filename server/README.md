# Concentr8 call server

Phones you every morning, reads your next Canvas deadlines, asks which one you'll start and when,
and gives the answer to the Mac app. No dependencies, Node 18 or newer.

One server can phone many students: each signs up in the app with an invite code and gets their own token.

This is the reference version. If the server Replit Agent built works, use that one;
if not, run this folder on Replit instead (it follows the same API, see `../docs/call-server-api.md`).

## Run it on Replit

1. Import the GitHub repo into Replit, or copy this `server/` folder into a Node Repl.
2. Add these Secrets. Pick **one** way to phone people. Cartesia (a voice agent, most natural) is used first when its secrets are set, then Telnyx, then Twilio:

   **Cartesia** (setup: [`../docs/CARTESIA-SETUP.md`](../docs/CARTESIA-SETUP.md)).

   | Name | Value |
   |---|---|
   | `CARTESIA_API_KEY` | Cartesia Playground → API Keys |
   | `CARTESIA_AGENT_ID` | your agent's ID |
   | `CARTESIA_PHONE_NUMBER_ID` | the ID of your Cartesia phone number |
   | `CARTESIA_WEBHOOK_SECRET` | any long random string; also the Bearer token of the agent's `save_plan` tool |
   | `CARTESIA_STUCK_AGENT_ID` | optional: the stuck-call agent (`docs/CARTESIA-SETUP.md`, step 6). Turns on "Talk it through on the phone" in the app |

   **Telnyx** (used when `TELNYX_API_KEY` is set). New accounts can call their verified number right away.

   | Name | Value |
   |---|---|
   | `TELNYX_API_KEY` | Telnyx portal → API keys |
   | `TELNYX_ACCOUNT_SID` | your Telnyx account ID (UUID) |
   | `TELNYX_APP_ID` | ID of your TeXML Application (its Voice URL: `https://<your-url>/twilio/voice`, POST) |
   | `TELNYX_PHONE_NUMBER` | your Telnyx number, like `+15105550123` |

   **Twilio.** Since late 2025, calls to +1 numbers need an approved *Business* customer profile (error 21216 otherwise).

   | Name | Value |
   |---|---|
   | `TWILIO_ACCOUNT_SID` | starts with `AC`, from the Twilio console |
   | `TWILIO_AUTH_TOKEN` | from the Twilio console |
   | `TWILIO_PHONE_NUMBER` | your Twilio number |

   Both:

   | Name | Value |
   |---|---|
   | `USER_PHONE_NUMBER` | the phone to call (on trial accounts it must be your verified number) |
   | `APP_API_KEY` | any long password: the **owner's** key (your own app uses it) |
   | `REGISTER_CODE` | the invite code friends type in the app to sign up. Without it nobody can sign up |
   | `RECOVERY_CODE` | a separate long code the team can give a student whose Mac lost its token. In open-signup mode it is required before an existing phone number receives a replacement token |
   | `ANTHROPIC_API_KEY` | optional but recommended: Claude writes the first step when a student presses "I'm stuck" (the downloaded Mac app ships no key and asks the server), and makes the scripted Telnyx/Twilio call sound less scripted |
   | `CANVAS_TOKEN` | optional: bCourses access token, so the call reads your deadlines even when the Mac app is closed |
   | `CANVAS_FEED_URL` | optional, instead of the token: the bCourses calendar feed link |
   | `PIXABAY_API_KEY` | optional: Pixabay key for study-room photos and clips; `/api/health` shows only whether it works |
   | `PUBLIC_URL` | recommended after publishing: your deployment URL, e.g. `https://concentr8.replit.app` |

3. Run command: `cd server && npm start`.
4. Deploy it as something that keeps running (the 8:00 call needs the process awake).
   If your deployment sleeps, add a free external cron job that opens
   `https://<your-url>/cron/morning?key=<APP_API_KEY>` at 8:00 every day.

The server finds its own public address on Replit. Elsewhere, set `PUBLIC_URL`.

## Other settings

### Optional Google Calendar, read only

Set these **on the Node server**, never the frontend:

| Name | Meaning |
|---|---|
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID |
| `GOOGLE_CLIENT_SECRET` | Its client secret |
| `GOOGLE_REDIRECT_URI` | Exact registered HTTPS callback, ending `/google/callback` |
| `TOKEN_ENCRYPTION_KEY` | 32 random bytes encoded as 64 hexadecimal characters |
| `GOOGLE_SIGNIN_REDIRECT_URI` | Sign in with Google (same client ID and secret). Exact registered callback, ending `/auth/google/callback`. Asks for `openid email` only; Calendar stays a separate opt-in. New students need `OPEN_SIGNUPS=true`. |

Unset or invalid configuration returns “Not set up yet”; all existing app
features remain available. Local development alone may use an HTTP localhost
callback. Enable Calendar API in the Google project and register the callback
exactly. Review consent-screen audience/testing/verification requirements
before sharing with students. A school admin may block third-party access.
Do not put setup credentials or private feed addresses in issues or PRs.

The student uses their existing Concentr8 account, then Profile > Settings >
Google Calendar. Only `calendar.readonly` is requested. Choose up to three
calendars; events are not editable here. Disconnect removes stored credentials
and selections and attempts Google revocation. The server data file contains
only encrypted refresh tokens per student; the encryption key must be backed
up securely outside that file. Key rotation requires reconnecting.

Routes and shapes: `docs/plans/google-calendar.md` (from repository root).
`GET /google/status` is public and returns only `{configured}`. Other Google
data routes require the existing Bearer token; no query-key authentication.
Selection is `POST /google/calendars` with `{calendarIds:[...]}`.
Events accept RFC3339 `from`/exclusive `to`, maximum 62 days, and optional IANA
`timezone` (falls back to the student's stored timezone). No write routes.

OAuth state/tickets are process-local and expire after five minutes. This
matches the existing single-process data-file server: use one instance or
sticky routing. A multi-instance deployment needs shared transient storage
and a shared durable account store before enabling this connection.

Source references:
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/workspace/calendar/api/v3/reference/events/list
- https://developers.google.com/workspace/calendar/api/v3/reference/calendarList/list

Live consent must be checked with configured credentials; mocked tests are
not a claim that a particular school's admin permits this OAuth app.

| Name | Default | What it does |
|---|---|---|
| `PORT` | `3000` | |
| `MAX_SIGNUPS_PER_DAY` | `200` | new students per day |
| `PUBLIC_URL` | auto on Replit | base URL Twilio calls back |
| `DATA_FILE` | `server/data.json` | where tasks and answers are kept |
| `CALL_VOICE` | `Polly.Joanna-Neural` | the `<Say>` voice. Telnyx + ElevenLabs: `ElevenLabs.Default.<voice_id>` |
| `TELNYX_VOICE_KEY_REF` | none | Telnyx integration-secret name holding your ElevenLabs key (needs a paid ElevenLabs plan) |
| `TWILIO_VOICE` | | old name of `CALL_VOICE` |
| `VALIDATE_TWILIO_SIGNATURE` | off | set `true` to reject webhooks not signed by Twilio |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | model for first steps and the optional natural replies |
| `CHAT_PER_DAY` | `100` | AI chat answers per student per day (`POST /api/chat`) |
| `GUEST_CHAT_PER_DAY` | `10` | free chat messages per visitor per day without login (`POST /api/chat/guest`, UTC day) |
| `GUEST_CHAT_PER_IP_PER_DAY` | `30` | free chat messages per IP address per day (kept in memory only) |
| `GUEST_CHAT_GLOBAL_PER_DAY` | `200` | free chat messages for all visitors together per day, the brake for the Claude bill |
| `ELEVENLABS_API_KEY` | none | ElevenLabs key for spoken cues and voice input (`/api/voice/*`); without it voice is off |
| `ELEVENLABS_VOICE_ID` | none | the voice that reads aloud |
| `ELEVENLABS_TTS_MODEL` / `ELEVENLABS_STT_MODEL` | `eleven_multilingual_v2` / `scribe_v2` | models for speaking and listening |
| `VOICE_REQUESTS_PER_USER_PER_HOUR` | `60` | voice requests per student per hour |
| `VOICE_DAILY_SPEECH_CHARACTERS` / `VOICE_DAILY_TRANSCRIPTIONS` | `20000` / `200` | daily budget for the whole app |

## Many students

- Share the app and the invite code (`REGISTER_CODE`). In the app: **Settings → Morning call**, phone, invite code, tick the box, **Start my morning calls**.
- Every student has their own phone, call time, timezone and tasks. The server calls each at their own local time.
- Students can say “stop” on the call, or delete their account in the app (`DELETE /api/me`).
- Only your own bCourses can be read by the server (`CANVAS_TOKEN`). Everyone else's app pushes their tasks when it syncs.
- A Telnyx trial account calls only its verified numbers and 10 calls a day. For real use you need a paid carrier plan (or a carrier whose numbers can call anyone).
- Calling people needs their consent (in the US this is covered by the TCPA). The app asks for it when they sign up; keep the invite code among people who agreed.

## Tests

```sh
cd server && npm test
```

## Test without a phone

```sh
APP_API_KEY=test node index.js
curl -X POST localhost:3000/twilio/voice                      # what the call says first
curl -X POST "localhost:3000/twilio/gather?step=task&try=0" --data-urlencode "SpeechResult=the CS 188 project"
curl -X POST "localhost:3000/twilio/gather?step=time&try=0" --data-urlencode "SpeechResult=9:30 a.m."
curl -H "Authorization: Bearer test" localhost:3000/api/today
```

## Who may sign up

`OPEN_SIGNUPS=true`: anyone, no code. `REGISTER_CODE=<word>`: only people with the code. Neither: closed.
Open mode has no phone verification yet: someone could enter a stranger's number and the server would call it (the daily caps limit the damage). An existing number receives HTTP 409 unless the student enters the operator-provided `RECOVERY_CODE`; successful recovery replaces the old token.
