import { describe, expect, it } from 'vitest'
import { PoliteHttp, assertFetchable, isAllowed, isBlockedHost, parseRobots, readCapped } from './http.ts'

const allowed = (robots: string, path: string) => isAllowed(parseRobots(robots).rules, path)

describe('parseRobots', () => {
  it('uses our group over *', () => {
    const r = parseRobots(
      ['User-agent: *', 'Disallow: /', '', 'User-agent: dashboard-events-crawler', 'Disallow: /private'].join('\n'),
    )
    expect(isAllowed(r.rules, '/events')).toBe(true)
    expect(isAllowed(r.rules, '/private/x')).toBe(false)
  })

  it('falls back to * when no group names us', () => {
    expect(allowed('User-agent: googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /api/', '/api/x')).toBe(false)
    expect(allowed('User-agent: googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /api/', '/events')).toBe(true)
  })

  it('an empty Disallow allows everything', () => {
    expect(allowed('User-agent: *\nDisallow:', '/anything')).toBe(true)
  })

  it('ignores comments, CRLF, case of keys and blank lines', () => {
    const txt = 'USER-AGENT: *  # everyone\r\n\r\ndisallow: /opendata # no\r\n'
    expect(allowed(txt, '/opendata/api')).toBe(false)
    expect(allowed(txt, '/other')).toBe(true)
  })

  describe('Crawl-delay', () => {
    it('reads it from the chosen group', () => {
      expect(parseRobots('User-agent: *\nCrawl-delay: 10').crawlDelay).toBe(10)
    })
    it('supports fractions', () => {
      expect(parseRobots('User-agent: *\nCrawl-delay: 2.5').crawlDelay).toBe(2.5)
    })
    it('caps absurd values at 30 s', () => {
      expect(parseRobots('User-agent: *\nCrawl-delay: 86400').crawlDelay).toBe(30)
    })
    it('ignores junk, zero and negative values', () => {
      expect(parseRobots('User-agent: *\nCrawl-delay: soon').crawlDelay).toBe(0)
      expect(parseRobots('User-agent: *\nCrawl-delay: -5').crawlDelay).toBe(0)
    })
    it('does not break the group: rules after it still apply', () => {
      expect(allowed('User-agent: *\nCrawl-delay: 10\nDisallow: /x', '/x')).toBe(false)
    })
  })
})

describe('isAllowed', () => {
  it('prefix match, including the query string', () => {
    const txt = 'User-agent: *\nDisallow: /search'
    expect(allowed(txt, '/search')).toBe(false)
    expect(allowed(txt, '/search?q=1')).toBe(false)
    expect(allowed(txt, '/other')).toBe(true)
  })

  it('the longest match wins: Allow can carve a hole in a Disallow', () => {
    // trentogiovani: /opendata is disallowed but the calendar path is allowed.
    const txt = 'User-agent: *\nDisallow: /opendata\nAllow: /opendata/api/calendar'
    expect(allowed(txt, '/opendata/api/calendar?x=1')).toBe(true)
    expect(allowed(txt, '/opendata/api/content/search')).toBe(false)
  })

  it('Allow wins a tie, whichever comes first', () => {
    expect(allowed('User-agent: *\nDisallow: /a\nAllow: /a', '/a')).toBe(true)
    expect(allowed('User-agent: *\nAllow: /a\nDisallow: /a', '/a')).toBe(true)
  })

  it('* matches any run of characters', () => {
    const txt = 'User-agent: *\nDisallow: /*/print\nDisallow: /*?ical='
    expect(allowed(txt, '/events/42/print')).toBe(false)
    expect(allowed(txt, '/events/?ical=1')).toBe(false)
    expect(allowed(txt, '/events/42')).toBe(true)
  })

  it('$ anchors the end of the path', () => {
    const txt = 'User-agent: *\nDisallow: /*.pdf$'
    expect(allowed(txt, '/docs/a.pdf')).toBe(false)
    expect(allowed(txt, '/docs/a.pdf?download=1')).toBe(true)
    expect(allowed(txt, '/docs/a.pdfx')).toBe(true)
  })

  it('regex metacharacters in a pattern are literal', () => {
    const txt = 'User-agent: *\nDisallow: /a.b+c(d)'
    expect(allowed(txt, '/a.b+c(d)')).toBe(false)
    expect(allowed(txt, '/aXb+c(d)')).toBe(true)
  })
})

describe('fetch hardening', () => {
  const robots404 = () => new Response('', { status: 404 })

  it('blocks loopback, private and link-local hosts and non-http(s) URLs', () => {
    for (const h of [
      'localhost',
      '127.0.0.1',
      '10.0.0.5',
      '192.168.1.1',
      '172.20.0.1',
      '169.254.169.254',
      '[::1]',
      'fd00::1',
    ])
      expect(isBlockedHost(h), h).toBe(true)
    for (const h of ['example.com', '8.8.8.8', '172.32.0.1']) expect(isBlockedHost(h), h).toBe(false)
    expect(() => assertFetchable(new URL('file:///etc/passwd'))).toThrow(/non-http/)
    expect(() => assertFetchable(new URL('http://127.0.0.1/x'))).toThrow(/private/)
    expect(() => assertFetchable(new URL('https://example.com/x'))).not.toThrow()
  })

  it('readCapped rejects an oversized Content-Length and an oversized stream', async () => {
    await expect(readCapped(new Response('x', { headers: { 'content-length': '100' } }), 10)).rejects.toThrow(
      /too large/,
    )
    await expect(readCapped(new Response('x'.repeat(50)), 10)).rejects.toThrow(/too large/)
    await expect(readCapped(new Response('hello'), 10)).resolves.toBe('hello')
  })

  it('refuses a redirect to a private host without requesting it', async () => {
    const seen: string[] = []
    const http = new PoliteHttp({
      minDelayMs: 0,
      fetch: (async (u: URL) => {
        seen.push(u.href)
        if (u.pathname === '/robots.txt') return robots404()
        return new Response('', {
          status: 302,
          headers: { location: 'http://169.254.169.254/latest' },
        })
      }) as unknown as typeof fetch,
    })
    await expect(http.get('https://example.com/a')).rejects.toThrow(/private/)
    expect(seen.some((u) => u.includes('169.254'))).toBe(false)
  })

  it('refuses a non-http(s) URL and an over-cap body', async () => {
    const http = new PoliteHttp({
      minDelayMs: 0,
      fetch: (async (u: URL) =>
        u.pathname === '/robots.txt'
          ? robots404()
          : new Response('x', {
              headers: { 'content-length': String(6 * 1024 * 1024) },
            })) as unknown as typeof fetch,
    })
    await expect(http.get('ftp://example.com/a')).rejects.toThrow(/non-http/)
    await expect(http.get('https://example.com/big')).rejects.toThrow(/too large/)
  })

  it('stops asking a host after repeated timeouts, not after scattered ones', async () => {
    let asked = 0
    const http = new PoliteHttp({
      minDelayMs: 0,
      fetch: (async (u: URL) => {
        if (u.pathname === '/robots.txt') return robots404()
        asked++
        if (u.pathname === '/slow') throw new DOMException('timed out', 'TimeoutError')
        return new Response('ok')
      }) as unknown as typeof fetch,
    })
    const ctx = http.context('src', 100, 0, 90)
    const slow = () => ctx.fetchText('https://slow.test/slow').catch((e: Error) => e.message)
    await slow()
    await slow()
    await ctx.fetchText('https://slow.test/fine')
    await slow()
    await slow()
    expect(ctx.stopped?.()).toBeNull()
    await slow()
    expect(ctx.stopped?.()).toMatch(/slow\.test/)
    const before = asked
    expect(await slow()).toMatch(/gave up/)
    expect(asked).toBe(before)
    // Another host is still served.
    expect((await ctx.fetchText('https://fine.test/a')).text).toBe('ok')
  })
})
