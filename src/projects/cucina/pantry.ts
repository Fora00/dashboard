import type { PantryItem } from '../../lib/db'
import { daysBetween, parseDayKey } from '../../lib/dates'
import { CATEGORIES, CATEGORY_LABELS, foodById, type FoodCategory } from './foods'
import type { AtHome } from './withFoods'

// Dispensa (CU16): pure logic. The rows are the owner's data (Dexie cucinaPantry).

/** The glossary's name wins over the stored one, so a renamed entry stays right. */
export const pantryName = (p: PantryItem) => foodById(p.id)?.name ?? p.name
export const pantryEmoji = (p: PantryItem) => foodById(p.id)?.emoji ?? '📦'

const byName = (a: PantryItem, b: PantryItem) => pantryName(a).localeCompare(pantryName(b), 'it')

/** The shopping list: finished first, then running out. */
export function toBuy(items: readonly PantryItem[]): PantryItem[] {
  return items
    .filter((p) => p.status !== 'ok')
    .sort((a, b) => Number(b.status === 'out') - Number(a.status === 'out') || byName(a, b))
}

export const shoppingText = (items: readonly PantryItem[]) =>
  toBuy(items)
    .map((p) => `- ${pantryName(p)}`)
    .join('\n')

export interface PantryGroup {
  id: FoodCategory | 'altro'
  label: string
  items: PantryItem[]
}

/** What is in the house, by glossary category; the rest at the end. */
export function pantryGroups(items: readonly PantryItem[]): PantryGroup[] {
  const there = items.filter((p) => p.status !== 'out').sort(byName)
  const groups: PantryGroup[] = CATEGORIES.map((id) => ({
    id,
    label: CATEGORY_LABELS[id],
    items: there.filter((p) => foodById(p.id)?.category === id),
  }))
  groups.push({ id: 'altro', label: 'Altro', items: there.filter((p) => !foodById(p.id)) })
  return groups.filter((g) => g.items.length > 0)
}

const SOON_DAYS = 3

/** Expired or expiring within three days, the oldest first. */
export function expiring(items: readonly PantryItem[], today: string): PantryItem[] {
  return items
    .filter((p) => p.status !== 'out' && p.expires !== null && daysBetween(today, p.expires) <= SOON_DAYS)
    .sort((a, b) => a.expires!.localeCompare(b.expires!) || byName(a, b))
}

export function expiryText(day: string, today: string): string {
  const left = daysBetween(today, day)
  if (left === 0) return 'scade oggi'
  if (left === 1) return 'scade domani'
  const date = parseDayKey(day).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'short',
    ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }),
  })
  return left < 0 ? `scaduto il ${date}` : `scade il ${date}`
}

/** For "Ho questi ingredienti": everything not finished. */
export function atHome(items: readonly PantryItem[]): AtHome {
  const there = items.filter((p) => p.status !== 'out')
  return {
    foods: there.map((p) => foodById(p.id)).filter((f) => f !== undefined),
    others: there.filter((p) => !foodById(p.id)).map((p) => p.name),
  }
}
