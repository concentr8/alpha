'use strict';
// Run: node --test server/test   (no network: fetch is replaced by a fake)
// Proves that the bCourses and Pixabay checks say only works/fails and never repeat the token, the key or an answer body.
const test = require('node:test');
const assert = require('node:assert/strict');
const { checkCanvas, checkPixabay } = require('../key-checks.js');

const TOKEN = 'fake-canvas-token-123';
const KEY = 'fake-pixabay-key-456';
const realFetch = globalThis.fetch;
const seen = [];
let answer = () => new Response('{}', { status: 200 });
test.before(() => {
  globalThis.fetch = async (url, opts) => { seen.push({ url: String(url), headers: (opts && opts.headers) || {} }); return answer(); };
});
test.after(() => { globalThis.fetch = realFetch; });

test('nothing is checked when no token or key is set', async () => {
  assert.equal(await checkCanvas({}), null);
  assert.equal(await checkPixabay({}), null);
});

test('bCourses: works on 200, asks only who the token belongs to', async () => {
  seen.length = 0; answer = () => new Response('{"name":"A Student"}', { status: 200 });
  const r = await checkCanvas({ CANVAS_TOKEN: TOKEN });
  assert.equal(r.ok, true);
  assert.equal(seen[0].url, 'https://bcourses.berkeley.edu/api/v1/users/self');
  assert.equal(seen[0].headers.Authorization, `Bearer ${TOKEN}`);
  assert.ok(!JSON.stringify(r).includes('Student'));
});

test('bCourses: fails with the status only, no secret and no body', async () => {
  answer = () => new Response('{"errors":[{"message":"Invalid access token ' + TOKEN + '"}]}', { status: 401 });
  const r = await checkCanvas({ CANVAS_TOKEN: TOKEN });
  assert.equal(r.ok, false);
  assert.equal(r.detail, 'answered 401');
  assert.ok(!JSON.stringify(r).includes(TOKEN));
});

test('Pixabay: works on 200 and fails with the status only', async () => {
  answer = () => new Response('{"hits":[]}', { status: 200 });
  assert.equal((await checkPixabay({ PIXABAY_API_KEY: KEY })).ok, true);
  answer = () => new Response('[ERROR 400] Invalid key ' + KEY, { status: 400 });
  const r = await checkPixabay({ PIXABAY_API_KEY: KEY });
  assert.deepEqual([r.ok, r.detail], [false, 'answered 400']);
  assert.ok(!JSON.stringify(r).includes(KEY));
});

test('a network error shows only the error name, never the address with the key', async () => {
  answer = () => { throw Object.assign(new Error(`fetch failed for https://pixabay.com/api/?key=${KEY}`), { name: 'TypeError' }); };
  const r = await checkPixabay({ PIXABAY_API_KEY: KEY });
  assert.deepEqual([r.ok, r.detail], [false, 'TypeError']);
  assert.ok(!JSON.stringify(r).includes(KEY));
});
