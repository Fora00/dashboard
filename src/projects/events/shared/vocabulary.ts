// The events vocabulary: category, area and subcategory ids with their labels.
// ONE copy, read by the page (src/projects/events) and by the crawler
// (scripts/events imports it with the explicit .ts extension). So: no imports
// except ./*.ts siblings, no import.meta.env, no DOM, no React.
//
// Ids are published in events.json (docs/EVENTS.md): add ids only, never rename
// or remove one. The crawler's keyword rules (scripts/events/tags.ts,
// subcategories.ts) decide which id an event gets; this file only names them.

/**
 * Every category id, in priority and display order (the crawler's rules in
 * tags.ts follow the same order). `adjacent` is a tag, not a primary
 * category: the crawler never sets it as `category`, the page shows it as a
 * chip. `other` is the fallback.
 */
export const CATEGORIES = [
  { id: 'boardgames', label: 'Giochi da tavolo' },
  { id: 'nerd', label: 'Fumetti e giochi' },
  { id: 'creative', label: 'Creatività' },
  { id: 'courses', label: 'Corsi' },
  { id: 'theatre', label: 'Teatro' },
  { id: 'exhibitions', label: 'Mostre' },
  { id: 'concerts', label: 'Concerti e musica' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'talks', label: 'Incontri' },
  { id: 'food', label: 'Cibo e vino' },
  { id: 'tours', label: 'Visite' },
  { id: 'outdoor', label: 'All’aperto' },
  { id: 'festivals', label: 'Feste e sagre' },
  { id: 'adjacent', label: 'Interessi adiacenti' },
  { id: 'other', label: 'Altro' },
] as const satisfies readonly { id: string; label: string }[]

/** A primary category (`events.json` `category`): every id above except the `adjacent` tag. */
export type CategoryId = Exclude<(typeof CATEGORIES)[number]['id'], 'adjacent'>

/** Region-sized buckets (`events.json` `area`), in display order: nearest first. */
export const AREAS = [
  { id: 'trentino', label: 'Trentino' },
  { id: 'alto-adige', label: 'Alto Adige' },
  { id: 'verona-garda', label: 'Verona & Garda' },
  { id: 'veneto', label: 'Veneto' },
  { id: 'lombardia', label: 'Lombardia' },
  { id: 'emilia-romagna', label: 'Emilia-Romagna' },
  { id: 'piemonte', label: 'Piemonte' },
  { id: 'toscana', label: 'Toscana' },
  { id: 'abroad', label: 'Estero' },
] as const satisfies readonly { id: string; label: string }[]

export type AreaId = (typeof AREAS)[number]['id']

export interface Subcategory {
  /** lowercase-kebab slug, published in events.json (`subcategory`) */
  id: string
  label: string
}

/**
 * Category -> its subcategories, in display order. Only these four
 * categories have any; ids are unique across categories. The rules that
 * assign them live in scripts/events/subcategories.ts.
 */
export const SUBCATEGORIES: Readonly<Partial<Record<CategoryId, readonly Subcategory[]>>> = {
  theatre: [
    { id: 'prosa', label: 'Prosa' },
    { id: 'stand-up', label: 'Stand-up e cabaret' },
    { id: 'danza', label: 'Danza' },
    { id: 'musical-opera', label: 'Musical e opera' },
    { id: 'ragazzi', label: 'Teatro ragazzi' },
  ],
  concerts: [
    { id: 'classica', label: 'Classica' },
    { id: 'jazz-blues', label: 'Jazz e blues' },
    { id: 'rock-pop', label: 'Rock e pop' },
    { id: 'folk-cori', label: 'Folk e cori' },
    { id: 'elettronica', label: 'Elettronica' },
  ],
  exhibitions: [
    { id: 'arte', label: 'Arte' },
    { id: 'fotografia', label: 'Fotografia' },
    { id: 'storia', label: 'Storia' },
    { id: 'scienza', label: 'Scienza' },
  ],
  talks: [
    { id: 'conferenze', label: 'Conferenze' },
    { id: 'libri', label: 'Libri' },
    { id: 'dibattiti', label: 'Dibattiti' },
  ],
}
