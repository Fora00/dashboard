// Learner state of the vocabulary in Dexie: reads via useLiveQuery, writes only through learningSync.ts
// (the same learningCards rows as the course flashcards, so the marks sync per user like every learningCards row).
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LearningCard } from '../../../lib/db'
import { setCardsKnown, setCardsLater } from '../../../lib/learningSync'
import { wordLangs } from './merge'
import { VOCAB_COURSE_ID, VOCAB_MODULE_ID, vocabItemId } from './progress'
import type { Lang, VocabWord } from './types'

/** All vocabulary marks, live; `undefined` while the first read is loading. */
export function useVocabCards(): LearningCard[] | undefined {
  return useLiveQuery(() => db.learningCards.where('courseId').equals(VOCAB_COURSE_ID).toArray(), [])
}

/** Marks one word known/unknown in each chosen language (one transaction). */
export async function setWordKnown(wordId: string, langs: readonly Lang[], known: boolean) {
  await setCardsKnown(
    VOCAB_COURSE_ID,
    VOCAB_MODULE_ID,
    langs.map((l) => vocabItemId(wordId, l)),
    known,
  )
}

/**
 * "Non ancora" on a word: back in Ripasso tomorrow in the languages still to learn (the ones already known keep
 * their schedule), or in all of them when it was known in every one (going through a finished deck again).
 */
export async function setWordLater(wordId: string, langs: readonly Lang[], known: ReadonlySet<string>, today: string) {
  const ids = langs.map((l) => vocabItemId(wordId, l))
  const toLearn = ids.filter((id) => !known.has(id))
  await setCardsLater(VOCAB_COURSE_ID, VOCAB_MODULE_ID, toLearn.length > 0 ? toLearn : ids, today)
}

/** Forgets the chosen languages of a theme's words (other languages and other themes keep their marks). */
export async function resetThemeLangs(words: readonly VocabWord[], known: ReadonlySet<string>, langs: readonly Lang[]) {
  const ids = words.flatMap((w) => wordLangs(w, langs).map((l) => vocabItemId(w.id, l))).filter((id) => known.has(id))
  await setCardsKnown(VOCAB_COURSE_ID, VOCAB_MODULE_ID, ids, false)
}
