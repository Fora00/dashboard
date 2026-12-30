// What "Scarica per offline" downloads, and what is really there (RV2). The build lists the course and vocabulary
// files that are not in the PWA precache (learning-content.json, vite.config.ts); "done" means every one of them is
// in the service worker's cache, not that a button was pressed once. A new build has new file names, so after an
// update the changed courses show up as missing.

/** The service worker's runtime cache for course content (cacheName in vite.config.ts). */
const CACHE = 'learning-courses'

/** The two Cache methods used here. */
interface CacheLike {
  match: (url: string, options?: CacheQueryOptions) => Promise<Response | undefined>
  add: (url: string) => Promise<void>
}

/** The build's content files as absolute paths; null when there is no list (dev server, first offline visit). */
export async function contentUrls(base: string, get: typeof fetch = fetch): Promise<string[] | null> {
  try {
    const res = await get(`${base}learning-content.json`)
    if (!res.ok) return null
    const list: unknown = await res.json()
    if (!Array.isArray(list)) return null
    return list.filter((f): f is string => typeof f === 'string').map((f) => base + f)
  } catch {
    return null
  }
}

export async function missingFrom(cache: CacheLike, urls: readonly string[]): Promise<string[]> {
  // ignoreVary, as in the service worker's route: names carry the content's hash, so a hit is always the right file.
  const hits = await Promise.all(urls.map((u) => cache.match(u, { ignoreVary: true })))
  return urls.filter((_, i) => !hits[i])
}

/** Adds `urls` to the cache, three at a time (quick on a good connection, gentle on a phone one). */
export async function addAll(cache: CacheLike, urls: readonly string[], onDone: (n: number) => void): Promise<void> {
  const queue = [...urls]
  let done = 0
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      await cache.add(url).catch(() => undefined) // still missing: counted by the check that follows
      onDone(++done)
    }
  }
  await Promise.all([worker(), worker(), worker()])
}

export const openContentCache = (): Promise<Cache> => caches.open(CACHE)
