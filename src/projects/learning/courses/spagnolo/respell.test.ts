import { expect, it } from 'vitest'
import { courseById } from '../index'
import { courseTexts } from '../respellText'
import { expected, pairs, problems } from './respell'

it.each([
  ['cuenta', 'kuenta'],
  ['guerra', 'gherra'],
  ['chaqueta', 'ciaketa'],
  ['rosa', 'rrosa'],
])('spells %s as %s by the legend', (word, pron) => {
  expect(expected(word)).toBe(pron)
})

it('spanish respellings follow the legend in every part of the course', () => {
  for (const [id, f] of courseTexts(courseById('spagnolo')!))
    for (const p of pairs(f)) expect.soft(problems(p), `${id}: ${p.word} [${p.pron}]`).toEqual([])
})
