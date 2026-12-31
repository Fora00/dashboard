import { expect, it } from 'vitest'
import { courseById } from '../index'
import { courseTexts } from '../respellText'
import { looksLikePron, pairProblems, pairs, problems } from './respell'

// The course is written in several halves (A, B1...): the rules of ./respell.ts keep them uniform.

const texts = courseTexts(courseById('tedesco')!)

/** Distractor options that deliberately show a wrong respelling. */
const WRONG_ON_PURPOSE = /MIT-te|HAT-te|RIK-te-te|MI-tte|TO:CH-ter|TÖ:K-ter|KOM-pu-ter/
/** The word before the bracket is not the one transcribed, or its long open e is not spelled with ä. */
const NOT_ALIGNED = /lunga \[|würde|zwölf|fer-SHPÈ:-tung \(/

it('german respellings follow the legend in both halves of the course', () => {
  for (const [id, f] of texts)
    for (const m of f.matchAll(/\[([^\][]{2,120})\]/g)) {
      const pron = m[1]!.trim()
      if (looksLikePron(pron) && !WRONG_ON_PURPOSE.test(pron))
        expect.soft(problems(pron), `${id}: [${pron}]`).toEqual([])
    }
})

it('german respellings match the word they stand for (ng, ä)', () => {
  for (const [id, f] of texts)
    for (const p of pairs(f)) {
      const shown = `${p.word} [${p.pron}]`
      if (!WRONG_ON_PURPOSE.test(p.pron) && !NOT_ALIGNED.test(shown))
        expect.soft(pairProblems(p), `${id}: ${shown}`).toEqual([])
    }
})
