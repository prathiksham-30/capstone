let indexCache;

/**
 * Fetch the full query index once and cache it.
 */
export async function fetchIndex() {
  if (indexCache) return indexCache;
  const resp = await fetch('/query-index.json');
  if (!resp.ok) {
    indexCache = [];
    return indexCache;
  }
  const { data } = await resp.json();
  indexCache = Array.isArray(data) ? data.filter((page) => page && typeof page === 'object') : [];
  return indexCache;
}

/**
 * Get all pages whose path starts with a given prefix.
 * e.g. getPagesByPath('/category/') → all 26 category pages
 */
export async function getPagesByPath(prefix) {
  const index = await fetchIndex();
  return index.filter((page) => typeof page.path === 'string' && page.path.startsWith(prefix));
}

/**
 * Search pages by title or description keyword.
 * e.g. searchPages('watches') → Men's Watches, Women's Watches pages
 */
export async function searchPages(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const index = await fetchIndex();
  return index.filter((page) => String(page.title || '').toLowerCase().includes(q)
    || String(page.description || '').toLowerCase().includes(q));
}
