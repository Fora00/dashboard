import { describe, expect, it } from 'vitest'
import type { CourseModule } from '../engine/types'
import { encodeSelected, pickedShown } from '../engine/quizAnswer'
import { q, shuffleQuiz } from './kit'

describe('q(): seeded option shuffle', () => {
  const opts = ['giusta', 'sbagliata 1', 'sbagliata 2', 'sbagliata 3']

  it('is deterministic: same id and text give the same order (stored answers keep their meaning)', () => {
    expect(q('a', 'Domanda?', opts, 0, 'x')).toEqual(q('a', 'Domanda?', opts, 0, 'x'))
  })

  it('remaps the answer to the slot where the right option landed, keeping every option', () => {
    for (let i = 0; i < 40; i++) {
      const x = q(`id${i}`, `Domanda ${i}?`, opts, 0, 'x')
      expect(x.options[x.answer]).toBe('giusta')
      expect([...x.options].sort()).toEqual([...opts].sort())
    }
  })
})

describe('shuffleQuiz(): modules written as plain objects', () => {
  const plain = { id: 'q1', q: 'Quale?', options: ['uno', 'due', 'tre', 'quattro'], answer: 1, explanation: '' }
  const shuffle = (x: CourseModule['quiz'][number]) => shuffleQuiz({ quiz: [x] } as CourseModule).quiz[0]!

  it('an answer saved while the options were in author order still points at the same option', () => {
    for (let i = 0; i < 40; i++) {
      const before = { ...plain, id: `q${i}`, optionFigs: ['f-uno', 'f-due', 'f-tre', 'f-quattro'] }
      const after = shuffle(before)
      expect(after.options[after.answer]).toBe('due')
      expect(after.optionFigs).toEqual(after.options.map((o) => `f-${o}`))
      before.options.forEach((option, shown) => {
        const row = { selected: encodeSelected(before, shown), correct: shown === before.answer ? 1 : 0 } as const
        expect(after.options[pickedShown(after, row)!]).toBe(option)
      })
    }
  })

  it.each([[['A', 'B', 'C']], [['Scatola 1', 'Scatola 2', 'Scatola 3']]])(
    '%j name figures: they stay in order',
    (options) => {
      expect(shuffle({ ...plain, options })).toMatchObject({ options, answer: 1 })
    },
  )
})
