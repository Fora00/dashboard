import { describe, expect, it } from 'vitest'
import { cleanTitle, oggiLines, parseTagged } from './syncThings.ts'

describe('sync: Things → Oggi', () => {
  it('strips emoji prefixes and stray markers', () => {
    expect(cleanTitle('🏡 Pagare affitto')).toBe('Pagare affitto')
    expect(cleanTitle('👨‍👩‍👧 Cena')).toBe('Cena')
    expect(cleanTitle('!~ Chiamare')).toBe('Chiamare')
    expect(cleanTitle('3 cose')).toBe('3 cose')
  })

  it('prefixes per subsection and dedupes in 🚨 → 🎯 → 🐌 order', () => {
    const r = oggiLines({ urgent: ['A'], focus: ['A', 'B'], late: ['B', 'C'] })
    expect(r.lines).toEqual(['!A', 'B', '~C'])
  })

  it('caps the focus at 3 and counts the rest', () => {
    const r = oggiLines({ urgent: [], focus: ['a', 'b', 'c', 'd'], late: [] })
    expect(r.lines).toEqual(['a', 'b', 'c'])
    expect(r.dropped.focus).toBe(1)
  })

  it('parses tag\\tname lines, ignoring unknown tags', () => {
    expect(parseTagged('🎯\tX\n🐌\tY\nfoo\tZ\n\n🚨\tW')).toEqual({ urgent: ['W'], focus: ['X'], late: ['Y'] })
  })
})
