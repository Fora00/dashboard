import { describe, expect, it } from 'vitest'
import {
  openYesterday,
  focusStreaks,
  freeLateSlots,
  freeUrgentSlots,
  isLateSlot,
  isUrgentSlot,
  parseFocusLines,
  splitLate,
  splitUrgent,
} from './model'

describe('parseFocusLines', () => {
  it('one title per non-empty line; bullets, numbering, checkboxes and the target tag are stripped', () => {
    const text = '🎯 Esempio A\r\n- Esempio B\n\n  • Esempio C  \n1) Esempio D\n[ ] Esempio E\n   \n'
    expect(parseFocusLines(text)).toEqual(['Esempio A', 'Esempio B', 'Esempio C', 'Esempio D', 'Esempio E'])
  })
})

describe('urgent and late lines', () => {
  it('urgent uses slots 3-8, late 9-14, both separate from the 3-line focus', () => {
    expect(freeUrgentSlots([3, 5])).toEqual([4, 6, 7, 8])
    expect([2, 3, 9].map(isUrgentSlot)).toEqual([false, true, false])
    expect([8, 9].map(isLateSlot)).toEqual([false, true])
    expect(freeLateSlots([9, 11])).toEqual([10, 12, 13, 14])
  })
  it('reads the "!" and "~" marks', () => {
    expect(splitUrgent('! Visita casa')).toEqual({ urgent: true, title: 'Visita casa' })
    expect(splitUrgent('Scrivania')).toEqual({ urgent: false, title: 'Scrivania' })
    expect(splitLate('~ Scrivania')).toEqual({ late: true, title: 'Scrivania' })
  })
})

describe('focusStreaks', () => {
  const row = (day: string, title: string) => ({ day, title })

  it('counts consecutive days ending on the given day; a gap resets the streak', () => {
    const rows = [
      row('2026-10-26', 'Esempio A'),
      row('2026-12-07', 'Esempio A'),
      row('2026-12-12', 'Esempio A'),
      row('2026-12-13', 'Esempio A'),
      row('2026-12-10', 'Esempio B'),
      row('2026-12-11', 'Esempio B'),
      row('2026-12-12', 'Esempio B'),
      row('2026-12-13', 'Esempio B'),
      row('2026-12-13', 'Esempio C'),
    ]
    const s = focusStreaks(rows, '2026-12-13')
    expect(s.get('Esempio A')).toBe(2)
    expect(s.get('Esempio B')).toBe(4)
    expect(s.get('Esempio C')).toBe(1)
  })

  it('matches titles exactly, ignores later days, counts duplicates once, leaves out titles not on the day', () => {
    const rows = [
      row('2026-12-12', 'esempio a'),
      row('2026-12-12', 'Esempio A'),
      row('2026-12-12', 'Esempio A'),
      row('2026-12-13', 'Esempio A'),
      row('2026-12-14', 'Esempio A'),
    ]
    const s = focusStreaks(rows, '2026-12-13')
    expect(s.get('Esempio A')).toBe(2)
    expect(s.has('esempio a')).toBe(false)
  })
})

describe('openYesterday', () => {
  const row = (slot: number, title: string, more: object = {}) => ({ slot, title, done: false, ...more })

  it('keeps only open focus lines that are not on today again, by slot', () => {
    const yesterday = [row(2, 'Third'), row(0, 'First'), row(1, 'Again'), row(3, 'Urgent'), row(9, 'Late')]
    expect(openYesterday(yesterday, [{ title: ' again ' }]).map((r) => r.title)).toEqual(['First', 'Third'])
  })

  it('is empty when every line was ticked or cancelled', () => {
    expect(openYesterday([row(0, 'A', { done: true }), row(1, 'B', { cancelled: true })], [])).toEqual([])
  })
})
