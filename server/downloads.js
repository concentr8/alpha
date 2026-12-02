// Purpose: counts how often the Concentr8 app was downloaded, for the Admin page (CON-85).
// Called by: server/index.js (GET /api/admin/stats). Calls: the public GitHub releases API of the website repo, no key needed.
// Why null on failure: "unknown" must never look like "zero downloads".
'use strict';

const CACHE_MS = 3600000, REPO = 'concentr8/concentr8.github.io';

function createDownloads({ fetchImpl = fetch, now = Date.now }) {
  let cache = null;

  async function count() {
    if (cache && cache.expires > now()) return cache.value;
    let value = null;
    try {
      const res = await fetchImpl(`https://api.github.com/repos/${REPO}/releases?per_page=100`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'concentr8-server' }, signal: AbortSignal.timeout(10000) });
      if (res.ok) value = (await res.json()).reduce((sum, release) => sum + (release.assets || []).reduce((n, asset) => n + (asset.download_count || 0), 0), 0);
    } catch (_) { /* Offline or rate limited: stays unknown. */ }
    cache = { value, expires: now() + (value === null ? 60000 : CACHE_MS) };
    return value;
  }

  return { count };
}

module.exports = { createDownloads };
