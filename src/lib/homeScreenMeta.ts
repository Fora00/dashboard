import { useEffect } from 'react'
import { projectForPath } from './accent'
import { projectManifestHref } from './projectManifest'

// IC4 EXPERIMENT: a different Home Screen icon, name and start page per
// project. iOS Safari reads <link rel="apple-touch-icon">,
// <meta name="apple-mobile-web-app-title"> and the manifest when "Add to Home
// Screen" is tapped, so on a project page we point all three at that project
// (manifests/<id>.webmanifest is emitted at build time by vite.config.ts,
// start_url `#/<id>`). See docs/ARCHITECTURE.md ("Per-project Home Screen
// icon") for the test steps, the limits and what to delete if Safari ignores it.

export const DEFAULT_TITLE = 'Dashboard'

export interface HomeScreenMeta {
  iconHref: string
  title: string
  /** The project's manifest, or null for the app's own (whatever index.html links). */
  manifestHref: string | null
}

/** Icon, Home Screen name and manifest for a route. `base` is import.meta.env.BASE_URL. */
export function homeScreenMeta(pathname: string, base: string): HomeScreenMeta {
  const p = projectForPath(pathname)
  return p
    ? { iconHref: `${base}icons/projects/${p.id}.png`, title: p.name, manifestHref: projectManifestHref(p.id, base) }
    : { iconHref: `${base}icons/apple-touch-icon.png`, title: DEFAULT_TITLE, manifestHref: null }
}

// The app manifest's href as index.html linked it, kept on the link itself.
const APP_MANIFEST_ATTR = 'data-app-manifest'

/**
 * Points <link rel="manifest"> at `href`, or back to the app's own when null.
 * Only rewrites a manifest index.html already links (the build does; `vite`
 * dev does not), so dev never links a manifest that isn't served.
 */
export function applyManifestHref(head: ParentNode, href: string | null): void {
  const link = head.querySelector('link[rel="manifest"]')
  if (!link) return
  let app = link.getAttribute(APP_MANIFEST_ATTR)
  if (app === null) {
    app = link.getAttribute('href') ?? ''
    link.setAttribute(APP_MANIFEST_ATTR, app)
  }
  const want = href ?? app
  if (link.getAttribute('href') !== want) link.setAttribute('href', want)
}

/** Keeps exactly one apple-touch-icon link, one apple-mobile-web-app-title meta and the manifest link in sync with the route. */
export function useHomeScreenMeta(pathname: string): void {
  useEffect(() => {
    const { iconHref, title, manifestHref } = homeScreenMeta(pathname, import.meta.env.BASE_URL)

    const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="apple-touch-icon"]')
    let link = links[0]
    for (const extra of [...links].slice(1)) extra.remove()
    if (!link) {
      link = document.createElement('link')
      link.rel = 'apple-touch-icon'
      document.head.appendChild(link)
    }
    if (link.getAttribute('href') !== iconHref) link.setAttribute('href', iconHref)

    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.name = 'apple-mobile-web-app-title'
      document.head.appendChild(meta)
    }
    meta.content = title

    applyManifestHref(document.head, manifestHref)
  }, [pathname])
}
