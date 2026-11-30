import { db, type ClimbWish } from './db'
import { createCloudSync, type TableSync } from './cloudSync'

// Local-first sync for "Vie da fare" (/climb-wishlist), built on the generic
// engine in cloudSync.ts. One table, `climb_wishlist`: the route or boulder
// (text), notes, free-form tags (place, crag or gym, and the grade as a tag,
// e.g. "6b") and closed ("chiusa" = the ListPage done state).
// OWNER ONLY (20261130150000_climb_wishlist.sql, is_owner() on every
// operation): never invitable. On a guest's device every push is rejected and
// dead-lettered by the engine, which keeps the local row.

// Caps — MUST match supabase/migrations/20261130150000_climb_wishlist.sql and
// the inputs' maxLength.
export const MAX_TEXT_LENGTH = 300
export const MAX_NOTES_LENGTH = 2000
export const MAX_TAGS = 6
export const MAX_TAG_LENGTH = 30

interface ClimbWishRow {
  id: string
  text: string
  notes: string
  tags: string[]
  closed: boolean
  created_at: number
  updated_at: number
}

export const climbWishlistTable: TableSync<ClimbWish, ClimbWishRow> = {
  remote: 'climb_wishlist',
  table: () => db.climbWishlist,
  columns: 'id, text, notes, tags, closed, created_at, updated_at',
  realtime: true,
  updatedAt: (w) => w.updatedAt,
  toRow: (w) => ({
    id: w.id,
    text: w.text,
    notes: w.notes ?? '',
    // `?? []` guards an outbox payload without the array.
    tags: w.tags ?? [],
    closed: Boolean(w.closed),
    created_at: w.createdAt,
    updated_at: w.updatedAt,
  }),
  fromRow: (r) => ({
    id: r.id,
    text: r.text,
    notes: r.notes ?? '',
    // A null from the server must never reach the multiEntry index.
    tags: r.tags ?? [],
    closed: Boolean(r.closed),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({
  projectId: 'climb-wishlist',
  tables: [climbWishlistTable],
})

// --- Pure helpers ---------------------------------------------------------

/** A tag: trimmed, lower case, whitespace collapsed. Null if empty or over the cap. */
export function normalizeTag(raw: string): string | null {
  const tag = raw.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!tag || tag.length > MAX_TAG_LENGTH) return null
  return tag
}

// --- Local mutations (used by the UI; safe with or without sync) -----------

/** Edit a wish as stored right now, not the caller's copy (a notes blur and a tap must not undo each other). */
async function patchWish(id: string, change: (current: ClimbWish) => Partial<ClimbWish> | null): Promise<void> {
  await db.transaction('rw', db.climbWishlist, db.outbox, async () => {
    const current = await db.climbWishlist.get(id)
    if (!current) return
    const patch = change(current)
    if (!patch) return
    await engine.upsert('climb_wishlist', { ...current, ...patch, updatedAt: Date.now() })
  })
}

export async function addClimbWish(rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  if (!text) return
  const now = Date.now()
  await engine.upsert('climb_wishlist', {
    id: crypto.randomUUID(),
    text,
    notes: '',
    tags: [],
    closed: false,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updateClimbWishText(wish: ClimbWish, rawText: string): Promise<void> {
  const text = rawText.trim().slice(0, MAX_TEXT_LENGTH)
  await patchWish(wish.id, (c) => (text && text !== c.text ? { text } : null))
}

export async function updateClimbWishNotes(wish: ClimbWish, notes: string): Promise<void> {
  const next = notes.slice(0, MAX_NOTES_LENGTH)
  await patchWish(wish.id, (c) => (next !== c.notes ? { notes: next } : null))
}

/** "Chiusa" on/off. */
export async function toggleClosed(wish: ClimbWish): Promise<void> {
  await patchWish(wish.id, (c) => ({ closed: !c.closed }))
}

/** Add a tag. No-op if invalid, already there, or the wish has MAX_TAGS. */
export async function addClimbWishTag(wish: ClimbWish, raw: string): Promise<void> {
  const tag = normalizeTag(raw)
  if (!tag) return
  await patchWish(wish.id, (c) => {
    const list = c.tags ?? []
    if (list.includes(tag) || list.length >= MAX_TAGS) return null
    return { tags: [...list, tag] }
  })
}

export async function removeClimbWishTag(wish: ClimbWish, tag: string): Promise<void> {
  await patchWish(wish.id, (c) => {
    const list = c.tags ?? []
    return list.includes(tag) ? { tags: list.filter((t) => t !== tag) } : null
  })
}

export async function deleteClimbWish(id: string): Promise<void> {
  await engine.remove('climb_wishlist', id)
}

/** Undo a delete: the exact row back, with a fresh updatedAt so it wins. */
export async function restoreClimbWish(wish: ClimbWish): Promise<void> {
  await engine.upsert('climb_wishlist', { ...wish, updatedAt: Date.now() })
}

export async function clearClosedClimbWishes(): Promise<void> {
  const closed = (await db.climbWishlist.toArray()).filter((w) => w.closed)
  await engine.removeMany(
    'climb_wishlist',
    closed.map((w) => w.id),
  )
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
