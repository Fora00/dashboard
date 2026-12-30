import { describe, expect, it } from 'vitest'
import { buildHubLink, hasHubParams, parseHubParams } from './hubLink'
import { SITES_LINK_MAX_PARAM } from '../siti/sitesLink'
import { DAY_FOCUS_LINK_MAX_PARAM } from '../life/linkLimits'

const q = (s: string) => new URLSearchParams(s)

describe('parseHubParams', () => {
  it('keeps kind order, repeats in URL order, and leaves absent kinds out', () => {
    expect(parseHubParams(q('balances=b1&money=m1&sites=s1&money=m2'))).toEqual([
      { id: 'sites', parts: ['s1'], errors: [] },
      { id: 'money', parts: ['m1', 'm2'], errors: [] },
      { id: 'balances', parts: ['b1'], errors: [] },
    ])
    expect(parseHubParams(q('money=m1'))).toEqual([{ id: 'money', parts: ['m1'], errors: [] }])
  })

  it('ignores unknown params and empty values', () => {
    expect(parseHubParams(q('d=x&foo=bar&money=&balances=b1'))).toEqual([{ id: 'balances', parts: ['b1'], errors: [] }])
    expect(parseHubParams(q('d=x&foo=bar'))).toEqual([])
    expect(hasHubParams(q('d=x'))).toBe(false)
    expect(hasHubParams(q('d=x&sites=s'))).toBe(true)
  })

  it('refuses a repeated sites section only', () => {
    const out = parseHubParams(q('sites=s1&sites=s2&money=m1'))
    expect(out[0]!.id).toBe('sites')
    expect(out[0]!.errors).toHaveLength(1)
    expect(out[1]).toEqual({ id: 'money', parts: ['m1'], errors: [] })
  })

  it('orders the Life kinds first: Oggi, week, engines, habits, then sites, money, balances', () => {
    expect(parseHubParams(q('money=m1&habits=h1&sites=s1&engines=e1&week=w1&oggi=o1')).map((s) => s.id)).toEqual([
      'oggi',
      'week',
      'engines',
      'habits',
      'sites',
      'money',
    ])
    expect(hasHubParams(q('oggi=o1'))).toBe(true)
  })

  it('refuses a repeated week, engines or habits section only', () => {
    for (const id of ['week', 'engines', 'habits']) {
      const out = parseHubParams(q(`${id}=a&${id}=b&money=m1`))
      expect(out[0]!.id).toBe(id)
      expect(out[0]!.errors).toEqual(['2 link di questo tipo: ne serve uno solo'])
      expect(out[1]).toEqual({ id: 'money', parts: ['m1'], errors: [] })
    }
  })

  it('refuses an over-long part', () => {
    const long = 'a'.repeat(SITES_LINK_MAX_PARAM + 1)
    expect(parseHubParams(q(`sites=${long}`))[0]!.errors).toEqual(['Link troppo lungo'])
    expect(parseHubParams(q(`money=ok&money=${long}`))[0]!.errors).toEqual(['Parte 2: link troppo lungo'])
    expect(parseHubParams(q(`oggi=${'a'.repeat(DAY_FOCUS_LINK_MAX_PARAM + 1)}`))[0]!.errors).toEqual([
      'Link troppo lungo',
    ])
  })
})

describe('buildHubLink', () => {
  it('orders by kind, keeps repeats in order, keeps only the latest sites part, and round-trips', () => {
    const url = buildHubLink(
      [
        { kind: 'money', d: 'm1' },
        { kind: 'sites', d: 'old' },
        { kind: 'balances', d: 'b1' },
        { kind: 'money', d: 'm2' },
        { kind: 'sites', d: 'new' },
      ],
      'https://example.test/app/',
    )
    expect(url).toBe('https://example.test/app/#/import?sites=new&money=m1&money=m2&balances=b1')
    expect(parseHubParams(q(url.split('?')[1]!)).map((s) => s.parts)).toEqual([['new'], ['m1', 'm2'], ['b1']])
  })

  it('keeps every oggi day in the given order, only the latest habits part, before the others', () => {
    const url = buildHubLink(
      [
        { kind: 'money', d: 'm1' },
        { kind: 'habits', d: 'h-old' },
        { kind: 'oggi', d: 'o-mon' },
        { kind: 'week', d: 'w1' },
        { kind: 'oggi', d: 'o-tue' },
        { kind: 'habits', d: 'h-new' },
      ],
      'https://example.test/app/',
    )
    expect(url).toBe('https://example.test/app/#/import?oggi=o-mon&oggi=o-tue&week=w1&habits=h-new&money=m1')
  })
})
