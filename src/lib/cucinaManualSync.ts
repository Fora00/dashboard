import { sync as engine } from './cucinaSync'
import { db, type CucinaManualCard } from './db'

// The Cucina manual (CU21), written through Cucina's one engine (cucinaSync.ts).
// OWNER ONLY, like the recipes: signed out it works on this device, a signed-in
// guest never sees the page's content.

// Caps: MUST match supabase/migrations/20261230220000_cucina_manual.sql.
export const MAX_MANUAL_TITLE = 120
export const MAX_MANUAL_BODY = 8000

export type ManualForm = Pick<CucinaManualCard, 'title' | 'category' | 'body' | 'foodId'>

const clean = (form: ManualForm): ManualForm => ({
  title: form.title.trim().slice(0, MAX_MANUAL_TITLE),
  category: form.category,
  body: form.body.trim().slice(0, MAX_MANUAL_BODY),
  foodId: form.foodId,
})

/** The new card's id; null without a title. */
export async function addManualCard(form: ManualForm): Promise<string | null> {
  const card = clean(form)
  if (!card.title) return null
  const now = Date.now()
  const id = crypto.randomUUID()
  await engine.upsert('cucina_manual', { id, ...card, createdAt: now, updatedAt: now })
  return id
}

/** Saves only the fields that differ from `before` (what the form opened with), on the row as stored
 *  right now; an empty title keeps the old one. */
export async function saveManualCard(id: string, before: ManualForm, form: ManualForm): Promise<void> {
  const next = clean(form)
  const patch: Partial<ManualForm> = {}
  if (next.title && next.title !== before.title) patch.title = next.title
  if (next.category !== before.category) patch.category = next.category
  if (next.body !== before.body) patch.body = next.body
  if (next.foodId !== before.foodId) patch.foodId = next.foodId
  if (Object.keys(patch).length === 0) return
  await db.transaction('rw', db.cucinaManual, db.outbox, async () => {
    const current = await db.cucinaManual.get(id)
    if (current) await engine.upsert('cucina_manual', { ...current, ...patch, updatedAt: Date.now() })
  })
}

export async function deleteManualCard(id: string): Promise<void> {
  await engine.remove('cucina_manual', id)
}
