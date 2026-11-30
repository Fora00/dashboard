import { db, type GiftIdea } from '../../lib/db'
import {
  addGiftIdea,
  addGiftPerson,
  addOccasion,
  deleteGiftIdea,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_OCCASION_LENGTH,
  MAX_OCCASIONS,
  MAX_PEOPLE_PER_IDEA,
  MAX_TEXT_LENGTH,
  normalizeOccasion,
  removeOccasion,
  restoreGiftIdea,
  setGiftPeople,
  sync,
  toggleBought,
  toggleGiven,
  updateGiftNotes,
  updateGiftText,
} from '../../lib/giftIdeasSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'

// Idee regalo: a ListPage config, nothing else. Per idea: who it is for
// (people), the occasion (tags: an idea can suit more than one occasion, and
// the tag editor + filter chips come with it), "Comprato" (the flag) and
// "Regalato" (done). Owner-only sync (giftIdeasSync.ts).

const config: ListPageConfig<GiftIdea> = {
  emoji: '🎁',
  title: 'Idee regalo',
  subtitle: 'Le idee regalo di tutto l’anno, per persona e occasione. Solo tue: mai condivise.',
  addPlaceholder: 'Aggiungi un’idea regalo…',
  empty: {
    emoji: '🎁',
    title: 'Nessuna idea regalo',
    hint: 'Segnale appena ti vengono in mente: funzionano offline e si sincronizzano solo tra i tuoi dispositivi.',
  },
  query: () => db.giftIdeas.orderBy('createdAt').reverse().toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addGiftIdea,
  remove: deleteGiftIdea,
  sync,
  table: 'gift_ideas',
  restore: restoreGiftIdea,
  done: {
    isDone: (i) => i.given,
    toggle: toggleGiven,
    openTitle: 'Da regalare',
    doneTitle: 'Regalati',
  },
  flag: { label: 'Comprato', emoji: '🛍️', offLabel: 'Da comprare', get: (i) => i.bought, toggle: toggleBought },
  notes: { get: (i) => i.notes, update: updateGiftNotes, maxLength: MAX_NOTES_LENGTH },
  updateText: updateGiftText,
  people: {
    query: async () => (await db.giftPeople.toArray()).sort((a, b) => a.name.localeCompare(b.name, 'it')),
    get: (i) => i.personIds ?? [],
    set: setGiftPeople,
    add: addGiftPerson,
    max: MAX_PEOPLE_PER_IDEA,
    maxNameLength: MAX_NAME_LENGTH,
  },
  tags: {
    get: (i) => i.occasions ?? [],
    add: addOccasion,
    remove: removeOccasion,
    normalize: normalizeOccasion,
    max: MAX_OCCASIONS,
    maxLength: MAX_OCCASION_LENGTH,
  },
}

export function GiftIdeas() {
  return <ListPage config={config} />
}
