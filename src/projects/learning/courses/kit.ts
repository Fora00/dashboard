import { fnv1a } from '../../../lib/hash'
import type { CourseModule, Flashcard, PracticeItem, QuizQuestion } from '../engine/types'

// Compact builders shared by every course. Lesson text is light HTML
// (see ../html.ts allowlist). Code goes in <pre><code>; write < > & as entities.
// Quiz options are permuted with a PRNG seeded by the question text, so the
// correct answer is not always in the same slot (or the longest) and the order
// is stable across builds. Rewording a question reshuffles it, so stored answers
// keep the AUTHOR-order index (see ../engine/quizAnswer.ts), never the shown one:
// reword freely, but never reorder, insert or remove options of a live question.
function seeded(text: string): () => number {
  let a = fnv1a(text)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** The question with its options in the seeded order (figures of the options included); once shuffled, unchanged. */
function shuffled(x: QuizQuestion): QuizQuestion {
  if (x.order) return x
  const rand = seeded(x.id + '|' + x.q)
  const order = x.options.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  return {
    ...x,
    options: order.map((i) => x.options[i]!),
    ...(x.optionFigs ? { optionFigs: order.map((i) => x.optionFigs![i]!) } : {}),
    answer: order.indexOf(x.answer),
    order,
  }
}

export const q = (id: string, text: string, options: string[], answer: number, explanation: string): QuizQuestion =>
  shuffled({ id, q: text, options, answer, explanation })

/** "A", "B", "Scatola 2": names of things in a figure, looked for in their own order. */
const isLabel = (option: string) => /^(\p{L}+ )?(\p{Lu}|\d)$/u.test(option)

/** For modules written as plain objects (not with `q()`): their quiz options in the seeded order, labels excepted. */
export const shuffleQuiz = (m: CourseModule): CourseModule => ({
  ...m,
  quiz: m.quiz.map((x) => (x.options.every(isLabel) ? x : shuffled(x))),
})

export const card = (id: string, front: string, back: string): Flashcard => ({ id, front, back })
export const prac = (id: string, question: string, answer: string): PracticeItem => ({ id, question, answer })

export function mod(
  id: string,
  title: string,
  subtitle: string,
  group: string,
  lesson: string,
  quiz: QuizQuestion[],
  cards: Flashcard[],
  practice: PracticeItem[],
  notes?: string[],
  notesTip?: string,
): CourseModule {
  return {
    id,
    title,
    subtitle,
    group,
    ...(notes?.length ? { notes } : {}),
    ...(notesTip ? { notesTip } : {}),
    lesson,
    quiz,
    cards,
    practice,
  }
}
