import { describe, expect, it } from 'vitest'
import { courseById } from '../index'
import {
  arSkeleton,
  arVowelCount,
  capsIndex,
  expectedStress,
  pairs,
  pronSyllables,
  skeleton,
  stressable,
  unvocalized,
  weight,
} from './respell'

const c = courseById('arabo')!
const fields = c.modules.flatMap((m) =>
  [
    m.lesson,
    ...m.cards.flatMap((x) => [x.front, x.back]),
    ...m.practice.flatMap((x) => [x.question, x.answer]),
    ...m.quiz.flatMap((x) => [x.q, x.explanation, ...x.options]),
  ].map((f) => [m.id, f] as const),
)

// Unvocalized fragments the lessons show on purpose (the bare article).
const BARE_OK = new Set(['ال'])

describe('arabo respelling is mechanically consistent', () => {
  it('folds and weighs as designed', () => {
    expect(arSkeleton('الشَّمْس')).toBe(skeleton('ash-SHAMS'))
    expect(arSkeleton('الْقَمَر')).toBe(skeleton('al-QA-mar'))
    expect(arSkeleton('سَيَّارَة')).toBe(skeleton('say-YAA-ra'))
    expect(arSkeleton('شُكْرًا')).toBe(skeleton('SHUK-ran'))
    expect(arVowelCount('السَّلَامُ')).toBe(4)
    expect([weight('ki'), weight('TAAB'), weight('lay'), weight('SHAMS'), weight('lam')]).toEqual([1, 3, 2, 3, 2])
    expect(expectedStress(['mad', 'ra', 'sa'])).toBe(0)
    expect(expectedStress(['SHUK', 'ran'])).toBe(0)
    expect(expectedStress(['ki', 'TAAB'])).toBe(1)
    expect(expectedStress(['mu', 'dar', 'ris'])).toBe(1)
    expect(pronSyllables('as-sa-LAA-mu')).toBe(4)
  })
  it('every Arabic word of the course carries harakat', () => {
    for (const [id, f] of fields) expect.soft(unvocalized(f, BARE_OK), id).toEqual([])
  })
  it('syllables, stress and consonants of the respelling match the Arabic', () => {
    let n = 0
    for (const [id, f] of fields)
      for (const p of pairs(f)) {
        const ws = p.word.split(/\s+/)
        const ps = p.pron.split(/\s+/)
        ws.forEach((w, i) => {
          const pr = ps[i]!
          if (arVowelCount(w) === 0 && !/[aiu]/i.test(pr)) return // a bare letter and its sound: ح [ḥ]
          const tag = `${id}: ${w} [${pr}]`
          n++
          expect.soft(pronSyllables(pr), `${tag} syllables`).toBe(arVowelCount(w))
          expect.soft(skeleton(pr), `${tag} consonants`).toBe(arSkeleton(w))
          const syls = stressable(w, pr)
          if (syls.length >= 2) {
            expect.soft(capsIndex(syls), `${tag} stress`).toBe(expectedStress(syls))
            expect
              .soft(syls.filter((s) => /[A-ZṢḌṬẒḤ]/.test(s) && s === s.toUpperCase()).length, `${tag} one CAPS`)
              .toBe(1)
          } else if (syls.length === 1 && pr.includes('-'))
            expect.soft(capsIndex(syls), `${tag} stressed after the article`).toBe(0)
        })
      }
    expect(n).toBeGreaterThan(50)
  })
})
