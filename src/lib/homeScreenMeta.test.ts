import { describe, expect, it } from 'vitest'
import { applyManifestHref, DEFAULT_TITLE, homeScreenMeta } from './homeScreenMeta'
import { projects } from './projects'

const BASE = '/dashboard/'

describe('homeScreenMeta', () => {
  it('uses the project tile, name and manifest on every project page', () => {
    for (const p of projects) {
      expect(homeScreenMeta(p.path, BASE)).toEqual({
        iconHref: `/dashboard/icons/projects/${p.id}.png`,
        title: p.name,
        manifestHref: `/dashboard/manifests/${p.id}.webmanifest`,
      })
    }
  })

  it('every project has its tile in public/icons/projects', () => {
    const files = Object.keys(import.meta.glob('../../public/icons/projects/*.png'))
    for (const p of projects) {
      expect(files, p.id).toContain(`../../public/icons/projects/${p.id}.png`)
    }
  })

  it('keeps the project on its sub-pages', () => {
    expect(homeScreenMeta('/life/import', BASE)).toEqual({
      iconHref: '/dashboard/icons/projects/life.png',
      title: 'Life',
      manifestHref: '/dashboard/manifests/life.webmanifest',
    })
  })

  it('restores the app icon, name and manifest on Home and non-project routes', () => {
    const app = { iconHref: '/dashboard/icons/apple-touch-icon.png', title: DEFAULT_TITLE, manifestHref: null }
    expect(homeScreenMeta('/', BASE)).toEqual(app)
    expect(homeScreenMeta('/join/p/abc', BASE)).toEqual(app)
    expect(homeScreenMeta('/join/xyz', BASE)).toEqual(app)
    expect(DEFAULT_TITLE).toBe('Dashboard')
  })

  it('respects the base url', () => {
    expect(homeScreenMeta('/links', '/').iconHref).toBe('/icons/projects/links.png')
    expect(homeScreenMeta('/links', '/').manifestHref).toBe('/manifests/links.webmanifest')
  })
})

/** A <head> holding (or not) one <link rel="manifest">, with just what applyManifestHref touches. */
function fakeHead(href?: string) {
  const attrs = new Map<string, string>(href === undefined ? [] : [['href', href]])
  const link = {
    getAttribute: (n: string) => attrs.get(n) ?? null,
    setAttribute: (n: string, v: string) => void attrs.set(n, v),
  }
  const head = { querySelector: () => (href === undefined ? null : link) } as unknown as ParentNode
  return { head, href: () => attrs.get('href') }
}

describe('applyManifestHref', () => {
  it('points the manifest at a project and back at the app one', () => {
    const h = fakeHead('/dashboard/manifest.webmanifest')
    applyManifestHref(h.head, '/dashboard/manifests/tarocchi.webmanifest')
    expect(h.href()).toBe('/dashboard/manifests/tarocchi.webmanifest')
    applyManifestHref(h.head, '/dashboard/manifests/links.webmanifest')
    expect(h.href()).toBe('/dashboard/manifests/links.webmanifest')
    applyManifestHref(h.head, null)
    expect(h.href()).toBe('/dashboard/manifest.webmanifest')
  })

  it('does nothing without a manifest link (vite dev)', () => {
    const h = fakeHead()
    expect(() => applyManifestHref(h.head, '/dashboard/manifests/links.webmanifest')).not.toThrow()
  })
})
