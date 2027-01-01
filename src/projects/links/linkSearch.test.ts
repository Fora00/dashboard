import { describe, expect, it } from 'vitest'
import type { LinkItem } from '../../lib/db'
import { searchLinks } from './linkSearch'

const link = (id: string, title: string, url: string, notes = '') => ({ id, title, url, notes }) as LinkItem

const links = [
  link('a', 'Caffè in moka', 'https://example.org/ricette', 'macinatura media'),
  link('b', 'Tipi di carta', 'https://xn--caff-8oa.example/citt%C3%A0', ''),
]
const ids = (q: string) => searchLinks(links, q).map((l) => l.id)

describe('searchLinks', () => {
  it('needs every word, each in title, address or notes, whatever accents and case', () => {
    expect(ids('CAFFE macinatura')).toEqual(['a'])
    expect(ids('example.org')).toEqual(['a'])
    expect(ids('caffe carta media')).toEqual([])
  })

  it('finds an address by the letters a person reads, not only as stored', () => {
    expect(ids('città')).toEqual(['b'])
    expect(ids('caffè')).toEqual(['a', 'b'])
  })

  it('keeps everything, in order, while nothing is typed', () => {
    expect(ids('  ')).toEqual(['a', 'b'])
  })
})
