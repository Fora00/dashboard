// What every language's respelling check starts from: the texts of a course and its `word [pron]` pairs. The rules of a
// language are written once, in its respell.ts, and run on both the course (respell.test.ts) and the words of the
// Vocabolario (vocab.test.ts). Test support: no page imports these files.
import type { Course } from '../engine/types'

export interface Pair {
  word: string
  pron: string
}

/** Every text of the course where a respelling may be, with its module id. */
export const courseTexts = (c: Course): (readonly [string, string])[] =>
  c.modules.flatMap((m) =>
    [
      m.lesson,
      ...m.cards.flatMap((x) => [x.front, x.back]),
      ...m.practice.flatMap((x) => [x.question, x.answer]),
      ...m.quiz.flatMap((x) => [x.q, x.explanation, ...x.options]),
    ].map((f) => [m.id, f] as const),
  )

/** The text without its tags and entities. */
export const plainText = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ')

/**
 * Pair finder for a language in its own script: `words [pron]`, as many words as the respelling has, all with a
 * letter of the script. `letters`: what a respelling may contain, as a character class body.
 */
export function pairFinder(letters: string, script: RegExp): (html: string) => Pair[] {
  const re = new RegExp(`([^\\s[\\]]+(?:\\s+[^\\s[\\]]+){0,9})\\s*\\[([${letters}.,!?;: -]{2,120})\\]`, 'g')
  return (html) => {
    const out: Pair[] = []
    for (const m of plainText(html).matchAll(re)) {
      const pron = m[2]!
        .replace(/[.,!?;:]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
      const n = pron.split(/\s+/).length
      const words = m[1]!
        .split(/\s+/)
        .slice(-n)
        .map((x) => x.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, ''))
      if (words.length !== n || words.some((x) => !script.test(x))) continue
      out.push({ word: words.join(' '), pron })
    }
    return out
  }
}

/** The names of the rules that fail: `broken({ rule: ok })`. */
export const broken = (rules: Record<string, boolean>): string[] =>
  Object.keys(rules).filter((name) => rules[name] === false)
