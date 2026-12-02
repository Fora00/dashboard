// Every built-in user-visible string and aria label of <ListPage> and its
// parts, in one typed object. The defaults are English (what Todo, Book and
// Boardgame ideas, Links and Trips show); a project passes `labels` with the
// keys it wants to translate (Idee regalo passes a full Italian set).

export interface ListPageLabels {
  /** Submit button of the add form. */
  add: string
  /** aria-label of a row's delete button. */
  deleteItem: (text: string) => string
  /** Undo snackbar after deleting a row. */
  deleted: (text: string) => string
  /** Undo snackbar after "clear done": count and the config's [singular, plural] noun. */
  cleared: (count: number, one: string, many: string) => string
  clearDone: string
  markDone: (text: string) => string
  markNotDone: (text: string) => string
  titlePlaceholder: string
  titleAria: (text: string) => string
  notesPlaceholder: string
  notesAria: (text: string) => string
  /** Filter chip bar: reset button. */
  clearFilters: string
  noMatches: string
  clearFiltersButton: string
  /** aria-label of a flag toggle: `${flag label}: ${row}`. */
  flagToggle: (flagLabel: string, text: string) => string
  // Tags
  removeTag: (tag: string) => string
  addTagPlaceholder: string
  addTagAria: (text: string) => string
  tagsMax: (max: number) => string
  /** Rename-tag sheet (config `tags.manage`). */
  manageTags: string
  noTags: string
  tagUses: (count: number) => string
  renameTagAria: (tag: string) => string
  save: string
  mergeNote: (target: string) => string
  // People
  peopleFor: (text: string) => string
  addPerson: string
  newPersonAria: string
  newPersonPlaceholder: string
  duplicateName: string
  enterName: string
  cancel: string
  // Random pick
  pickOne: string
  again: string
  closePick: string
}

export const DEFAULT_LABELS: ListPageLabels = {
  add: 'Add',
  deleteItem: (text) => `Delete ${text}`,
  deleted: (text) => `Deleted "${text}" · Undo`,
  cleared: (count, one, many) => (count === 1 ? `Cleared 1 ${one} · Undo` : `Cleared ${count} ${many} · Undo`),
  clearDone: 'Clear done',
  markDone: (text) => `Mark ${text} as done`,
  markNotDone: (text) => `Mark ${text} as not done`,
  titlePlaceholder: 'Title',
  titleAria: (text) => `Title of ${text}`,
  notesPlaceholder: 'Notes…',
  notesAria: (text) => `Notes for ${text}`,
  clearFilters: '✕ Clear',
  noMatches: 'Nothing matches these filters',
  clearFiltersButton: '✕ Clear filters',
  flagToggle: (flagLabel, text) => `${flagLabel}: ${text}`,
  removeTag: (tag) => `Remove tag ${tag}`,
  addTagPlaceholder: 'Add tag…',
  addTagAria: (text) => `Add a tag to ${text}`,
  tagsMax: (max) => `${max} tags max`,
  manageTags: 'Manage tags',
  noTags: 'No tags yet.',
  tagUses: (count) => (count === 1 ? '1 item' : `${count} items`),
  renameTagAria: (tag) => `New name for ${tag}`,
  save: 'Save',
  mergeNote: (target) => `“${target}” already exists: will merge`,
  peopleFor: (text) => `People for ${text}`,
  addPerson: '+ Person',
  newPersonAria: "New person's name",
  newPersonPlaceholder: 'Name…',
  duplicateName: 'That name already exists',
  enterName: 'Enter a name',
  cancel: 'Cancel',
  pickOne: 'Pick one',
  again: 'Again',
  closePick: 'Close the pick',
}

/** The defaults with a project's overrides on top. */
export function resolveLabels(overrides?: Partial<ListPageLabels>): ListPageLabels {
  return overrides ? { ...DEFAULT_LABELS, ...overrides } : DEFAULT_LABELS
}
