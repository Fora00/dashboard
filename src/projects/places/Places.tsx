import { db, type Place } from '../../lib/db'
import {
  addPlace,
  addPlaceTag,
  clearVisitedPlaces,
  deletePlace,
  MAX_NOTES_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  MAX_TEXT_LENGTH,
  normalizeTag,
  removePlaceTag,
  restorePlace,
  sync,
  toggleVisited,
  updatePlaceNotes,
  updatePlaceText,
} from '../../lib/placesSync'
import { ListPage, type ListPageConfig } from '../../components/ListPage/ListPage'
import type { ListPageLabels } from '../../components/ListPage/listPageLabels'

// Posti da provare: a ListPage config, nothing else. Per place: notes
// (address, link, why), tags (the kind: ristorante, gita, bar...), "Visitato"
// (done: sections "Da provare" / "Visitati") and "Scegli tu" for the evening.
// Shareable with a partner through project_members (placesSync.ts).

const labels: ListPageLabels = {
  add: 'Aggiungi',
  deleteItem: (text) => `Elimina ${text}`,
  deleted: (text) => `Eliminato "${text}" · Annulla`,
  cleared: (count, one, many) =>
    count === 1 ? `Eliminato 1 ${one} · Annulla` : `Eliminati ${count} ${many} · Annulla`,
  clearDone: 'Svuota visitati',
  markDone: (text) => `Segna ${text} come visitato`,
  markNotDone: (text) => `Segna ${text} come non visitato`,
  titlePlaceholder: 'Titolo',
  titleAria: (text) => `Titolo di ${text}`,
  notesPlaceholder: 'Note…',
  notesAria: (text) => `Note per ${text}`,
  clearFilters: '✕ Azzera',
  noMatches: 'Nessun posto con questi filtri',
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

const config: ListPageConfig<Place> = {
  labels,
  emoji: '🗺️',
  title: 'Posti da provare',
  subtitle: 'Ristoranti, gite e posti da provare. Funziona offline e si sincronizza quando accedi.',
  addPlaceholder: 'Aggiungi un posto da provare…',
  empty: {
    emoji: '🗺️',
    title: 'Nessun posto da provare',
    hint: 'I posti che aggiungi restano su questo dispositivo e funzionano offline.',
  },
  query: () => db.places.orderBy('createdAt').reverse().toArray(),
  maxTextLength: MAX_TEXT_LENGTH,
  add: addPlace,
  remove: deletePlace,
  sync,
  table: 'places',
  restore: restorePlace,
  done: {
    isDone: (p) => p.visited,
    toggle: toggleVisited,
    clear: clearVisitedPlaces,
    clearNoun: ['posto visitato', 'posti visitati'],
    openTitle: 'Da provare',
    doneTitle: 'Visitati',
  },
  notes: { get: (p) => p.notes, update: updatePlaceNotes, maxLength: MAX_NOTES_LENGTH },
  updateText: updatePlaceText,
  tags: {
    get: (p) => p.tags ?? [],
    add: addPlaceTag,
    remove: removePlaceTag,
    normalize: normalizeTag,
    max: MAX_TAGS,
    maxLength: MAX_TAG_LENGTH,
    manage: true,
  },
  randomPick: { label: 'Scegli tu' },
}

export function Places() {
  return <ListPage config={config} />
}
