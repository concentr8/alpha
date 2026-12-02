'use strict';
// Purpose: checks that portrait photos are downloaded once a day and served from memory (CON-75).
// Run: node --test server/test/people-photos.test.js. Uses a fake fetch, no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPeoplePhotos } = require('../people-photos');

let calls = 0;
const fetchImpl = async (url) => {
  calls += 1;
  if (url.startsWith('https://pixabay.com/api/')) return Response.json({ hits: Array.from({ length: 8 }, (_, i) => ({ previewURL: `https://cdn.example/${i}.jpg` })) });
  return new Response(Buffer.from('jpeg'));
};

test('downloads six photos once and serves them from memory', async () => {
  let clock = 1000;
  const photos = createPeoplePhotos({ env: { PIXABAY_API_KEY: 'k' }, fetchImpl, now: () => clock });
  assert.equal((await photos.photo(0)).toString(), 'jpeg');
  assert.equal(await photos.photo(6), null);
  const afterFirst = calls;
  await photos.photo(3);
  assert.equal(calls, afterFirst);
  clock += 25 * 3600 * 1000;
  await photos.photo(1);
  assert.ok(calls > afterFirst);
});

test('without a Pixabay key there are no photos', async () => {
  assert.equal(await createPeoplePhotos({ env: {}, fetchImpl }).photo(0), null);
});
