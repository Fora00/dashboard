import { describe, expect, it } from 'vitest'
import type { MoneyKind, MoneyTransaction, MoneyUber } from '../../lib/db'
import {
  confirmedKeys,
  detectRecurring,
  isRecurringKey,
  nextPayment,
  normalizeTitle,
  priceChanges,
  recurringSections,
  spendTx,
} from './recurring'

// MO22: the recurring payments detector, on invented transactions only.

let seq = 0
const tx = (date: string, title: string, amount: number, category = 'Abbonamenti test'): MoneyTransaction => ({
  id: `${date.slice(0, 7)}:${++seq}`,
  month: date.slice(0, 7),
  date,
  account: 'Conto test',
  category,
  title,
  note: '',
  amount,
  updatedAt: 1,
})
const pad = (n: number) => String(n).padStart(2, '0')
/** `n` monthly payments from (y, m) on `day`, each `amount(i)` cents (negative = out). */
function monthly(
  title: string,
  y: number,
  m: number,
  n: number,
  day: number,
  amount: (i: number) => number,
  cat?: string,
) {
  return Array.from({ length: n }, (_, i) => {
    const idx = y * 12 + m - 1 + i
    return tx(`${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}-${pad(day)}`, title, amount(i), cat)
  })
}
const TODAY = '2026-12-13'
const detect = (rows: MoneyTransaction[], today = TODAY, confirmed?: Set<string>) =>
  detectRecurring(spendTx(rows, today), today, confirmed ? { confirmed } : {})

describe('normalizeTitle', () => {
  it('lowercases, strips accents and punctuation, collapses spaces', () => {
    expect(normalizeTitle('  Caffè   DELLA  Città! ')).toBe('caffe della citta')
    expect(normalizeTitle('Abbonamento-Streaming.com')).toBe('abbonamento streaming com')
  })
  it('drops trailing numbers, dates and month names, never the first word', () => {
    expect(normalizeTitle('Streaming Test 12/2024')).toBe('streaming test')
    expect(normalizeTitle('Palestra test - marzo 2025')).toBe('palestra test')
    expect(normalizeTitle('Rata 3')).toBe('rata')
    expect(normalizeTitle('2024')).toBe('2024')
    expect(normalizeTitle('Volo 2 persone')).toBe('volo 2 persone')
    expect(normalizeTitle('')).toBe('')
    expect(normalizeTitle(' — ')).toBe('')
  })
  it('makes a valid choice key', () => {
    expect(isRecurringKey(normalizeTitle('Telefono Test 03/26'))).toBe(true)
    expect(isRecurringKey('Not Normal')).toBe(false)
    expect(isRecurringKey('')).toBe(false)
    expect(isRecurringKey('a'.repeat(201))).toBe(false)
  })
})

describe('spendTx', () => {
  it('keeps money out up to today, not Gestione, loans or debiti', () => {
    const rows = [
      tx('2026-01-05', 'A', -100),
      tx('2026-01-05', 'B', 100),
      tx('2026-01-05', 'C', -100, 'Gestione'),
      tx('2026-01-05', 'D', -100, 'Rata test'),
      tx('2026-01-05', 'E', -100, 'Prestito test'),
      tx('2026-12-20', 'F', -100),
    ]
    const kinds = new Map<string, MoneyKind>([['Rata test', 'pass']])
    const ubers = new Map<string, MoneyUber | null>([['Prestito test', 'debiti']])
    expect(spendTx(rows, TODAY, kinds, ubers).map((t) => t.title)).toEqual(['A'])
  })
})

describe('detectRecurring', () => {
  it('finds a monthly payment: cost per year, active, the next payment on its usual day', () => {
    const rows = monthly('Streaming test', 2025, 1, 24, 7, () => -999)
    const [r, ...rest] = detect(rows)
    expect(rest).toHaveLength(0)
    expect(r).toMatchObject({
      key: 'streaming test',
      name: 'Streaming test',
      category: 'Abbonamenti test',
      cadence: 'monthly',
      amount: 999,
      perYear: 11988,
      status: 'attivo',
      first: '2025-01-07',
      last: '2026-12-07',
      next: '2027-01-07',
      changes: [],
      forced: false,
    })
    expect(r!.tx).toHaveLength(24)
    expect(r!.tx[0]!.date).toBe('2026-12-07') // newest first
  })

  it('takes the most common title, tolerates drifting days and a missed month', () => {
    const rows = monthly('Palestra test', 2025, 1, 20, 3, () => -4000)
      .filter((t) => t.month !== '2025-06')
      .map((t, i) => ({
        ...t,
        date: `${t.month}-${pad(3 + (i % 3) * 2)}`,
        title: i === 4 ? 'PALESTRA test 5' : t.title,
      }))
    const [r] = detect(rows, '2026-09-01')
    expect(r).toMatchObject({ name: 'Palestra test', cadence: 'monthly', status: 'attivo' })
  })

  it('finds a yearly payment paid in the same month across years', () => {
    const rows = [
      tx('2023-03-10', 'Assicurazione test', -30000),
      tx('2024-03-12', 'Assicurazione test', -31000),
      tx('2025-03-09', 'Assicurazione test', -31000),
      tx('2026-03-11', 'Assicurazione test', -32000),
    ]
    const [r] = detect(rows)
    expect(r).toMatchObject({ cadence: 'yearly', amount: 31000, perYear: 31000, status: 'attivo' })
    expect(r!.next).toBe('2027-03-11')
    // Two years are enough for a yearly one.
    expect(detect(rows.slice(2))[0]).toMatchObject({ cadence: 'yearly' })
    // One year is not.
    expect(detect(rows.slice(3))).toEqual([])
  })

  it('finds a bimonthly and a quarterly bill', () => {
    const bi = Array.from({ length: 8 }, (_, i) =>
      tx(`${2025 + Math.floor((i * 2) / 12)}-${pad(((i * 2) % 12) + 1)}-15`, 'Luce test', -(6000 + (i % 3) * 300)),
    )
    const q = Array.from({ length: 6 }, (_, i) =>
      tx(`${2025 + Math.floor((i * 3) / 12)}-${pad(((i * 3) % 12) + 1)}-20`, 'Acqua test', -4500),
    )
    const out = detect([...bi, ...q], '2026-05-01')
    expect(out.find((r) => r.key === 'luce test')).toMatchObject({ cadence: 'bimonthly', perYear: 6 * 6300 })
    expect(out.find((r) => r.key === 'acqua test')).toMatchObject({ cadence: 'quarterly', perYear: 4 * 4500 })
  })

  it('records a price change that stays, not a one-off charge; the typical amount is the latest', () => {
    const rows = monthly('Telefono test', 2024, 1, 30, 20, (i) => (i < 14 ? -1000 : -1100))
    rows[6] = { ...rows[6]!, amount: -2500 } // roaming once: no change
    const [r] = detect(rows, '2026-06-25')
    expect(r!.amount).toBe(1100)
    expect(r!.perYear).toBe(13200)
    expect(r!.changes).toEqual([{ date: '2025-03-20', from: 1000, to: 1100 }])
  })

  it('a bill that changes every time has no price changes', () => {
    expect(
      priceChanges([5000, 5200, 4900, 5100, 5300, 5050].map((a, i) => ({ date: `2026-0${i + 1}-01`, amount: a }))),
    ).toEqual([])
    // A prorated first payment is not a change either.
    expect(priceChanges([300, 999, 999, 999, 999].map((a, i) => ({ date: `2026-0${i + 1}-01`, amount: a })))).toEqual(
      [],
    )
  })

  it('marks a new one (first seen within the last 3 months) and a stopped one', () => {
    const fresh = monthly('Nuovo test', 2026, 9, 4, 2, () => -1500)
    const gone = monthly('Vecchio test', 2025, 1, 12, 15, () => -800)
    const still = monthly('Attivo test', 2025, 1, 24, 1, () => -500)
    const out = detect([...fresh, ...gone, ...still])
    expect(out.find((r) => r.key === 'nuovo test')!.status).toBe('nuovo')
    const g = out.find((r) => r.key === 'vecchio test')!
    expect(g.status).toBe('sparito')
    expect(g.next).toBe('2026-01-15')
    expect(out.find((r) => r.key === 'attivo test')!.status).toBe('attivo')
  })

  it('is not gone while the expected payment is within the grace days, nor past the imported data', () => {
    const rows = monthly('Affitto test', 2025, 1, 23, 1, () => -60000) // last 2026-11-01, next 2026-12-01
    const asOf = (today: string) => detectRecurring(spendTx(rows, today), today, { dataEnd: today })[0]!.status
    expect(asOf('2026-12-11')).toBe('attivo')
    expect(asOf('2026-12-12')).toBe('sparito')
    // Without dataEnd the spend's own newest day bounds it: nothing newer was imported.
    expect(detect(rows, '2026-12-12')[0]!.status).toBe('attivo')
    // Data imported only up to 2 November: the December payment cannot be judged yet.
    const r = detectRecurring(spendTx(rows, '2027-02-01'), '2027-02-01', { dataEnd: '2026-11-02' })
    expect(r[0]!.status).toBe('attivo')
  })

  it('rejects groceries: many payments a month for very different amounts', () => {
    const rows: MoneyTransaction[] = []
    for (let m = 1; m <= 12; m++)
      for (const [d, a] of [
        [2, 2350],
        [9, 6120],
        [16, 1480],
        [23, 9800],
      ] as const)
        rows.push(tx(`2026-${pad(m)}-${pad(d)}`, 'Supermercato test', -(a + m * 37), 'Spesa test'))
    expect(detect(rows)).toEqual([])
    // Once a month but wildly different amounts: still not recurring.
    const shop = monthly('Negozio test', 2025, 1, 18, 10, (i) => -[1200, 8000, 3500, 15000][i % 4]!)
    expect(detect(shop, '2026-07-01')).toEqual([])
  })

  it('needs at least 4 distinct months and a regular cadence', () => {
    expect(detect(monthly('Corto test', 2026, 8, 3, 5, () => -1000))).toEqual([])
    const irregular = ['2025-01-03', '2025-01-28', '2025-04-10', '2025-04-20', '2025-09-01', '2025-12-30'].map((d) =>
      tx(d, 'Irregolare test', -1000),
    )
    expect(detect(irregular, '2026-01-10')).toEqual([])
  })

  it('a confirmed key is kept even when the thresholds drop it, flagged forced', () => {
    const rows = monthly('Corto test', 2026, 9, 3, 5, () => -1000)
    expect(detect(rows)).toEqual([])
    const [r] = detect(rows, TODAY, new Set(['corto test']))
    expect(r).toMatchObject({ key: 'corto test', cadence: 'monthly', forced: true, perYear: 12000 })
  })

  it('is deterministic and sorted by cost per year', () => {
    const rows = [
      ...monthly('Piccolo test', 2025, 1, 20, 4, () => -300),
      ...monthly('Grande test', 2025, 1, 20, 4, () => -5000),
    ]
    const a = detect(rows, '2026-08-10').map((r) => r.key)
    expect(a).toEqual(['grande test', 'piccolo test'])
    expect(detect([...rows].reverse(), '2026-08-10').map((r) => r.key)).toEqual(a)
  })
})

describe('nextPayment', () => {
  it('lands on the usual day, the nearest to one cadence after the last payment', () => {
    expect(nextPayment(['2026-01-31', '2026-02-28', '2026-03-31'], 'monthly')).toBe('2026-04-30')
    // Usually on the 1st, last paid early on 30 May: next is 1 July, not 1 June.
    expect(nextPayment(['2026-03-01', '2026-04-01', '2026-05-01', '2026-05-30'], 'monthly')).toBe('2026-07-01')
    expect(nextPayment(['2025-11-28', '2025-12-28'], 'monthly')).toBe('2026-01-28')
    expect(nextPayment(['2025-03-10'], 'quarterly')).toBe('2025-06-10')
  })
})

describe('recurringSections', () => {
  const rows = [
    ...monthly('Attivo test', 2025, 1, 24, 1, () => -1000),
    ...monthly('Nuovo test', 2026, 9, 4, 2, () => -500),
    ...monthly('Vecchio test', 2025, 1, 12, 15, () => -800),
    ...monthly('Nascosto test', 2025, 1, 24, 9, () => -2000),
  ]
  const items = detect(rows)
  const choices = [
    { id: 'attivo test', choice: 'confirmed' as const, updatedAt: 1 },
    { id: 'nascosto test', choice: 'hidden' as const, updatedAt: 1 },
  ]

  it('splits by status, hidden apart, the total over active and new ones only', () => {
    const s = recurringSections(items, choices)
    expect(s.active.map((r) => [r.key, r.confirmed])).toEqual([['attivo test', true]])
    expect(s.fresh.map((r) => r.key)).toEqual(['nuovo test'])
    expect(s.gone.map((r) => r.key)).toEqual(['vecchio test'])
    expect(s.hidden.map((r) => r.key)).toEqual(['nascosto test'])
    expect(s.perYear).toBe(12000 + 6000)
    expect(confirmedKeys(choices)).toEqual(new Set(['attivo test']))
  })

  it('with today, a sparito last paid more than 12 months before goes to oldGone', () => {
    // Vecchio test: last paid 2025-12 (12 payments from 2025-01).
    expect(recurringSections(items, [], '2026-12-14').oldGone).toEqual([])
    const later = recurringSections(items, [], '2027-01-03')
    expect(later.gone.map((r) => r.key)).toEqual([])
    expect(later.oldGone.map((r) => r.key)).toEqual(['vecchio test'])
  })

  it('without choices everything is in its status section', () => {
    const s = recurringSections(items, [])
    expect(s.active.map((r) => r.key).sort()).toEqual(['attivo test', 'nascosto test'])
    expect(s.hidden).toEqual([])
    expect(s.perYear).toBe(12000 + 24000 + 6000)
  })
})
