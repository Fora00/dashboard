import { describe, expect, it } from 'vitest'
import { isSameOrigin, sitePagePath } from './previewPath'

// Invented hosts only.
const SITE = 'https://example-user.github.io/shop-site/'

describe('sitePagePath', () => {
  it('is relative to the site folder', () => {
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/')).toBe('/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site')).toBe('/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/chi-siamo/')).toBe('/chi-siamo/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/a/b.html')).toBe('/a/b.html')
  })

  it('accepts a site url without a trailing slash', () => {
    expect(sitePagePath('https://example-user.github.io/shop-site', 'https://example-user.github.io/shop-site/x')).toBe(
      '/x',
    )
  })

  it('drops a trailing index.html', () => {
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/index.html')).toBe('/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/galleria/index.htm')).toBe('/galleria/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/myindex.html')).toBe('/myindex.html')
  })

  it('keeps the query and the hash, decodes escapes', () => {
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/?p=2#contatti')).toBe('/?p=2#contatti')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/#/menu')).toBe('/#/menu')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site/caff%C3%A8/')).toBe('/caffè/')
  })

  it('keeps the full path outside the site folder on the same origin', () => {
    expect(sitePagePath(SITE, 'https://example-user.github.io/blog/post/')).toBe('/blog/post/')
    expect(sitePagePath(SITE, 'https://example-user.github.io/shop-site-old/')).toBe('/shop-site-old/')
  })

  it('works for a site at the root of its host', () => {
    expect(sitePagePath('https://shop.example.org', 'https://shop.example.org/')).toBe('/')
    expect(sitePagePath('https://shop.example.org/', 'https://shop.example.org/menu')).toBe('/menu')
  })

  it('is null with nothing to read', () => {
    expect(sitePagePath(SITE, null)).toBeNull()
    expect(sitePagePath(SITE, '')).toBeNull()
    expect(sitePagePath(SITE, 'about:blank')).toBeNull()
    expect(sitePagePath(SITE, 'https://other.example.org/shop-site/')).toBeNull()
    expect(sitePagePath('not a url', 'https://example-user.github.io/')).toBeNull()
  })
})

describe('isSameOrigin', () => {
  it('compares the origin', () => {
    expect(isSameOrigin(SITE, 'https://example-user.github.io')).toBe(true)
    expect(isSameOrigin(SITE, 'http://example-user.github.io')).toBe(false)
    expect(isSameOrigin('https://shop.example.org/', 'https://example-user.github.io')).toBe(false)
    expect(isSameOrigin('nope', 'https://example-user.github.io')).toBe(false)
  })
})
