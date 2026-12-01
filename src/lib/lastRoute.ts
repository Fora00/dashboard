// Resume where you were (2026-12-01). iOS reopens the home-screen app at its
// start_url (no hash, so the Home page) whenever it was closed in the
// background, and a new version activates exactly then: the owner landed on
// Home instead of Conti or Abitudini. Every route change is remembered (only
// the hash path, in localStorage); a launch without a route of its own goes
// back to it. A link with a route (shortcut, invite, import link) always wins.

const KEY = 'dashboard.last-route'

/** The route to restore at launch, or null to keep the url as it is. */
export function routeToRestore(hash: string, saved: string | null): string | null {
  if (hash !== '' && hash !== '#') return null
  if (!saved || !saved.startsWith('#/') || saved === '#/') return null
  return saved
}

/** At launch, before the router reads the url: back to the last route when the url has none. */
export function installLastRoute(): void {
  try {
    const target = routeToRestore(window.location.hash, localStorage.getItem(KEY))
    if (target) history.replaceState(history.state, '', target)
  } catch {
    // Storage blocked (Safari private mode): open as usual.
  }
}

/** Remembers a route (path + search, from the router). */
export function rememberRoute(pathAndSearch: string): void {
  try {
    localStorage.setItem(KEY, `#${pathAndSearch}`)
  } catch {
    // Storage blocked: just no resume.
  }
}
