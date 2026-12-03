'use strict';
// Purpose: the list of every outside service Concentr8 uses, what it is for, whether it is set up on the server, and what
//          it costs as far as we know. Shown on the Admin page (founders only), so the costs have one home.
// Called by: server/index.js (route /api/admin/platforms).
// Calls: nothing. It only looks at which settings exist (never their values), so no secret can leak through it.
// Why costs are written here: no provider offers one bill. Each line says where the number came from and when, so it can be
//   updated by hand when a new invoice arrives; null means "we do not know yet", never "free".

/** Each entry: name, what it does for the student, the setting that switches it on (or null), cost text, where to look. */
const PLATFORMS = [
  { name: 'Microsoft Azure (TUM account)', what: 'Runs the call server (App Service)', setting: null, cost: '$0.00 on the invoice of 2026-11-09 (28-31 Oct); later months not read yet', billing: 'https://portal.azure.com/#view/Microsoft_Azure_CostManagement/Menu/~/overview' },
  { name: 'Anthropic (Claude)', what: 'Chat, call planning, summaries', setting: 'ANTHROPIC_API_KEY', cost: 'Prepaid usage. Receipts by mail, e.g. EUR 91.04 on 2026-11-30 (may be the personal plan, not only this app)', billing: 'https://console.anthropic.com/settings/billing' },
  { name: 'Cartesia', what: 'Voice agent for the phone calls', setting: 'CARTESIA_API_KEY', cost: null, billing: 'https://play.cartesia.ai/' },
  { name: 'Telnyx', what: 'Phone numbers and call delivery', setting: 'TELNYX_API_KEY', cost: null, billing: 'https://portal.telnyx.com/' },
  { name: 'ElevenLabs', what: 'Older voice provider (VOICE_PROVIDER choice)', setting: 'ELEVENLABS_API_KEY', cost: null, billing: 'https://elevenlabs.io/app/subscription' },
  { name: 'Twilio', what: 'Older phone provider', setting: 'TWILIO_AUTH_TOKEN', cost: null, billing: 'https://console.twilio.com/' },
  { name: 'Google (sign-in and calendar)', what: 'Sign in with Google, calendar connection', setting: 'GOOGLE_CLIENT_ID', cost: 'No charge for OAuth sign-in; brand verification still open', billing: 'https://console.cloud.google.com/billing' },
  { name: 'bCourses (Canvas)', what: 'Courses and assignments for the founder', setting: 'CANVAS_TOKEN', cost: 'No charge', billing: 'https://bcourses.berkeley.edu/' },
  { name: 'Pixabay', what: 'No longer used for photos; the key is only health-checked', setting: 'PIXABAY_API_KEY', cost: 'No charge', billing: 'https://pixabay.com/service/about/api/' },
  { name: 'GitHub (Pages, Actions, releases)', what: 'Hosts the web app and downloads, runs tests and deploys', setting: null, cost: 'No charge on the free plan', billing: 'https://github.com/settings/billing' },
  { name: 'Joker.com', what: 'Domain concentr8.me (paid 2026-12-02)', setting: null, cost: 'Domain fee paid in advance; amount is in the invoice PDF, not read yet', billing: 'https://joker.com/goto/modify' },
  { name: 'Jitsi (meet.ffmuc.net)', what: 'Video rooms in the app', setting: null, cost: 'No charge', billing: 'https://jitsi.org/' },
  { name: 'Linear', what: 'Task tracking for the team', setting: null, cost: 'Not read yet', billing: 'https://linear.app/settings/billing' },
  { name: 'AWS', what: 'Closed in 2026 (confirmation by mail); nothing runs there', setting: null, cost: 'Closed, no running cost', billing: 'https://console.aws.amazon.com/billing/' },
];

/** The list with a live "set up" flag; `env` is process.env, and only its key names are looked at. */
function platforms(env) {
  return PLATFORMS.map(({ setting, ...rest }) => ({
    ...rest,
    configured: setting ? Boolean(env[setting]) : null, // null = no server setting is involved
  }));
}

module.exports = { platforms };
