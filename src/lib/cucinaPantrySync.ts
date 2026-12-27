import { createCloudSync, type TableSync } from './cloudSync'
import { isDateKey } from './dates'
import { db, type PantryItem, type PantryStatus } from './db'
import { normalize } from './fuzzy'

// Local-first sync for the Cucina pantry (CU16), on the generic engine in
// cloudSync.ts. OWNER ONLY, like the recipes (cucinaRecipesSync.ts): signed out
// it works on this device, a signed-in guest never sees the page's content.
//
// The id is the glossary food's id, or "altro-<name>" for anything else: the
// same thing added on two devices offline is one row, never two.

// Caps: MUST match supabase/migrations/20261224210000_cucina_pantry.sql.
export const MAX_PANTRY_NAME = 80
const MAX_PANTRY_ID = 64

interface PantryRow {
  id: string
  name: string
  status: PantryStatus
  expires: string | null
  updated_at: number
}

export const cucinaPantryTable: TableSync<PantryItem, PantryRow> = {
  remote: 'cucina_pantry',
  table: () => db.cucinaPantry,
  columns: 'id, name, status, expires, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt,
  toRow: (p) => ({ id: p.id, name: p.name, status: p.status, expires: p.expires, updated_at: p.updatedAt }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    status: r.status,
    expires: r.expires,
    updatedAt: Number(r.updated_at),
  }),
}

const engine = createCloudSync({ projectId: 'cucina', tables: [cucinaPantryTable] })

/** The id of something that is not in the glossary; null when the name has no letters or digits. */
export function otherId(name: string): string | null {
  const slug = normalize(name)
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_PANTRY_ID - 'altro-'.length)
    .replace(/^-+|-+$/g, '')
  return slug ? `altro-${slug}` : null
}

/** Put something in the pantry: a glossary food, or any name (id null). Already listed = it is there again. */
export async function addToPantry(rawName: string, foodId: string | null = null): Promise<void> {
  const name = rawName.trim().slice(0, MAX_PANTRY_NAME)
  const id = foodId ?? otherId(name)
  if (!name || !id) return
  await db.transaction('rw', db.cucinaPantry, db.outbox, async () => {
    const current = await db.cucinaPantry.get(id)
    if (current?.status === 'ok') return
    await engine.upsert('cucina_pantry', { id, name, status: 'ok', expires: null, updatedAt: Date.now() })
  })
}

/** Edit the row as stored right now, not the caller's copy. */
async function patchItem(id: string, change: (p: PantryItem) => Partial<PantryItem> | null): Promise<void> {
  await db.transaction('rw', db.cucinaPantry, db.outbox, async () => {
    const current = await db.cucinaPantry.get(id)
    const patch = current && change(current)
    if (!current || !patch) return
    await engine.upsert('cucina_pantry', { ...current, ...patch, updatedAt: Date.now() })
  })
}

/** What is finished has no date any more. */
export async function setPantryStatus(id: string, status: PantryStatus): Promise<void> {
  await patchItem(id, (p) => (p.status === status ? null : { status, ...(status === 'out' ? { expires: null } : {}) }))
}

/** Bought: it is there again, and the old pack's date goes. */
export async function markBought(id: string): Promise<void> {
  await patchItem(id, () => ({ status: 'ok', expires: null }))
}

/** 'YYYY-MM-DD', or anything else to clear it. */
export async function setPantryExpiry(id: string, day: string): Promise<void> {
  const expires = isDateKey(day) ? day : null
  await patchItem(id, (p) => (p.expires === expires ? null : { expires }))
}

export async function removeFromPantry(id: string): Promise<void> {
  await engine.remove('cucina_pantry', id)
}

/** Undo of "Togli" or "Finito": the row as it was, with a fresh updatedAt so it wins last-writer-wins. */
export async function restorePantryItem(item: PantryItem): Promise<void> {
  await engine.upsert('cucina_pantry', { ...item, updatedAt: Date.now() })
}

/** The sync engine instance (listed in engines.ts). */
export const sync = engine
