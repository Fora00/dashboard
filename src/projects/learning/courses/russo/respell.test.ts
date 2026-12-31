import { expect, it } from 'vitest'
import { courseById } from '../index'
import { courseTexts } from '../respellText'
import {
  badMarks,
  cyrSkeleton,
  cyrStressIndex,
  pairs,
  pronSyllables,
  skeleton,
  stressIndex,
  wordProblems,
} from './respell'

const texts = courseTexts(courseById('russo')!)

it('folds the skeletons as designed', () => {
  expect(cyrSkeleton('хлеб')).toBe(skeleton('HLIEP'))
  expect(cyrSkeleton('мышь')).toBe(skeleton('MYSH'))
  expect(cyrStressIndex('молоко\u0301')).toBe(2)
  expect(stressIndex('ma-la-KO')).toBe(2)
  expect(pronSyllables('ZDRA-stvui-tie')).toBe(3)
})

it('every Cyrillic word of the course carries its stress mark, one-syllable words none', () => {
  for (const [id, f] of texts) expect.soft(badMarks(f), id).toEqual([])
})

it('russian respellings follow the legend in the whole course', () => {
  for (const [id, f] of texts)
    for (const p of pairs(f)) {
      const prons = p.pron.split(/\s+/)
      p.word.split(/\s+/).forEach((w, i) => {
        expect.soft(wordProblems(w, prons[i]!), `${id}: ${w} [${prons[i]}]`).toEqual([])
      })
    }
})
