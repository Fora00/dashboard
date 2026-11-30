import { db, type GiftIdea, type GiftPerson } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for Idee regalo (/gift-ideas), built on the generic engine
// in cloudSync.ts; two tables like tripsSync.ts:
//   gift_ideas   one gift idea: text, notes, who it is for (person_ids), the
//                occasions (free-form tags), bought ("comprato"), given
//                ("regalato" = the ListPage done state).
//   gift_people  who gifts are for, picked on each idea.
// OWNER ONLY (20261130120000_gift_ideas.sql, is_owner() on every operation):
// the giftee must never see it, so it is never invitable. On a guest's device
// every push is rejected and dead-lettered by the engine, which keeps the
// local row.

// Caps — MUST match supabase/migrations/20261130120000_gift_ideas.sql and the
// inputs' maxLength.
export const MAX_TEXT_LENGTH = 300
export const MAX_NOTES_LENGTH = 2000
export const MAX_NAME_LENGTH = 40
export const MAX_OCCASION_LENGTH = 30
export const MAX_OCCASIONS = 5
export const MAX_PEOPLE_PER_IDEA = 10

interface GiftIdeaRow {
  id: string
  text: string
  notes: string
  person_ids: string[]
  occasions: string[]
  bought: boolean
  given: boolean
  created_at: number
  updated_at: number
}

interface GiftPersonRow {
  id: string
  name: string
  created_at: number
  updated_at: number
}

export const giftIdeasTable: TableSync<GiftIdea, GiftIdeaRow> = {
  remote: 'gift_ideas',
  table: () => db.giftIdeas,
  columns: 'id, text, notes, person_ids, occasions, bought, given, created_at, updated_at',
  realtime: true,
  updatedAt: (i) => i.updatedAt,
  toRow: (i) => ({
    id: i.id,
    text: i.text,
    notes: i.notes ?? '',
    // `?? []` guards an outbox payload without the arrays (as in tripsSync.ts).
    person_ids: i.personIds ?? [],
    occasions: i.occasions ?? [],
    bought: Boolean(i.bought),
    given: Boolean(i.given),
    created_at: i.createdAt,
    updated_at: i.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    text: r.text,
    notes: r.notes ?? '',
    // A null from the server must never reach the multiEntry index.
    personIds: r.person_ids ?? [],
    occasions: r.occasions ?? [],
    bought: Boolean(r.bought),
    given: Boolean(r.given),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

export const giftPeopleTable: TableSync<GiftPerson, GiftPersonRow> = {
  remote: 'gift_people',
  table: () => db.giftPeople,
  columns: 'id, name, created_at, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt,
  toRow: (p) => ({ id: p.id, name: p.name, created_at: p.createdAt, updated_at: p.updatedAt }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'gift-ideas',
  tables: [giftIdeasTable, giftPeopleTable],
})

// --- Pure helpers ---------------------------------------------------------

/** A person's name: trimmed, whitespace collapsed, case kept. Null if empty or over the cap. */
export function normalizePersonName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!name || name.length > MAX_NAME_LENGTH) return null
  return name
}

/**
 * An occasion: trimmed, whitespace collapsed, lower case with a capital first
 * letter, so "natale", " NATALE " and "Natale" are the one occasion "Natale".
 * Null if empty or over the cap.
 */
export function normalizeOccasion(raw: string): string | null {
  const o = raw.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!o || o.length > MAX_OCCASION_LENGTH) return null
  return o.charAt(0).toUpperCase() + o.slice(1)
}

// --- Local mutations (used by the UI; safe with or without sync) -----------

/**
 * Edit an idea as stored right now, not the caller's copy: a notes blur and a
 * tap on "Comprato" in one gesture must not undo each other (as updateSite).
 */
async function patchIdea(id: string, change: (current: GiftIdea) => Partial<GiftIdea> | null): Promise<void> {
  await db.transaction('rw', db.giftIdeas, db.outbox, async () => {
    const current = await db.giftIdeas.get(id)
    if (!current) return
    const patch = change(current)
    if (!patch) return
    await engine.upsert('gift_ideas', { ...current, ...patch, updatedAt: Date.now() })
  })
}

export async function addGiftIdea(rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  if (!text) return
  const now = Date.now()
  await engine.upsert('gift_ideas', {
    id: crypto.randomUUID(),
    text,
    notes: '',
    personIds: [],
    occasions: [],
    bought: false,
    given: false,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updateGiftText(idea: GiftIdea, rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  await patchIdea(idea.id, (c) => (text && text !== c.text ? { text } : null))
}

export async function updateGiftNotes(idea: GiftIdea, notes: string): Promise<void> {
  const next = notes.slice(0, MAX_NOTES_LENGTH)
  await patchIdea(idea.id, (c) => (next !== c.notes ? { notes: next } : null))
}

/** "Comprato" on/off. */
export async function toggleBought(idea: GiftIdea): Promise<void> {
  await patchIdea(idea.id, (c) => ({ bought: !c.bought }))
}

/** "Regalato" on/off. Giving a gift also marks it bought; taking it back keeps it bought. */
export async function toggleGiven(idea: GiftIdea): Promise<void> {
  await patchIdea(idea.id, (c) => (c.given ? { given: false } : { given: true, bought: true }))
}

/** Add an occasion. No-op if invalid, already there, or the idea has MAX_OCCASIONS. */
export async function addOccasion(idea: GiftIdea, raw: string): Promise<void> {
  const occasion = normalizeOccasion(raw)
  if (!occasion) return
  await patchIdea(idea.id, (c) => {
    const list = c.occasions ?? []
    if (list.includes(occasion) || list.length >= MAX_OCCASIONS) return null
    return { occasions: [...list, occasion] }
  })
}

export async function removeOccasion(idea: GiftIdea, occasion: string): Promise<void> {
  await patchIdea(idea.id, (c) => {
    const list = c.occasions ?? []
    return list.includes(occasion) ? { occasions: list.filter((o) => o !== occasion) } : null
  })
}

/** Who the gift is for (deduplicated, at most MAX_PEOPLE_PER_IDEA). */
export async function setGiftPeople(idea: GiftIdea, ids: string[]): Promise<void> {
  const personIds = [...new Set(ids)].slice(0, MAX_PEOPLE_PER_IDEA)
  await patchIdea(idea.id, () => ({ personIds }))
}

export async function deleteGiftIdea(id: string): Promise<void> {
  await engine.remove('gift_ideas', id)
}

/** Undo a delete: the exact row back, with a fresh updatedAt so it wins. */
export async function restoreGiftIdea(idea: GiftIdea): Promise<void> {
  await engine.upsert('gift_ideas', { ...idea, updatedAt: Date.now() })
}

export type AddGiftPersonResult = { ok: true; person: GiftPerson } | { ok: false; reason: 'duplicate' | 'empty' }

/** Create a person. Rejects empty/too-long names and case-insensitive duplicates. */
export async function addGiftPerson(rawName: string): Promise<AddGiftPersonResult> {
  const name = normalizePersonName(rawName)
  if (!name) return { ok: false, reason: 'empty' }
  return db.transaction('rw', db.giftPeople, db.outbox, async (): Promise<AddGiftPersonResult> => {
    const key = name.toLowerCase()
    if ((await db.giftPeople.toArray()).some((p) => p.name.toLowerCase() === key)) {
      return { ok: false, reason: 'duplicate' }
    }
    const now = Date.now()
    const person: GiftPerson = { id: crypto.randomUUID(), name, createdAt: now, updatedAt: now }
    await engine.upsert('gift_people', person)
    return { ok: true, person }
  })
}

export type RenameGiftPersonResult = { ok: true } | { ok: false; reason: 'duplicate' | 'empty' }

/** Rename a person (case-insensitive unique; the stored row is edited, not the caller's copy). */
export async function renameGiftPerson(id: string, rawName: string): Promise<RenameGiftPersonResult> {
  const name = normalizePersonName(rawName)
  if (!name) return { ok: false, reason: 'empty' }
  return db.transaction('rw', db.giftPeople, db.outbox, async (): Promise<RenameGiftPersonResult> => {
    const current = await db.giftPeople.get(id)
    if (!current) return { ok: false, reason: 'empty' }
    const key = name.toLowerCase()
    if ((await db.giftPeople.toArray()).some((p) => p.id !== id && p.name.toLowerCase() === key)) {
      return { ok: false, reason: 'duplicate' }
    }
    if (name !== current.name) await engine.upsert('gift_people', { ...current, name, updatedAt: Date.now() })
    return { ok: true }
  })
}

/**
 * Delete a person and strip their id from every idea that carries it, in ONE
 * transaction (ideas first in the outbox, so the server never holds a dangling
 * id after the person delete; as deleteCompanion in tripsSync.ts). Returns the
 * snapshot Undo needs, or null if the person is already gone.
 */
export async function deleteGiftPerson(id: string): Promise<{ person: GiftPerson; ideas: GiftIdea[] } | null> {
  return db.transaction('rw', db.giftIdeas, db.giftPeople, db.outbox, async () => {
    const person = await db.giftPeople.get(id)
    if (!person) return null
    const ideas = await db.giftIdeas.where('personIds').equals(id).toArray()
    const now = Date.now()
    await engine.upsertMany(
      'gift_ideas',
      ideas.map((i) => ({ ...i, personIds: (i.personIds ?? []).filter((p) => p !== id), updatedAt: now })),
    )
    await engine.remove('gift_people', id)
    return { person, ideas }
  })
}

/** Undo of deleteGiftPerson: the person and the original ideas, fresh updatedAt so they win. */
export async function restoreGiftPerson(snapshot: { person: GiftPerson; ideas: GiftIdea[] }): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.giftIdeas, db.giftPeople, db.outbox, async () => {
    await engine.upsert('gift_people', { ...snapshot.person, updatedAt: now })
    await engine.upsertMany(
      'gift_ideas',
      snapshot.ideas.map((i) => ({ ...i, updatedAt: now })),
    )
  })
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
