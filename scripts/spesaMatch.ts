// Pure part of `npm run sync:spesa` (scripts/pantry-spesa.ts): compares the
// Cucina pantry with the Things shopping project and says what to do on each
// side. No state is kept: what happened last is read from the two dates (the
// item's stateAt, the to-do's creation and closing). It acts only on equal
// names; anything less certain is asked or left alone. Tested in spesaMatch.test.ts.
import { normalize } from '../src/lib/fuzzy.ts'
import { cleanTitle } from './syncThings.ts'
import type { TodosFile } from './todosFile.ts'

export interface PantryRow {
  id: string
  name: string
  status: 'ok' | 'low' | 'out'
  expires: string | null
  /** Epoch ms of the last write of any kind. */
  updatedAt: number
  /** Epoch ms of the last change of `status`: a new expiry does not move it. */
  stateAt: number
}

export interface SpesaTodo {
  id: string
  name: string
  /** 'dropped' = cancelled or deleted: not wanted. */
  state: 'open' | 'bought' | 'dropped'
  /** Made by this sync (its note carries MARKER). */
  ours: boolean
  /** Scheduled for a later day: a purchase already planned. */
  planned: boolean
  /** Epoch ms. */
  createdAt: number
  /** Epoch ms, null while open. */
  closedAt: number | null
}

/** The note of the to-dos this sync creates: how it knows them again. */
export const MARKER = 'Dalla Dispensa'

/** The shopping project's to-dos, `today` as YYYY-MM-DD. Throws when the project is not open any more. */
export function spesaTodos(d: TodosFile, project: string, today: string): SpesaTodo[] {
  if (!d.lists.some((l) => l.id === project && l.kind === 'project' && l.state === 'open'))
    throw new Error('Il progetto Spesa non è più aperto in Things.')
  return d.todos
    .filter((t) => t.list === project)
    .map((t) => ({
      id: t.id,
      name: t.title,
      state: t.state === 'open' ? 'open' : t.state === 'done' ? 'bought' : 'dropped',
      ours: t.notes.includes(MARKER),
      planned: t.planned !== null && t.planned > today,
      createdAt: Date.parse(t.created),
      closedAt: t.closed ? Date.parse(t.closed) : null,
    }))
}

export type SpesaAction =
  /** Bought in Things: the item is there again. */
  | { kind: 'restock'; item: PantryRow; todo: SpesaTodo }
  /** Running out or finished, not on the list yet. */
  | { kind: 'add'; item: PantryRow }
  /** There again in the pantry ("Preso"): close the to-do this sync made. */
  | { kind: 'complete'; item: PantryRow; todo: SpesaTodo }
  /** The two disagree, or the names are only similar: the owner decides. */
  | { kind: 'ask'; item: PantryRow; todo: SpesaTodo }

/** Lowercase, no accents or emoji prefix, no "(6)" part. */
export function itemKey(name: string): string {
  return normalize(cleanTitle(name))
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Every word of the item is in the to-do's name ("Tonno o sgombro in scatola" covers "sgombro"). */
function covers(todo: SpesaTodo, item: PantryRow): boolean {
  const words = new Set(itemKey(todo.name).split(' '))
  return itemKey(item.name)
    .split(' ')
    .every((w) => words.has(w))
}

/** How a thing is packed says nothing about what it is. */
const PACK = / in (scatola|barattolo|vasetto|vetro|bottiglia|lattina|busta)$/

/** One of the things the to-do lists IS the item: "Tonno o sgombro in scatola" names "sgombro",
 *  "Pane grattugiato" does not name "pane". */
function names(todo: SpesaTodo, item: PantryRow): boolean {
  const key = itemKey(item.name)
  return [todo.name, ...cleanTitle(todo.name).split(/[,/+]|\s(?:e|ed|o|oppure)\s/i)]
    .map(itemKey)
    .some((part) => part === key || part.replace(PACK, '') === key)
}

export function planSpesa(items: readonly PantryRow[], todos: readonly SpesaTodo[]): SpesaAction[] {
  const plan: SpesaAction[] = []
  for (const item of items) {
    const key = itemKey(item.name)
    if (!key) continue
    const near = todos.filter((t) => covers(t, item))
    const same = near.filter((t) => itemKey(t.name) === key)
    const open = same.filter((t) => t.state === 'open')

    if (item.status === 'ok') {
      for (const todo of open) {
        if (todo.ours && item.stateAt > todo.createdAt) plan.push({ kind: 'complete', item, todo })
        // Eggs at home and "Uova" planned for Sunday agree: no question before that day.
        else if (!todo.planned) plan.push({ kind: 'ask', item, todo })
      }
      continue
    }

    // Low or out. Already on the list, also as one of several things: nothing to do.
    if (near.some((t) => t.state === 'open' && names(t, item))) continue
    // Closed after the item's state last changed: the newest closing says what happened.
    const closed = near
      .filter((t) => (t.closedAt ?? 0) > item.stateAt)
      // Dropping "Latte di riso" says nothing about "Latte".
      .filter((t) => t.state === 'bought' || names(t, item))
      .sort((a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0))
    const last = closed.find((t) => same.includes(t)) ?? closed[0]
    // Only something with a similar name is on the list: the same thing or not?
    const similar = near.find((t) => t.state === 'open')
    if (!last && similar) plan.push({ kind: 'ask', item, todo: similar })
    else if (!last) plan.push({ kind: 'add', item })
    else if (last.state === 'bought') plan.push({ kind: same.includes(last) ? 'restock' : 'ask', item, todo: last })
    // Dropped: the owner does not want it on the list, until the item changes again.
  }
  return plan
}
