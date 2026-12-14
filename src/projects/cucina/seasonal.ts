// Seasonal fruit and vegetables for Trentino (CU1). Local-only data, no Dexie.
//
// A product is "in season" in the months it is harvested in the open field in an
// Alpine / Trentino climate, plus the months it keeps naturally (apples, potatoes,
// cabbage, onions, chestnuts...). Greenhouse, controlled-atmosphere storage and
// imports do not count, so springs start later than the Italian calendars
// (a month later for most spring crops; asparagus of Zambana April-May, not March).
// Months are 1-12. `trentino: true` = typical of or really grown in Trentino.
//
// Sources checked against (consulted 2026-12-13):
// - Visit Trentino, "The fruit harvests of Trentino" and "The fruits of the Trentino winter"
//   (visittrentino.info/en/articles/food-and-wine/seasonal-harvests, .../winter-harvests):
//   berries in summer; olives, grapes, apples, chestnuts in autumn; potatoes, sauerkraut,
//   broccoli (Torbole) in winter.
// - Val di Non / Val di Sole apple harvest (visitvaldinon.it, dolomiti.it, L'Adige 2024-2025):
//   from late August to mid October, then stored.
// - Provincia autonoma di Trento press office / FEM technical sheets on cherry (Valsugana, Val
//   di Non: late June to first half of August), Susina di Dro (August), chestnuts of the
//   Valsugana (Marrone di Drena / della Valsugana, October), Asparago bianco di Zambana
//   (Slow Food Ark of Taste: end of March to end of May by hand; sold in April-May).
// - Consumer centre South Tyrol and Altroconsumo / DiCa33 / EU Commission calendars for
//   the national baseline, shifted for the mountain climate.
// Checked again 2026-12-14 (CU2, the owner asked me to do the check):
// - cherries: Kordia / Regina from late June to the first half of August (Valsugana, Val di
//   Non; FEM, PAT press office) -> June-August;
// - Susina di Dro DOP: picked by hand in July, August, September (disciplinare) -> as is;
// - Broccolo di Torbole (Slow Food Presidium): early November to end of February -> as is;
// - Noce del Bleggio and the historic apples of Trentino are Slow Food Presidia;
// - Val di Gresta (Ronzo-Chienis): potatoes, carrots, cabbage, celeriac (PAT atlas of
//   agri-food products) -> carrots and celeriac marked Trentino;
// - strawberries: mountain plots (FEM "transumanza" of Elsanta) extend the harvest to
//   September -> May-September.

export type Kind = 'frutta' | 'verdura'

export interface Product {
  name: string
  kind: Kind
  /** Months (1-12) the product is in season. */
  months: readonly number[]
  trentino: boolean
  /** Short note, e.g. a valley. */
  note?: string
}

/** Inclusive range of months, wrapping the year end: r(10, 2) = Oct..Feb. */
function r(from: number, to: number): number[] {
  const out: number[] = []
  for (let m = from; ; m = (m % 12) + 1) {
    out.push(m)
    if (m === to) break
  }
  return out
}

export const PRODUCTS: readonly Product[] = [
  // Frutta
  {
    name: 'Mele',
    kind: 'frutta',
    months: r(9, 3),
    trentino: true,
    note: 'Val di Non, Val di Sole; mele storiche Slow Food',
  },
  { name: 'Pere', kind: 'frutta', months: r(9, 1), trentino: true, note: 'Valle dell’Adige' },
  { name: 'Uva', kind: 'frutta', months: r(9, 10), trentino: true, note: 'pergole trentine' },
  { name: 'Ciliegie', kind: 'frutta', months: r(6, 8), trentino: true, note: 'Val di Non, Valsugana' },
  { name: 'Susine', kind: 'frutta', months: r(7, 9), trentino: true, note: 'Susina di Dro' },
  { name: 'Albicocche', kind: 'frutta', months: r(7, 8), trentino: true, note: 'Valle dell’Adige' },
  { name: 'Pesche', kind: 'frutta', months: r(7, 9), trentino: false },
  { name: 'Nettarine', kind: 'frutta', months: r(7, 9), trentino: false },
  {
    name: 'Fragole',
    kind: 'frutta',
    months: r(5, 9),
    trentino: true,
    note: 'Valsugana, Val di Non; in quota fino a settembre',
  },
  { name: 'Lamponi', kind: 'frutta', months: r(6, 9), trentino: true, note: 'piccoli frutti' },
  { name: 'Mirtilli', kind: 'frutta', months: r(7, 8), trentino: true, note: 'piccoli frutti' },
  { name: 'More', kind: 'frutta', months: r(7, 9), trentino: true, note: 'piccoli frutti' },
  { name: 'Ribes', kind: 'frutta', months: r(6, 8), trentino: true, note: 'piccoli frutti' },
  { name: 'Uva spina', kind: 'frutta', months: r(6, 8), trentino: true, note: 'piccoli frutti' },
  { name: 'Meloni', kind: 'frutta', months: r(7, 8), trentino: false },
  { name: 'Angurie', kind: 'frutta', months: r(7, 8), trentino: false },
  { name: 'Fichi', kind: 'frutta', months: r(8, 9), trentino: false },
  { name: 'Cachi', kind: 'frutta', months: r(10, 12), trentino: false },
  { name: 'Castagne', kind: 'frutta', months: r(10, 11), trentino: true, note: 'Valsugana, Drena' },
  { name: 'Noci', kind: 'frutta', months: r(9, 11), trentino: true, note: 'Noce del Bleggio, Slow Food' },
  { name: 'Nocciole', kind: 'frutta', months: r(9, 10), trentino: false },
  { name: 'Cotogne', kind: 'frutta', months: r(10, 12), trentino: false },
  { name: 'Olive', kind: 'frutta', months: r(10, 11), trentino: true, note: 'Alto Garda' },
  { name: 'Melagrane', kind: 'frutta', months: r(10, 12), trentino: false },
  { name: 'Kiwi', kind: 'frutta', months: r(11, 3), trentino: false },
  { name: 'Mandarini', kind: 'frutta', months: r(11, 1), trentino: false },
  { name: 'Arance', kind: 'frutta', months: r(12, 3), trentino: false },
  { name: 'Pompelmi', kind: 'frutta', months: r(12, 3), trentino: false },

  // Verdura
  { name: 'Asparagi', kind: 'verdura', months: r(4, 5), trentino: true, note: 'bianco di Zambana' },
  { name: 'Aglio orsino', kind: 'verdura', months: r(4, 5), trentino: true, note: 'selvatico' },
  { name: 'Tarassaco', kind: 'verdura', months: r(4, 5), trentino: true, note: 'selvatico' },
  { name: 'Rabarbaro', kind: 'verdura', months: r(4, 6), trentino: true },
  { name: 'Spinaci', kind: 'verdura', months: [4, 5, 6, 9, 10, 11], trentino: false },
  { name: 'Ravanelli', kind: 'verdura', months: r(5, 9), trentino: false },
  { name: 'Lattuga', kind: 'verdura', months: r(5, 9), trentino: false },
  { name: 'Rucola', kind: 'verdura', months: r(5, 10), trentino: false },
  { name: 'Fave', kind: 'verdura', months: r(5, 6), trentino: false },
  { name: 'Piselli', kind: 'verdura', months: r(6, 7), trentino: false },
  { name: 'Bietole', kind: 'verdura', months: r(6, 10), trentino: false },
  { name: 'Carote', kind: 'verdura', months: r(6, 3), trentino: true, note: 'Val di Gresta' },
  { name: 'Cavolo rapa', kind: 'verdura', months: r(6, 10), trentino: false },
  { name: 'Zucchine', kind: 'verdura', months: r(6, 9), trentino: false },
  { name: 'Fagiolini', kind: 'verdura', months: r(7, 9), trentino: false },
  { name: 'Pomodori', kind: 'verdura', months: r(7, 9), trentino: false },
  { name: 'Melanzane', kind: 'verdura', months: r(7, 9), trentino: false },
  { name: 'Peperoni', kind: 'verdura', months: r(7, 9), trentino: false },
  { name: 'Cetrioli', kind: 'verdura', months: r(7, 8), trentino: false },
  { name: 'Aglio', kind: 'verdura', months: r(7, 9), trentino: false },
  { name: 'Cipolle', kind: 'verdura', months: r(7, 2), trentino: false },
  { name: 'Barbabietole', kind: 'verdura', months: r(7, 11), trentino: false },
  { name: 'Sedano', kind: 'verdura', months: r(7, 11), trentino: false },
  { name: 'Cavolo cappuccio', kind: 'verdura', months: r(7, 1), trentino: true, note: 'crauti, Val di Gresta' },
  { name: 'Patate', kind: 'verdura', months: r(8, 4), trentino: true, note: 'di montagna, Val di Gresta' },
  { name: 'Fagioli borlotti', kind: 'verdura', months: r(8, 9), trentino: true, note: 'freschi' },
  { name: 'Zucca', kind: 'verdura', months: r(9, 12), trentino: false },
  { name: 'Porri', kind: 'verdura', months: r(9, 3), trentino: false },
  { name: 'Sedano rapa', kind: 'verdura', months: r(9, 2), trentino: true, note: 'Val di Gresta' },
  { name: 'Finocchi', kind: 'verdura', months: r(9, 11), trentino: false },
  { name: 'Cavolfiore', kind: 'verdura', months: r(9, 11), trentino: false },
  { name: 'Broccoli', kind: 'verdura', months: r(9, 11), trentino: false },
  { name: 'Verza', kind: 'verdura', months: r(10, 2), trentino: true },
  { name: 'Radicchio', kind: 'verdura', months: r(10, 2), trentino: false },
  { name: 'Cicoria', kind: 'verdura', months: r(10, 3), trentino: false },
  { name: 'Cavolini di Bruxelles', kind: 'verdura', months: r(10, 1), trentino: false },
  { name: 'Valerianella', kind: 'verdura', months: r(10, 3), trentino: false },
  { name: 'Rape', kind: 'verdura', months: r(10, 3), trentino: false },
  { name: 'Broccolo di Torbole', kind: 'verdura', months: r(11, 2), trentino: true, note: 'Alto Garda' },
  { name: 'Cavolo nero', kind: 'verdura', months: r(11, 2), trentino: false },
]

export const MONTH_NAMES = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
] as const

export const MONTH_SHORT = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'] as const

/** Month number 1-12 wrapped (0 -> 12, 13 -> 1). */
export function wrapMonth(m: number): number {
  return ((((m - 1) % 12) + 12) % 12) + 1
}

export function inSeason(month: number, products: readonly Product[] = PRODUCTS): Product[] {
  const m = wrapMonth(month)
  return products.filter((p) => p.months.includes(m))
}

/** In season next month but not this one. */
export function startingNext(month: number, products: readonly Product[] = PRODUCTS): Product[] {
  const m = wrapMonth(month)
  const n = wrapMonth(m + 1)
  return products.filter((p) => p.months.includes(n) && !p.months.includes(m))
}

/** In season this month but not next: the last month to buy it. */
export function endingNow(month: number, products: readonly Product[] = PRODUCTS): Product[] {
  const m = wrapMonth(month)
  const n = wrapMonth(m + 1)
  return products.filter((p) => p.months.includes(m) && !p.months.includes(n))
}
