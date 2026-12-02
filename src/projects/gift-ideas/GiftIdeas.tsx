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
import type { ListPageLabels } from '../../components/ListPage/listPageLabels'
import { GiftPeopleSheet } from './GiftPeopleSheet'

// Idee regalo: a ListPage config, nothing else. Per idea: who it is for
// (people), the occasion (tags: an idea can suit more than one occasion, and
// the tag editor + filter chips come with it), "Comprato" (the flag) and
// "Regalato" (done). Owner-only sync (giftIdeasSync.ts).

const labels: ListPageLabels = {
  add: 'Aggiungi',
  deleteItem: (text) => `Elimina ${text}`,
  deleted: (text) => `Eliminato "${text}" · Annulla`,
  cleared: (count, one, many) =>
    count === 1 ? `Eliminato 1 ${one} · Annulla` : `Eliminati ${count} ${many} · Annulla`,
  clearDone: 'Svuota regalati',
  markDone: (text) => `Segna ${text} come regalato`,
  markNotDone: (text) => `Segna ${text} come non regalato`,
  titlePlaceholder: 'Titolo',
  titleAria: (text) => `Titolo di ${text}`,
  notesPlaceholder: 'Note…',
  notesAria: (text) => `Note per ${text}`,
  clearFilters: '✕ Azzera',
  noMatches: 'Nessuna idea con questi filtri',
  clearFiltersButton: '✕ Azzera i filtri',
  flagToggle: (flagLabel, text) => `${flagLabel}: ${text}`,
  removeTag: (tag) => `Rimuovi l’occasione ${tag}`,
  addTagPlaceholder: 'Aggiungi occasione…',
  addTagAria: (text) => `Aggiungi un’occasione a ${text}`,
  tagsMax: (max) => `Al massimo ${max} occasioni`,
  peopleFor: (text) => `Persone per ${text}`,
  addPerson: '+ Persona',
  newPersonAria: 'Nome della nuova persona',
  newPersonPlaceholder: 'Nome…',
  duplicateName: 'Esiste già una persona con questo nome',
  enterName: 'Scrivi un nome',
  cancel: 'Annulla',
  pickOne: 'Sceglimene una',
  again: 'Un’altra',
  closePick: 'Chiudi la scelta',
  manageTags: 'Gestisci le occasioni',
  noTags: 'Ancora nessun tag.',
  tagUses: (count) => (count === 1 ? '1 voce' : `${count} voci`),
  renameTagAria: (tag) => `Nuovo nome per ${tag}`,
  save: 'Salva',
  mergeNote: (target) => `“${target}” esiste già: verranno uniti`,
}

const config: ListPageConfig<GiftIdea> = {
  labels,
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
    manager: { label: 'Persone', render: (ctx) => <GiftPeopleSheet {...ctx} /> },
  },
  tags: {
    get: (i) => i.occasions ?? [],
    add: addOccasion,
    remove: removeOccasion,
    normalize: normalizeOccasion,
    max: MAX_OCCASIONS,
    maxLength: MAX_OCCASION_LENGTH,
    manage: true,
  },
}

export function GiftIdeas() {
  return <ListPage config={config} />
}
