// Purpose: gives the Room and Body Doubling pages a few portrait photos (CON-75). Pixabay does not allow hotlinking,
// so the server downloads six small previews once a day and serves them itself.
// Called by: server/index.js (GET /api/people-photos/<number>). Calls: the Pixabay API and the preview image links it returns.
'use strict';

const COUNT = 6, DAY_MS = 24 * 3600 * 1000;

function createPeoplePhotos({ env, fetchImpl = fetch, now = Date.now }) {
  let cache = null, loading = null;

  async function download() {
    const search = `https://pixabay.com/api/?key=${encodeURIComponent(env.PIXABAY_API_KEY)}&q=headshot+portrait&category=people&image_type=photo&orientation=horizontal&safesearch=true&per_page=${COUNT + 6}`;
    const found = await (await fetchImpl(search, { signal: AbortSignal.timeout(15000) })).json();
    const images = [];
    for (const hit of (found.hits || [])) {
      if (images.length === COUNT) break;
      const reply = await fetchImpl(hit.previewURL, { signal: AbortSignal.timeout(15000) });
      if (reply.ok) images.push(Buffer.from(await reply.arrayBuffer()));
    }
    cache = { images, expires: now() + DAY_MS };
    return cache;
  }

  // Why one shared promise: several pages asking at once should cause one download, not six.
  async function photo(index) {
    if (!env.PIXABAY_API_KEY) return null;
    if (!cache || cache.expires <= now()) {
      loading = loading || download().finally(() => { loading = null; });
      try { await loading; } catch (_) { if (!cache) return null; }
    }
    return cache.images[index] || null;
  }

  return { photo };
}

module.exports = { createPeoplePhotos, COUNT };
