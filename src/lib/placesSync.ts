import { db, type Place } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for "Posti da provare" (/places), built on the generic
// engine in cloudSync.ts. One table, `places`: the place (text), notes
// (address, link, why), free-form tags (the kind: ristorante, gita, bar...)
// and visited ("visitato" = the ListPage done state). Shared through
// project_members like To-do (20261130140000_places.sql: is_member('places')),
// so a partner can be invited from /sharing.

// Caps — MUST match supabase/migrations/20261130140000_places.sql and the
// inputs' maxLength.
export const MAX_TEXT_LENGTH = 300
export const MAX_NOTES_LENGTH = 2000
export const MAX_TAGS = 5
export const MAX_TAG_LENGTH = 30

interface PlaceRow {
  id: string
  text: string
  notes: string
  tags: string[]
  visited: boolean
  created_at: number
  updated_at: number
}

export const placesTable: TableSync<Place, PlaceRow> = {
  remote: 'places',
  table: () => db.places,
  columns: 'id, text, notes, tags, visited, created_at, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt,
  toRow: (p) => ({
    id: p.id,
    text: p.text,
    notes: p.notes ?? '',
    // `?? []` guards an outbox payload without the array.
    tags: p.tags ?? [],
    visited: Boolean(p.visited),
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    text: r.text,
    notes: r.notes ?? '',
    // A null from the server must never reach the multiEntry index.
    tags: r.tags ?? [],
    visited: Boolean(r.visited),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'places',
  tables: [placesTable],
})

// --- Pure helpers ---------------------------------------------------------

/** A tag: trimmed, lower case, whitespace collapsed. Null if empty or over the cap. */
export function normalizeTag(raw: string): string | null {
  const tag = raw.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!tag || tag.length > MAX_TAG_LENGTH) return null
  return tag
}

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** Edit a place as stored right now, not the caller's copy (a notes blur and a tap must not undo each other). */
async function patchPlace(id: string, change: (current: Place) => Partial<Place> | null): Promise<void> {
  await db.transaction('rw', db.places, db.outbox, async () => {
    const current = await db.places.get(id)
    if (!current) return
    const patch = change(current)
    if (!patch) return
    await engine.upsert('places', { ...current, ...patch, updatedAt: Date.now() })
  })
}

export async function addPlace(rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  if (!text) return
  const now = Date.now()
  await engine.upsert('places', {
    id: crypto.randomUUID(),
    text,
    notes: '',
    tags: [],
    visited: false,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updatePlaceText(place: Place, rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  await patchPlace(place.id, (c) => (text && text !== c.text ? { text } : null))
}

export async function updatePlaceNotes(place: Place, notes: string): Promise<void> {
  const next = notes.slice(0, MAX_NOTES_LENGTH)
  await patchPlace(place.id, (c) => (next !== c.notes ? { notes: next } : null))
}

/** "Visitato" on/off. */
export async function toggleVisited(place: Place): Promise<void> {
  await patchPlace(place.id, (c) => ({ visited: !c.visited }))
}

/** Add a tag. No-op if invalid, already there, or the place has MAX_TAGS. */
export async function addPlaceTag(place: Place, raw: string): Promise<void> {
  const tag = normalizeTag(raw)
  if (!tag) return
  await patchPlace(place.id, (c) => {
    const list = c.tags ?? []
    if (list.includes(tag) || list.length >= MAX_TAGS) return null
    return { tags: [...list, tag] }
  })
}

export async function removePlaceTag(place: Place, tag: string): Promise<void> {
  await patchPlace(place.id, (c) => {
    const list = c.tags ?? []
    return list.includes(tag) ? { tags: list.filter((t) => t !== tag) } : null
  })
}

export async function deletePlace(id: string): Promise<void> {
  await engine.remove('places', id)
}

/** Undo a delete: the exact row back, with a fresh updatedAt so it wins. */
export async function restorePlace(place: Place): Promise<void> {
  await engine.upsert('places', { ...place, updatedAt: Date.now() })
}

export async function clearVisitedPlaces(): Promise<void> {
  const visited = (await db.places.toArray()).filter((p) => p.visited)
  await engine.removeMany(
    'places',
    visited.map((p) => p.id),
  )
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
