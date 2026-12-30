import { describe, expect, it } from 'vitest'
import { EXERCISES, exerciseById } from './exercises'
import { adviceFor, ENGLISH, ITALIAN, sourcesOf } from './sources'

describe('sources', () => {
  it('belong to exercises that exist, with a label and an https link', () => {
    for (const [id, sources] of [...Object.entries(ITALIAN), ...Object.entries(ENGLISH)]) {
      expect(exerciseById(id), id).toBeDefined()
      expect(sources.length, id).toBeGreaterThan(0)
      for (const s of sources) {
        expect(s.label, id).toBeTruthy()
        expect(s.url, id).toMatch(/^https:\/\//)
      }
    }
  })
  it('every exercise has at least one', () => {
    expect(EXERCISES.filter((e) => sourcesOf(e.id).length === 0).map((e) => e.id)).toEqual([])
  })
  it('Italian ones come first, English ones are marked', () => {
    expect(
      Object.values(ITALIAN)
        .flat()
        .some((s) => s.english),
    ).toBe(false)
    expect(
      Object.values(ENGLISH)
        .flat()
        .every((s) => s.english),
    ).toBe(true)
    expect(sourcesOf('squat').map((s) => s.english === true)).toEqual([false, true, true])
  })
  it('an exercise without a source has an empty list', () => {
    expect(sourcesOf('nope')).toEqual([])
  })
})

describe('advice', () => {
  it('fits the kind of exercise', () => {
    const text = (id: string) => {
      const e = exerciseById(id)
      if (!e) throw new Error(id)
      return adviceFor(e)
        .map((a) => a.text)
        .join(' ')
    }
    expect(text('squat')).toContain('2 volte a settimana')
    expect(text('farfalla')).toContain('20-60 secondi')
    expect(text('farfalla')).not.toContain('2 volte a settimana')
    expect(text('curl-elastico')).toContain('tagli o crepe')
    expect(text('goblet-squat')).toContain('guida ACE')
    expect(text('hollow-body')).toContain('arrampica')
  })
})

describe('cautions', () => {
  it('every exercise fixed to a door says which way the door must open', () => {
    const door = EXERCISES.filter((e) => e.equipment === 'elastico' && e.steps.some((s) => s.includes('porta')))
    expect(door.length).toBeGreaterThan(5)
    for (const e of door.filter((d) => d.steps.some((s) => s.includes('nodo'))))
      expect(e.stop, e.id).toContain('si apre dall’altra parte')
  })
})
