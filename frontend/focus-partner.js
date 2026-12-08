/* AI-GENERATED: no wireframe needed, this adds no visible control (plan: docs/plans/one-on-one-focus-room.md, ADR 0071).
   Purpose: decides which ONE person a student is matched with in a Focus room, so the partner changes
            every hour, differs between courses, and changes again each time the student comes back to a Focus room button.
   Called by frontend/index.html (body-rooms script: BodyRooms.partner) and frontend/test/focus-partner.test.js.
   Calls nothing but localStorage (to remember how many times the student has seen a Focus room button). */
(function (root, factory) {
  const partner = factory();
  if (typeof module === 'object' && module.exports) module.exports = partner;
  if (root) root.FocusPartner = partner;
})(typeof window === 'undefined' ? null : window, function () {
  const HOUR = 3600000;
  const VIEWS = 'concentr8-focus-room-views';

  // Every input moves the pick by whole steps, so the next hour, the next view or the next course
  // always lands on a different person (as long as there is more than one person to choose from).
  function pick({ count, place = 0, now = Date.now(), views = 0 }) {
    if (!count) return -1;
    const step = place + Math.floor(now / HOUR) + views;
    return ((step % count) + count) % count;
  }

  // Body Doubling is place 0, each course is its position in the student's list plus one.
  // Why the position and not the name: two courses next to each other then never get the same person in the same hour.
  function placeOf(courseName, courses = []) {
    if (!courseName) return 0;
    const i = courses.findIndex((c) => c && c.name === courseName);
    if (i >= 0) return i + 1;
    let hash = 0; // A course that is not in the list (e.g. from the demo) still gets a stable place.
    for (const ch of String(courseName)) hash = (hash * 31 + ch.codePointAt(0)) % 9973;
    return hash + 1;
  }

  // Only a new visit counts as "seeing the button again"; a redraw of the same page keeps the same person.
  function showsFocusRoom(hash) {
    return /^#courses(\/|$)/.test(hash || '') || /^#toolbox\/body/.test(hash || '');
  }

  function readViews(storage) {
    try { return Number(storage.getItem(VIEWS)) || 0; } catch (_) { return 0; }
  }
  // `current` is the count this page already holds, so a blocked storage still moves on by one per visit.
  function countView(storage, current = readViews(storage)) {
    const next = current + 1;
    try { storage.setItem(VIEWS, String(next)); } catch (_) { /* Storage blocked: the partner still changes every hour. */ }
    return next;
  }

  return { pick, placeOf, showsFocusRoom, readViews, countView };
});
