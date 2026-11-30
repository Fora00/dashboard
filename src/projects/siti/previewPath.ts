// Pure helpers for the site preview (/siti/:id/anteprima, SI4). The page reads
// the iframe's own address (same origin only, nothing is ever injected into
// the site) and turns it into the page path a note is about.

function parse(url: string): URL | null {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

function decode(s: string): string {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}

/** The site's folder: its url's path with a trailing slash ("/amarti/"). */
function siteBase(site: URL): string {
  return site.pathname.endsWith('/') ? site.pathname : `${site.pathname}/`
}

/**
 * The page path, relative to the site's folder, of an address the preview
 * iframe is showing: "https://x.github.io/amarti/chi-siamo/" for the site
 * "https://x.github.io/amarti/" is "/chi-siamo/". A trailing "index.html" is
 * dropped, the query and hash are kept (anchors and hash routes are pages too),
 * percent-escapes decoded for reading (the sheet caps the length).
 * An address on the same origin but outside the site's folder keeps its full
 * path. Null when there is nothing to say: no address, not http(s) (about:blank
 * before the first load), or another origin.
 */
export function sitePagePath(siteUrl: string, href: string | null): string | null {
  if (!href) return null
  const site = parse(siteUrl)
  const at = parse(href)
  if (!site || !at) return null
  if (at.protocol !== 'http:' && at.protocol !== 'https:') return null
  if (at.origin !== site.origin) return null
  const base = siteBase(site)
  let path = at.pathname
  if (path === base.slice(0, -1) || path.startsWith(base)) path = `/${path.slice(base.length)}`
  path = path.replace(/(^|\/)index\.html?$/i, '$1') || '/'
  return decode(path + at.search + at.hash)
}

/** True when the page can read the iframe's address: the site is on `origin`. */
export function isSameOrigin(siteUrl: string, origin: string): boolean {
  return parse(siteUrl)?.origin === origin
}
