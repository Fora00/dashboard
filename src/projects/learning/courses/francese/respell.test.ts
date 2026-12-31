import { expect, it } from 'vitest'
import { courseById } from '../index'
import { courseTexts } from '../respellText'
import { looksLikePron, problems } from './respell'

// The course is written in several parts (A, B, C): the rules of ./respell.ts keep them uniform.

const texts = courseTexts(courseById('francese')!)

/** Distractor options / quoted wrong forms that deliberately show a wrong respelling. */
const WRONG_ON_PURPOSE = /a-vant-KE|a-van-KUE|a-vã-KI|tabele|bong|trua-ZÃN/

it('french respellings follow the legend in every part of the course', () => {
  for (const [id, f] of texts)
    for (const m of f.matchAll(/\[([^\][]{2,120})\]/g)) {
      const pron = m[1]!.trim()
      if (looksLikePron(pron) && !WRONG_ON_PURPOSE.test(pron))
        expect.soft(problems(pron), `${id}: [${pron}]`).toEqual([])
    }
})

it('never writes a capital Ë, even outside a respelling (the weak e never carries the stress)', () => {
  for (const [id, f] of texts) expect.soft(f.includes('Ë'), `${id}: ${f.slice(0, 80)}`).toBe(false)
})

it("writes j'ai as [zhé] (closed), never [zhè]", () => {
  for (const [id, f] of texts)
    expect.soft(/j'ai\s*\[\s*zhè[\s\]-]/i.test(f.replace(/<[^>]+>/g, ' ')), `${id}: j'ai [zhè`).toBe(false)
})
