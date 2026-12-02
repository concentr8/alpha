'use strict';
// Purpose: turns a student's own finished focus sessions into a suggested "flow": which tools, how long, and when they
//          usually study well (for example one minute of breathing, then a 25 minute timer with a video room).
// Called by: server/index.js (routes /api/study-events and /api/flow).
// Calls: nothing. Pure functions, so they are easy to test.
// Why rules first: with only a few sessions a model would invent patterns. We count what really worked for this student
//   (sessions they called helpful, longer sessions) and say so in plain words. TODO: let Claude phrase the reason once a
//   student has enough sessions.

const MAX_EVENTS = 500;
const MIN_SESSIONS_TO_LEARN = 3;
const MIN_FOCUS_MINUTES = 5; // shorter sessions say little about what works
const DEFAULT_FLOW = { tools: ['breathing', 'timer'], minutes: 25 };
const KNOWN_TOOLS = ['timer', 'body', 'music', 'block', 'breathing', 'meditation', 'checklist', 'video'];

/** Keeps only the fields we need and drops anything odd, so a bad client cannot fill the store with junk. */
function cleanEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const finishedAt = Number(raw.finishedAt);
  const focusMs = Number(raw.focusMs);
  if (!Number.isFinite(finishedAt) || !Number.isFinite(focusMs) || focusMs < 0 || focusMs > 12 * 3600 * 1000) return null;
  const tools = (Array.isArray(raw.tools) ? raw.tools : []).filter((t) => KNOWN_TOOLS.includes(t)).slice(0, 8);
  const hour = Number(raw.startHour);
  return {
    id: String(raw.id || '').slice(0, 40),
    finishedAt,
    focusMs: Math.round(focusMs),
    tools: [...new Set(tools)].sort(),
    helpful: raw.helpful === true ? true : raw.helpful === false ? false : null,
    startHour: Number.isInteger(hour) && hour >= 0 && hour < 24 ? hour : null,
  };
}

/** Adds new events, skipping ones we already have (same id), and keeps the newest MAX_EVENTS. */
function addEvents(existing, incoming) {
  const list = Array.isArray(existing) ? existing.slice() : [];
  const seen = new Set(list.map((e) => e.id).filter(Boolean));
  for (const raw of Array.isArray(incoming) ? incoming.slice(0, 50) : []) {
    const e = cleanEvent(raw);
    if (!e || (e.id && seen.has(e.id))) continue;
    if (e.id) seen.add(e.id);
    list.push(e);
  }
  list.sort((a, b) => a.finishedAt - b.finishedAt);
  return list.slice(-MAX_EVENTS);
}

const weight = (e) => (e.helpful === true ? 2 : e.helpful === false ? 0.2 : 1) * Math.min(e.focusMs / 60000, 60) / 25;
const roundTo5 = (n) => Math.min(90, Math.max(10, Math.round(n / 5) * 5));

function stepsFor(tools, minutes) {
  const steps = [];
  if (tools.includes('breathing')) steps.push({ tool: 'breathing', minutes: 1 });
  if (tools.includes('meditation')) steps.push({ tool: 'meditation', minutes: 2 });
  steps.push({ tool: 'timer', minutes, with: tools.filter((t) => !['breathing', 'meditation', 'timer', 'checklist'].includes(t)) });
  return steps;
}

/** The suggested flow. `learned` says whether it comes from the student's own sessions or from the default. */
function suggestFlow(events) {
  const usable = (Array.isArray(events) ? events : []).filter((e) => e.focusMs >= MIN_FOCUS_MINUTES * 60000);
  if (usable.length < MIN_SESSIONS_TO_LEARN) {
    return { learned: false, sessions: usable.length, ...DEFAULT_FLOW, bestHour: null, steps: stepsFor(DEFAULT_FLOW.tools, DEFAULT_FLOW.minutes),
      reason: `A calm start: one minute of breathing, then ${DEFAULT_FLOW.minutes} minutes of focus. After ${MIN_SESSIONS_TO_LEARN} sessions this adapts to you.` };
  }
  const byTools = new Map();
  const byHour = new Map();
  for (const e of usable) {
    const key = e.tools.join('+');
    byTools.set(key, (byTools.get(key) || 0) + weight(e));
    if (e.startHour !== null) byHour.set(e.startHour, (byHour.get(e.startHour) || 0) + weight(e));
  }
  const bestKey = [...byTools.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const tools = bestKey ? bestKey.split('+') : DEFAULT_FLOW.tools;
  const same = usable.filter((e) => e.tools.join('+') === bestKey);
  const good = same.filter((e) => e.helpful !== false);
  const lengths = (good.length ? good : same).map((e) => e.focusMs / 60000).sort((a, b) => a - b);
  const minutes = roundTo5(lengths[Math.floor(lengths.length / 2)]);
  const bestHour = byHour.size ? [...byHour.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
  const toolText = tools.length ? tools.join(', ') : 'the timer';
  return { learned: true, sessions: usable.length, tools: tools.length ? tools : ['timer'], minutes, bestHour, steps: stepsFor(tools, minutes),
    reason: `From your ${usable.length} sessions: ${toolText} for about ${minutes} minutes worked best${bestHour === null ? '' : `, usually around ${String(bestHour).padStart(2, '0')}:00`}.` };
}

/** Compact numbers about what worked, for the sentence Claude writes. Nothing here can identify a task. */
function flowFacts(events) {
  const usable = (Array.isArray(events) ? events : []).filter((e) => e.focusMs >= MIN_FOCUS_MINUTES * 60000);
  const groups = new Map();
  for (const e of usable) {
    const key = e.tools.join('+') || 'timer';
    const g = groups.get(key) || { tools: key, sessions: 0, helpful: 0, rated: 0, minutes: 0 };
    g.sessions += 1;
    g.minutes += e.focusMs / 60000;
    if (e.helpful !== null) { g.rated += 1; if (e.helpful) g.helpful += 1; }
    groups.set(key, g);
  }
  return { sessions: usable.length, routines: [...groups.values()].map((g) => ({ tools: g.tools, sessions: g.sessions, helpfulOfRated: `${g.helpful}/${g.rated}`, averageMinutes: Math.round(g.minutes / g.sessions) })) };
}

module.exports = { flowFacts, addEvents, cleanEvent, suggestFlow, MAX_EVENTS, MIN_SESSIONS_TO_LEARN };
