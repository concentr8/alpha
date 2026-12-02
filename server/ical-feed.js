// Purpose: reads a private calendar address (iCal / .ics) and turns it into events for one time range.
// Called by: server/google-calendar.js (routes /google/ical and /google/events).
// Calls: the calendar host over HTTPS with fetch; no other dependency.
// Why this exists: Google's calendar permission needs a verification by Google, and until then every student sees a
// warning. A private iCal address needs no permission screen. It is read-only and the address is stored encrypted.
'use strict';

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const DAY = 86400000;
const MAX_BYTES = 15 * 1024 * 1024; // a calendar with many years of events with guests can pass 5 MB
const MAX_STEPS = 6000; // a safety stop for repeating events, so a strange rule cannot run for ever
const HOSTS = [/^calendar\.google\.com$/, /^outlook\.office365\.com$/, /^outlook\.live\.com$/,
  /^bcourses\.berkeley\.edu$/, /^p\d+-caldav\.icloud\.com$/];
const error = (status, message) => Object.assign(new Error(message), { status });

// --- the address ---

// Why a host list: the server fetches this address for the student, so it must never be pointed at the server's own network.
function checkAddress(value) {
  let url;
  try { url = new URL(String(value || '').trim().replace(/^webcal:/i, 'https:')); }
  catch (_) { throw error(400, 'This is not a calendar address.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !HOSTS.some(rule => rule.test(url.hostname))) {
    throw error(400, 'Use the private iCal address of Google Calendar, Outlook, iCloud or bCourses.');
  }
  return url.href;
}

async function fetchFeed(address, fetchImpl) {
  let response, text;
  try {
    response = await fetchImpl(address, { redirect: 'manual', signal: AbortSignal.timeout(50000),
      headers: { Accept: 'text/calendar' } });
    text = await response.text();
  } catch (err) {
    // Why a reason: "could not be loaded" alone does not say whether to retry. Only the error kind is shown, never the address.
    const kind = err && err.name === 'TimeoutError' ? 'it took too long to answer' : `network error ${(err && err.cause && err.cause.code) || (err && err.name) || 'unknown'}`;
    throw error(502, `The calendar could not be loaded (${kind}). Try again.`);
  }
  if (!response.ok) throw error(502, 'The calendar address did not work. Copy it again from your calendar settings.');
  if (text.length > MAX_BYTES) throw error(502, 'This calendar is too large to read. Use a calendar with fewer events.');
  if (!/^BEGIN:VCALENDAR/m.test(text)) throw error(502, 'This address is not a calendar.');
  return text;
}

// --- reading the file ---

function splitLine(line) {
  let quoted = false, at = -1;
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === '"') quoted = !quoted;
    else if (line[i] === ':' && !quoted) { at = i; break; }
  }
  if (at < 0) return null;
  const [name, ...params] = line.slice(0, at).split(';');
  return { name: name.toUpperCase(), value: line.slice(at + 1),
    params: Object.fromEntries(params.map(p => { const [k, ...v] = p.split('='); return [k.toUpperCase(), v.join('=').replace(/"/g, '')]; })) };
}

const text = value => value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

function stamp(line) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(line.value.trim());
  if (!m) return null;
  const parts = { y: +m[1], m: +m[2], d: +m[3] };
  if (m[4] === undefined || line.params.VALUE === 'DATE') return { ...parts, date: true };
  return { ...parts, h: +m[4], mi: +m[5], utc: Boolean(m[7]), tzid: line.params.TZID };
}

function parseIcs(source) {
  const lines = source.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const events = [];
  let calendarName = '', current = null;
  for (const raw of lines) {
    const line = splitLine(raw);
    if (!line) continue;
    if (line.name === 'BEGIN' && line.value === 'VEVENT') { current = { exdates: [] }; continue; }
    if (line.name === 'END' && line.value === 'VEVENT') { if (current?.start) events.push(current); current = null; continue; }
    if (!current) { if (line.name === 'X-WR-CALNAME') calendarName = text(line.value); continue; }
    if (line.name === 'UID') current.uid = line.value;
    else if (line.name === 'SUMMARY') current.title = text(line.value);
    else if (line.name === 'DESCRIPTION') current.notes = text(line.value);
    else if (line.name === 'STATUS') current.status = line.value.toUpperCase();
    else if (line.name === 'DTSTART') current.start = stamp(line);
    else if (line.name === 'DTEND') current.end = stamp(line);
    else if (line.name === 'RECURRENCE-ID') current.recurrenceId = stamp(line);
    else if (line.name === 'EXDATE') current.exdates.push(...line.value.split(',').map(v => stamp({ ...line, value: v })).filter(Boolean));
    else if (line.name === 'DURATION') current.duration = line.value;
    else if (line.name === 'RRULE') current.rule = Object.fromEntries(line.value.split(';').map(p => p.split('=')));
  }
  return { name: calendarName, events };
}

// --- time zones ---

// Why caches: a big calendar asks for the same few time zones thousands of times, and building a formatter is slow.
const zoneChecks = new Map(), wallFormatters = new Map();

function validZone(zone) {
  if (!zoneChecks.has(zone)) {
    try { new Intl.DateTimeFormat('en', { timeZone: zone }).format(); zoneChecks.set(zone, zone); } catch (_) { zoneChecks.set(zone, null); }
  }
  return zoneChecks.get(zone);
}

function wallFormatter(zone) {
  if (!wallFormatters.has(zone)) {
    wallFormatters.set(zone, new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }));
  }
  return wallFormatters.get(zone);
}

function wallAsUtc(ms, zone) {
  const p = Object.fromEntries(wallFormatter(zone).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
}

// Why two passes: the offset can change between the guess and the real moment (summer time).
function zonedInstant(y, m, d, h, mi, zone) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const first = guess - (wallAsUtc(guess, zone) - guess);
  return guess - (wallAsUtc(first, zone) - first);
}

function instantOf(t, fallbackZone) {
  if (t.utc) return Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi);
  return zonedInstant(t.y, t.m, t.d, t.h, t.mi, validZone(t.tzid) || fallbackZone);
}

const dateText = (y, m, d) => `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

function viewerTime(ms, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

// --- repeating events ---

function durationMs(text) {
  const m = /^(-)?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text || '');
  if (!m) return 0;
  return (+m[2] || 0) * 7 * DAY + (+m[3] || 0) * DAY + (+m[4] || 0) * 3600000 + (+m[5] || 0) * 60000 + (+m[6] || 0) * 1000;
}

function nthWeekday(year, month, weekday, nth) {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate(), found = [];
  for (let d = 1; d <= days; d += 1) if (new Date(Date.UTC(year, month - 1, d)).getUTCDay() === weekday) found.push(d);
  return nth > 0 ? found[nth - 1] : found[found.length + nth];
}

// Gives the wall-clock days (year, month, day) on which the event repeats, in order, from the first one.
function* repeatDays(start, rule) {
  const interval = Math.max(1, +rule.INTERVAL || 1), first = Date.UTC(start.y, start.m - 1, start.d);
  const byDay = (rule.BYDAY || '').split(',').filter(Boolean).map(v => ({ nth: parseInt(v, 10) || 0, day: WEEKDAYS.indexOf(v.slice(-2)) }));
  const monthDays = (rule.BYMONTHDAY || '').split(',').filter(Boolean).map(Number);
  const out = ms => { const d = new Date(ms); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
  if (rule.FREQ === 'DAILY') {
    for (let i = 0; ; i += 1) yield out(first + i * interval * DAY);
  } else if (rule.FREQ === 'WEEKLY') {
    const days = byDay.length ? byDay.map(x => x.day) : [new Date(first).getUTCDay()];
    const weekStart = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY; // weeks start on Monday
    for (let w = 0; ; w += 1) {
      for (const day of [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) {
        const ms = weekStart + (w * interval * 7 + (day + 6) % 7) * DAY;
        if (ms >= first) yield out(ms);
      }
    }
  } else if (rule.FREQ === 'MONTHLY') {
    for (let i = 0; ; i += 1) {
      const month = start.m - 1 + i * interval, y = start.y + Math.floor(month / 12), m = (month % 12) + 1;
      const list = byDay.length ? byDay.map(x => nthWeekday(y, m, x.day, x.nth || 1)).filter(Boolean)
        : (monthDays.length ? monthDays : [start.d]).filter(d => d <= new Date(Date.UTC(y, m, 0)).getUTCDate());
      for (const d of list.sort((a, b) => a - b)) if (Date.UTC(y, m - 1, d) >= first) yield { y, m, d };
    }
  } else if (rule.FREQ === 'YEARLY') {
    for (let i = 0; ; i += 1) {
      const y = start.y + i * interval;
      if (start.d <= new Date(Date.UTC(y, start.m, 0)).getUTCDate()) yield { y, m: start.m, d: start.d };
    }
  }
}

// Returns the starting moments (in ms, or day numbers for all-day events) of every repeat that touches the range.
function startsInRange(event, fromMs, toMs, zone) {
  const start = event.start, allDay = Boolean(start.date), tz = start.utc ? 'UTC' : validZone(start.tzid) || zone;
  const at = day => allDay ? Date.UTC(day.y, day.m - 1, day.d) : zonedInstant(day.y, day.m, day.d, start.h, start.mi, tz);
  if (!event.rule || !event.rule.FREQ) return [at(start)];
  const count = +event.rule.COUNT || Infinity;
  const until = event.rule.UNTIL ? (() => { const u = stamp({ value: event.rule.UNTIL, params: {} }); return u ? (u.date ? Date.UTC(u.y, u.m - 1, u.d) + DAY : Date.UTC(u.y, u.m - 1, u.d, u.h, u.mi) + 1) : Infinity; })() : Infinity;
  const skip = new Set(event.exdates.map(t => t.date ? Date.UTC(t.y, t.m - 1, t.d) : instantOf(t, tz)));
  const found = [];
  let steps = 0, made = 0;
  for (const day of repeatDays(start, event.rule)) {
    steps += 1;
    // Why a cheap check first: repeats long before the range only need counting, and finding their exact moment is slow.
    if (Date.UTC(day.y, day.m - 1, day.d) < fromMs - 16 * DAY) {
      if (steps > MAX_STEPS || made >= count) break;
      made += 1;
      continue;
    }
    const ms = at(day);
    if (steps > MAX_STEPS || made >= count || ms >= until || ms > toMs + 2 * DAY) break;
    made += 1;
    if (!skip.has(ms) && ms >= fromMs - 14 * DAY) found.push(ms);
  }
  return found;
}

// --- events for a range ---

// Why one list: a repeating event and its changed single dates arrive as separate entries; the change replaces that date.
function eventsInRange(parsed, feedId, fromMs, toMs, zone) {
  const changed = new Set(parsed.events.filter(e => e.recurrenceId && e.uid)
    .map(e => `${e.uid}|${e.recurrenceId.date ? Date.UTC(e.recurrenceId.y, e.recurrenceId.m - 1, e.recurrenceId.d) : instantOf(e.recurrenceId, e.start.utc ? 'UTC' : validZone(e.start.tzid) || zone)}`));
  const result = [];
  for (const event of parsed.events) {
    if (event.status === 'CANCELLED' || !event.start) continue;
    const allDay = Boolean(event.start.date), tz = event.start.utc ? 'UTC' : validZone(event.start.tzid) || zone;
    const first = allDay ? Date.UTC(event.start.y, event.start.m - 1, event.start.d) : instantOf(event.start, tz);
    const lengthMs = event.end ? (allDay ? Date.UTC(event.end.y, event.end.m - 1, event.end.d) : instantOf(event.end, tz)) - first
      : (event.duration ? durationMs(event.duration) : (allDay ? DAY : 0));
    for (const startMs of event.recurrenceId ? [first] : startsInRange(event, fromMs, toMs, zone)) {
      if (!event.recurrenceId && changed.has(`${event.uid}|${startMs}`)) continue;
      const endMs = startMs + Math.max(lengthMs, 0);
      if (endMs <= fromMs && startMs < fromMs || startMs >= toMs) continue;
      const day = ms => { const d = new Date(ms); return dateText(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
      result.push({ id: `ical:${feedId}:${event.uid || event.title}:${startMs}`, calendarId: `ical:${feedId}`,
        title: String(event.title || 'Untitled event').slice(0, 200),
        start: allDay ? day(startMs) : viewerTime(startMs, zone), end: allDay ? day(endMs) : viewerTime(endMs, zone),
        allDay, kind: 'google', readOnly: true, notes: String(event.notes || '').slice(0, 2000) });
    }
  }
  return result;
}

module.exports = { checkAddress, fetchFeed, parseIcs, eventsInRange, zonedInstant };
