import { describe, expect, it } from 'vitest'
import {
  allHave,
  applyStyle,
  clearStyle,
  commonValue,
  fixRuns,
  mapRange,
  normalizeRuns,
  plainOf,
  replaceText,
  runCss,
  runsFromPieces,
  runsOf,
  setRuns,
  splitAt,
  stepSize,
  wordAt,
  type Run,
} from './runs'

const color = (k: string) => `var(--c-${k})`

describe('zine per-word runs', () => {
  it('a plain text has one unstyled run and keeps no runs field', () => {
    const el: { text: string; runs?: Run[] } = { text: 'ciao mondo' }
    expect(runsOf(el)).toEqual([{ text: 'ciao mondo' }])
    setRuns(el, runsOf(el))
    expect(el).toEqual({ text: 'ciao mondo' })
    expect(runsOf({ text: '' })).toEqual([])
  })

  it('normalises: drops empty runs, merges same styles, cleans defaults', () => {
    expect(
      normalizeRuns([
        { text: 'a', bold: true },
        { text: '', color: 'red' },
        { text: 'b', bold: true, size: 1 },
        { text: 'c', underline: false, font: 'ransom' },
        { text: 'd' },
      ]),
    ).toEqual([{ text: 'ab', bold: true }, { text: 'cd' }])
  })

  it('splits at offsets', () => {
    expect(splitAt([{ text: 'abcdef' }], 2, 4)).toEqual([{ text: 'ab' }, { text: 'cd' }, { text: 'ef' }])
    expect(splitAt([{ text: 'ab' }, { text: 'cd', bold: true }], 2, 0, 4)).toEqual([
      { text: 'ab' },
      { text: 'cd', bold: true },
    ])
  })

  it('applies a style to a range across run boundaries', () => {
    const runs: Run[] = [{ text: 'uno ' }, { text: 'due', color: 'red' }, { text: ' tre' }]
    const out = applyStyle(runs, 2, 9, { bold: true })
    expect(out).toEqual([
      { text: 'un' },
      { text: 'o ', bold: true },
      { text: 'due', color: 'red', bold: true },
      { text: ' t', bold: true },
      { text: 're' },
    ])
    expect(plainOf(out)).toBe('uno due tre')
    // Removing it again merges back to the start.
    expect(applyStyle(out, 0, 11, { bold: undefined })).toEqual(runs)
    // Reversed and empty ranges.
    expect(applyStyle(runs, 9, 2, { bold: true })).toEqual(out)
    expect(applyStyle(runs, 3, 3, { bold: true })).toEqual(runs)
  })

  it('clears, toggles state, common values and size steps', () => {
    const runs: Run[] = [
      { text: 'ab', bold: true, color: 'red' },
      { text: 'cd', bold: true, size: 2 },
    ]
    expect(allHave(runs, 0, 4, 'bold')).toBe(true)
    expect(allHave(runs, 1, 3, 'underline')).toBe(false)
    expect(commonValue(runs, 0, 2, 'color')).toBe('red')
    expect(commonValue(runs, 0, 4, 'color')).toBeUndefined()
    expect(clearStyle(runs, 0, 4)).toEqual([{ text: 'abcd' }])
    expect(mapRange(runs, 0, 4, (s) => ({ ...s, size: stepSize(s.size, 1) }))).toEqual([
      { text: 'ab', bold: true, color: 'red', size: 1.25 },
      { text: 'cd', bold: true, size: 2.5 },
    ])
    expect(stepSize(undefined, -1)).toBe(0.85)
    expect(stepSize(4, 1)).toBe(4)
    expect(stepSize(0.5, -1)).toBe(0.5)
  })

  it('textarea edits keep the styles of what was not retyped', () => {
    const runs: Run[] = [{ text: 'ciao ' }, { text: 'bel', bold: true }, { text: ' mondo' }]
    // Typing at the end of the bold word continues it.
    expect(replaceText(runs, 'ciao bello mondo')).toEqual([
      { text: 'ciao ' },
      { text: 'bello', bold: true },
      { text: ' mondo' },
    ])
    // Replacing the bold word keeps it bold.
    expect(replaceText(runs, 'ciao BRUTTO mondo')).toEqual([
      { text: 'ciao ' },
      { text: 'BRUTTO', bold: true },
      { text: ' mondo' },
    ])
    // Deleting it entirely.
    expect(replaceText(runs, 'ciao  mondo')).toEqual([{ text: 'ciao  mondo' }])
    // Inserting at the start takes the first character's style.
    expect(replaceText([{ text: 'x', color: 'red' }, { text: 'y' }], 'zxy')).toEqual([
      { text: 'zx', color: 'red' },
      { text: 'y' },
    ])
    expect(replaceText([], 'nuovo')).toEqual([{ text: 'nuovo' }])
  })

  it('word at the cursor', () => {
    expect(wordAt('ciao bel mondo', 6)).toEqual([5, 8])
    expect(wordAt('ciao bel mondo', 5)).toEqual([5, 8])
    expect(wordAt('ciao bel mondo', 8)).toEqual([5, 8])
    expect(wordAt('a  b', 2)).toEqual([2, 2])
  })

  it('pieces from the editable to runs: unknown styles inherit, trailing newline dropped', () => {
    const p = (text: string, style: Run | null, start = 0) => ({ node: null, start, text, style })
    expect(
      runsFromPieces([
        p('ab', { text: '', bold: true }),
        p('c', null),
        p('\n', null),
        p('de', {} as Run),
        p('\n', {} as Run),
      ]),
    ).toEqual([{ text: 'abc\n', bold: true }, { text: 'de' }])
    // Text typed before any styled span takes the next one's style.
    expect(runsFromPieces([p('x', null), p('y', { text: '', color: 'red' })])).toEqual([{ text: 'xy', color: 'red' }])
    expect(runsFromPieces([])).toEqual([])
  })

  it('old and hand-edited docs: no runs stays plain, bad runs are fixed, runs win over text', () => {
    const old: { text: string; runs?: Run[] } = { text: 'vecchio' }
    fixRuns(old)
    expect(old).toEqual({ text: 'vecchio' })
    const bad = { text: 'nope', runs: 'x' as unknown as Run[] }
    fixRuns(bad)
    expect(bad).toEqual({ text: 'nope' })
    const odd = {
      text: 'stale',
      runs: [{ text: 'a', bold: true }, { text: 'b', size: 'big' }, null] as unknown as Run[],
    }
    fixRuns(odd)
    expect(odd).toEqual({ text: 'ab', runs: [{ text: 'a', bold: true }, { text: 'b' }] })
    const plain = { text: 'x', runs: [{ text: 'x' }] }
    fixRuns(plain)
    expect(plain).toEqual({ text: 'x' })
  })

  it('JSON round trip keeps the runs', () => {
    const el: { text: string; runs?: Run[] } = { text: 'uno due' }
    setRuns(el, applyStyle(runsOf(el), 4, 7, { color: 'blue', underline: true, font: 'marker', size: 1.5 }))
    const back = JSON.parse(JSON.stringify(el)) as typeof el
    fixRuns(back)
    expect(back).toEqual(el)
    expect(back.runs).toEqual([
      { text: 'uno ' },
      { text: 'due', font: 'marker', color: 'blue', size: 1.5, underline: true },
    ])
  })

  it('maps a run to inline css', () => {
    expect(runCss({}, color, () => undefined)).toEqual({})
    expect(
      runCss({ font: 'marker', color: 'red', size: 1.5, bold: true, underline: true }, color, (k) =>
        k === 'marker' ? { fontFamily: "'Permanent Marker'" } : undefined,
      ),
    ).toEqual({
      fontFamily: "'Permanent Marker'",
      color: 'var(--c-red)',
      fontSize: '1.5em',
      fontWeight: '700',
      textDecorationLine: 'underline',
      textDecorationThickness: '0.07em',
      textUnderlineOffset: '0.14em',
    })
  })
})
