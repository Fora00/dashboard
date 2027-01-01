import { LESSONS } from '../projects/cucina/techniques'
import { FOODS } from '../projects/cucina/foods'
import { EXERCISES } from '../projects/esercizi/exercises'
import { SETS } from '../projects/esercizi/sets'
import { loadMarked } from '../projects/events/loadMarked'
import { plannedBetween } from '../projects/events/planned'
import { habitPath } from '../projects/habits/habitRoute'
import { hostOf, siteName } from '../projects/siti/sitesView'
import { addDays, dayKey } from './dates'
import { db } from './db'
import { fuzzyScore, normalize } from './fuzzy'

// What the command palette finds inside the projects. Imported only once something is typed: the food and
// exercise lists are big. Dexie and bundled lists only, so it works offline. Soldi and the meal diary are left
// out on purpose: their lines must not show up while someone is looking at the screen.

export interface Found {
  key: string
  label: string
  /** What it is, next to the name. */
  detail: string
  projectId: string
  /** Other words that find it. */
  also?: string[]
  /** A page of the dashboard, or the address of a saved link. */
  to: { path: string } | { url: string }
}

/** Everything searchable in the projects of `allowed`. A guest of Cucina never gets the recipes. */
export async function loadSearchable(allowed: ReadonlySet<string>, guest: boolean, now = new Date()): Promise<Found[]> {
  const today = dayKey(now)
  const only = <T>(id: string, read: () => Promise<T[]>) => (allowed.has(id) ? read() : Promise.resolve([]))
  const [recipes, habits, links, sites, events] = await Promise.all([
    guest ? [] : only('cucina', () => db.cucinaRecipes.toArray()),
    only('habits', () => db.habits.toArray()),
    only('links', () => db.links.toArray()),
    only('siti', () => db.sites.toArray()),
    only('events', async () =>
      plannedBetween((await loadMarked(now.getTime(), { likes: true })).marked, today, addDays(today, 365)),
    ),
  ])
  const found: Found[] = []
  const add = (projectId: string, detail: string, id: string, label: string, to: Found['to'], also?: string[]) =>
    found.push({ key: `${detail}:${id}`, projectId, detail, label, to, ...(also ? { also } : {}) })

  for (const r of recipes) add('cucina', 'Ricetta', r.id, r.name, { path: `/cucina/ricettario/${r.id}` })
  for (const h of habits) if (!h.archivedAt) add('habits', 'Abitudine', h.id, h.name, { path: habitPath(h.id) })
  for (const s of sites)
    add('siti', 'Sito', s.id, siteName(s), { path: `/siti/${encodeURIComponent(s.id)}/anteprima` }, [hostOf(s.url)])
  const seen = new Set<string>()
  for (const { event: e } of events) {
    if (seen.has(e.id)) continue
    seen.add(e.id)
    add('events', 'Evento', e.id, e.title, { path: `/events?v=saved&q=${encodeURIComponent(e.title)}` })
  }
  for (const l of links) add('links', 'Link', l.id, l.title, { url: l.url }, [l.url, ...l.tags])
  if (allowed.has('cucina')) {
    for (const f of FOODS) add('cucina', 'Alimento', f.id, f.name, { path: `/cucina/glossario/${f.id}` })
    for (const l of LESSONS) add('cucina', 'Tecnica', l.id, l.title, { path: `/cucina/tecniche/${l.id}` }, l.terms)
  }
  if (allowed.has('esercizi')) {
    for (const s of SETS) add('esercizi', 'Serie', s.id, s.name, { path: `/esercizi/set/${s.id}` })
    for (const e of EXERCISES) add('esercizi', 'Esercizio', e.id, e.name, { path: `/esercizi/${e.id}` })
  }
  return found
}

/** At most this many of one kind, so the foods never push out the one recipe. */
const PER_KIND = 5

/** The items holding every word typed (no loose letters: the lists are long), names first, a few per kind. */
export function searchIn(query: string, items: readonly Found[]): Found[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.join('').length < 2) return []
  const has = (text: string) => {
    const t = normalize(text)
    return words.every((w) => t.includes(w))
  }
  const counts = new Map<string, number>()
  return items
    .flatMap((item) => {
      if (has(item.label)) return [{ item, score: 100 + (fuzzyScore(query, item.label) ?? 0) }]
      return item.also?.some(has) ? [{ item, score: 0 }] : []
    })
    .sort((a, b) => b.score - a.score)
    .filter(({ item }) => {
      const n = (counts.get(item.detail) ?? 0) + 1
      counts.set(item.detail, n)
      return n <= PER_KIND
    })
    .map(({ item }) => item)
}
