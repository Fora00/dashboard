import { db, type ClimbWish } from '../../lib/db'
import {
  addClimbWish,
  addClimbWishTag,
  clearClosedClimbWishes,
  deleteClimbWish,
  MAX_NOTES_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MAX_TEXT_LENGTH,
  normalizeTag,
  removeClimbWishTag,
  restoreClimbWish,
  sync,
  toggleClosed,
  updateClimbWishNotes,
  updateClimbWishText,
} from '../../lib/climbWishlistSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'
import type { ListPageLabels } from '../../components/ListPage/listPageLabels'

// Vie da fare: a ListPage config, nothing else. Per route or boulder: notes,
// tags (place, crag or gym; the grade is a tag too, e.g. "6b", so the filter
// chips combine place and grade) and "Chiusa" (done: sections "Da fare" /
// "Chiuse"). Owner-only sync (climbWishlistSync.ts).

const labels: ListPageLabels = {
  add: 'Aggiungi',
  deleteItem: (text) => `Elimina ${text}`,
  deleted: (text) => `Eliminato "${text}" · Annulla`,
  cleared: (count, one, many) =>
    count === 1 ? `Eliminato 1 ${one} · Annulla` : `Eliminati ${count} ${many} · Annulla`,
  clearDone: 'Svuota chiuse',
  markDone: (text) => `Segna ${text} come chiusa`,
  markNotDone: (text) => `Segna ${text} come non chiusa`,
  titlePlaceholder: 'Titolo',
  titleAria: (text) => `Titolo di ${text}`,
  notesPlaceholder: 'Note…',
  notesAria: (text) => `Note per ${text}`,
  clearFilters: '✕ Azzera',
  noMatches: 'Nessuna via con questi filtri',
  clearFiltersButton: '✕ Azzera i filtri',
  flagToggle: (flagLabel, text) => `${flagLabel}: ${text}`,
  removeTag: (tag) => `Rimuovi il tag ${tag}`,
  addTagPlaceholder: 'Aggiungi tag…',
  addTagAria: (text) => `Aggiungi un tag a ${text}`,
  tagsMax: (max) => `Al massimo ${max} tag`,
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
  manageTags: 'Gestisci i tag',
  noTags: 'Ancora nessun tag.',
  tagUses: (count) => (count === 1 ? '1 voce' : `${count} voci`),
  renameTagAria: (tag) => `Nuovo nome per ${tag}`,
  save: 'Salva',
  mergeNote: (target) => `“${target}” esiste già: verranno uniti`,
}

const config: ListPageConfig<ClimbWish> = {
  labels,
  emoji: '🎯',
  title: 'Vie da fare',
  subtitle: 'Vie e blocchi che vuoi provare, per posto e grado. Solo tue: funziona offline.',
  addPlaceholder: 'Aggiungi una via o un blocco…',
  empty: {
    emoji: '🎯',
    title: 'Nessuna via in lista',
    hint: 'Le vie che aggiungi funzionano offline e si sincronizzano solo tra i tuoi dispositivi.',
  },
  query: () => db.climbWishlist.orderBy('createdAt').reverse().toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addClimbWish,
  remove: deleteClimbWish,
  sync,
  table: 'climb_wishlist',
  restore: restoreClimbWish,
  done: {
    isDone: (w) => w.closed,
    toggle: toggleClosed,
    clear: clearClosedClimbWishes,
    clearNoun: ['via chiusa', 'vie chiuse'],
    openTitle: 'Da fare',
    doneTitle: 'Chiuse',
  },
  notes: { get: (w) => w.notes, update: updateClimbWishNotes, maxLength: MAX_NOTES_LENGTH },
  updateText: updateClimbWishText,
  tags: {
    get: (w) => w.tags ?? [],
    add: addClimbWishTag,
    remove: removeClimbWishTag,
    normalize: normalizeTag,
    max: MAX_TAGS,
    maxLength: MAX_TAG_LENGTH,
    manage: true,
  },
}

export function ClimbWishlist() {
  return <ListPage config={config} />
}
