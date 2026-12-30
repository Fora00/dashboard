import { describe, expect, it } from 'vitest'
import { loadDoc } from './doc'
import { DEFAULT_MARGINS } from './margins'

// Saved zines and .json files from older versions must keep opening.
const page = () => ({ bg: 'paper' as const, els: [] })
const text = { id: 't', type: 'text', x: 1, y: 2, w: 50, rot: 0, z: 1, text: 'ciao', font: 'typewriter', size: 5 }

describe('loadDoc on old shapes', () => {
  it.each([
    ['one margin and gutter, no kind', { margin: 7, gutter: 11 }, 4, 'booklet', { top: 7, outer: 7, spine: 11 }],
    ['nothing but pages', {}, 4, 'booklet', DEFAULT_MARGINS],
    ['a mini short of pages', { kind: 'mini' as const }, 4, 'mini', {}],
  ])('%s', (_, extra, n, kind, margins) => {
    const pages = Array.from({ length: n }, page)
    const doc = loadDoc({ v: 1, ...extra, pages: [{ bg: 'paper', els: [text as never] }, ...pages.slice(1)] })
    expect(doc.kind).toBe(kind)
    expect(doc.pages).toHaveLength(kind === 'mini' ? 8 : n)
    expect(doc.margins).toMatchObject(margins)
    expect(doc.pages[0]!.els[0]).toMatchObject({ text: 'ciao' })
    expect(doc).not.toHaveProperty('margin')
    expect(doc.print.mode).toBe('booklet')
  })
})
