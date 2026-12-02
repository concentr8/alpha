'use strict';
// Purpose: checks the download counter: sums all release files, caches, and says null (not 0) when GitHub cannot be reached (CON-85).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createDownloads } = require('../downloads');

test('adds up the downloads of every file of every release', async () => {
  const fetchImpl = async () => Response.json([{ assets: [{ download_count: 3 }, { download_count: 4 }] }, { assets: [{ download_count: 5 }] }]);
  assert.equal(await createDownloads({ fetchImpl }).count(), 12);
});

test('an unreachable GitHub is null, never 0', async () => {
  assert.equal(await createDownloads({ fetchImpl: async () => { throw new Error('offline'); } }).count(), null);
});

test('the answer is kept for an hour', async () => {
  let calls = 0;
  const downloads = createDownloads({ fetchImpl: async () => { calls += 1; return Response.json([]); } });
  await downloads.count(); await downloads.count();
  assert.equal(calls, 1);
});
