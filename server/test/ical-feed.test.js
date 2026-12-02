// Purpose: checks the private iCal address reader (CON-90): the address check, times, repeats and changed dates.
// Called by: npm test. Calls: server/ical-feed.js only; no network.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkAddress, parseIcs, eventsInRange } = require('../ical-feed');

const wrap = body => `BEGIN:VCALENDAR\r\nX-WR-CALNAME:Study\r\n${body}\r\nEND:VCALENDAR\r\n`;
const range = (from, to) => [Date.parse(from), Date.parse(to)];
const list = (ics, from, to, zone = 'America/Los_Angeles') =>
  eventsInRange(parseIcs(wrap(ics)), 'f1', ...range(from, to), zone);

test('only private calendar addresses of known hosts are accepted', () => {
  assert.match(checkAddress('webcal://calendar.google.com/calendar/ical/x/private-abc/basic.ics'), /^https:\/\/calendar\.google\.com\//);
  for (const bad of ['http://calendar.google.com/a.ics', 'https://evil.example.com/a.ics', 'https://127.0.0.1/a.ics',
    'https://user:pw@calendar.google.com/a.ics', 'not a url', 'https://calendar.google.com.evil.com/a.ics']) {
    assert.throws(() => checkAddress(bad), { status: 400 }, bad);
  }
});

test('the calendar name is read and folded lines are joined', () => {
  const parsed = parseIcs(wrap('BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Long\r\n  title\r\nDTSTART:20261203T180000Z\r\nDTEND:20261203T190000Z\r\nEND:VEVENT'));
  assert.equal(parsed.name, 'Study');
  assert.equal(parsed.events[0].title, 'Long title');
});

test('a UTC time is shown in the viewer time zone', () => {
  const [e] = list('BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Lecture\r\nDTSTART:20261203T180000Z\r\nDTEND:20261203T190000Z\r\nEND:VEVENT',
    '2026-12-03T00:00:00Z', '2026-12-05T00:00:00Z');
  assert.equal(e.start, '2026-12-03T10:00');
  assert.equal(e.end, '2026-12-03T11:00');
  assert.equal(e.kind, 'google');
});

test('a time with its own zone is converted, summer time included', () => {
  const [e] = list('BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Seminar\r\nDTSTART;TZID=Europe/Berlin:20260701T100000\r\nDTEND;TZID=Europe/Berlin:20260701T110000\r\nEND:VEVENT',
    '2026-07-01T00:00:00Z', '2026-07-02T00:00:00Z');
  assert.equal(e.start, '2026-07-01T01:00');
});

test('an all-day event keeps its dates', () => {
  const [e] = list('BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Exam\r\nDTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261211\r\nEND:VEVENT',
    '2026-12-09T00:00:00Z', '2026-12-12T00:00:00Z');
  assert.deepEqual([e.allDay, e.start, e.end], [true, '2026-12-10', '2026-12-11']);
});

test('a weekly event on two days repeats, skips an excluded date and stops at COUNT', () => {
  const ics = 'BEGIN:VEVENT\r\nUID:w\r\nSUMMARY:Class\r\nDTSTART;TZID=America/Los_Angeles:20261201T100000\r\nDTEND;TZID=America/Los_Angeles:20261201T110000\r\n' +
    'RRULE:FREQ=WEEKLY;BYDAY=TU,TH;COUNT=4\r\nEXDATE;TZID=America/Los_Angeles:20261203T100000\r\nEND:VEVENT';
  const days = list(ics, '2026-11-30T00:00:00Z', '2027-02-01T00:00:00Z').map(e => e.start.slice(0, 10));
  assert.deepEqual(days, ['2026-12-01', '2026-12-08', '2026-12-10']);
});

test('a changed single date replaces the repeat of that date', () => {
  const ics = 'BEGIN:VEVENT\r\nUID:w\r\nSUMMARY:Class\r\nDTSTART:20261201T180000Z\r\nDTEND:20261201T190000Z\r\nRRULE:FREQ=DAILY;COUNT=3\r\nEND:VEVENT\r\n' +
    'BEGIN:VEVENT\r\nUID:w\r\nSUMMARY:Class moved\r\nRECURRENCE-ID:20261202T180000Z\r\nDTSTART:20261202T200000Z\r\nDTEND:20261202T210000Z\r\nEND:VEVENT';
  const events = list(ics, '2026-12-01T00:00:00Z', '2026-12-10T00:00:00Z');
  assert.equal(events.length, 3);
  assert.equal(events.filter(e => e.title === 'Class moved').length, 1);
  assert.equal(events.find(e => e.title === 'Class moved').start, '2026-12-02T12:00');
});

test('monthly on the first Monday and yearly events are found', () => {
  const monthly = list('BEGIN:VEVENT\r\nUID:m\r\nSUMMARY:Review\r\nDTSTART:20261207T170000Z\r\nDTEND:20261207T180000Z\r\nRRULE:FREQ=MONTHLY;BYDAY=1MO\r\nEND:VEVENT',
    '2027-01-01T00:00:00Z', '2027-02-28T00:00:00Z').map(e => e.start.slice(0, 10));
  assert.deepEqual(monthly, ['2027-01-04', '2027-02-01']);
  const yearly = list('BEGIN:VEVENT\r\nUID:y\r\nSUMMARY:Birthday\r\nDTSTART;VALUE=DATE:20260105\r\nRRULE:FREQ=YEARLY\r\nEND:VEVENT',
    '2028-01-01T00:00:00Z', '2028-02-01T00:00:00Z');
  assert.equal(yearly[0].start, '2028-01-05');
});

test('cancelled events and events outside the range are left out', () => {
  const ics = 'BEGIN:VEVENT\r\nUID:c\r\nSUMMARY:Off\r\nSTATUS:CANCELLED\r\nDTSTART:20261203T180000Z\r\nDTEND:20261203T190000Z\r\nEND:VEVENT\r\n' +
    'BEGIN:VEVENT\r\nUID:o\r\nSUMMARY:Later\r\nDTSTART:20270203T180000Z\r\nDTEND:20270203T190000Z\r\nEND:VEVENT';
  assert.deepEqual(list(ics, '2026-12-01T00:00:00Z', '2026-12-31T00:00:00Z'), []);
});

test('a calendar with many old repeating events still answers quickly (CON-90)', () => {
  let source = 'BEGIN:VCALENDAR\r\n';
  for (let i = 0; i < 300; i += 1) source += `BEGIN:VEVENT\r\nUID:r${i}\r\nDTSTART;TZID=Europe/Berlin:20150105T100000\r\nDTEND;TZID=Europe/Berlin:20150105T110000\r\nRRULE:FREQ=WEEKLY\r\nSUMMARY:Lecture ${i}\r\nEND:VEVENT\r\n`;
  const parsed = parseIcs(source + 'END:VCALENDAR\r\n');
  const began = Date.now();
  const events = eventsInRange(parsed, 'f', Date.parse('2026-12-07T00:00:00Z'), Date.parse('2026-12-14T00:00:00Z'), 'UTC');
  assert.equal(events.length, 300);
  assert.ok(Date.now() - began < 3000);
});
