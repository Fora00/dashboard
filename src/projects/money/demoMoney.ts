import { db, type MoneyBudget, type MoneyGoal, type MoneyKind, type MoneyTotal, type MoneyUber } from '../../lib/db'
import { lineKey } from './moneyCsv'
import { txRows, type TxLine } from './txCsv'

// Dev-only demo for Soldi (seeded by src/lib/devDemo.ts): invented categories
// and figures, NOT anyone's real money. Two full years plus the current year
// to date, with a budget on some categories (one only from October of the
// current year), one over-budget month pattern, a few one-offs, gifts that are
// income in odd years (kind auto) and a loan that comes back. MO8: two
// dashboard budgets, one where GreenBooks has none ("Trasporti", from June of
// the current year) and one that disagrees with GreenBooks ("Ristoranti" 150 €
// against 120 €, from three months ago), so the page shows a "⚠ conflitto".
// MO20: single transactions for the current month and the 12 before (the
// month totals split into a few invented ones, some with a note), so tapping a
// category in the month view lists them; older months have none and show how
// to import them.
// MO21: invented macros and Need/Want on every row (the real map stays in
// ~/life), and transactions for the last 13 months, so the year view has its
// donut, its biggest spends and the same day of the month a year before.
// MO13 goal: a savings goal set last year (20%) that the current year
// inherits, so the year views show the goal block ("ereditato dal …").
// MO22: Abbonamenti is made of invented subscriptions (DEMO_SUBS) so
// /soldi/ricorrenti finds a few: one with a price change, a new one, one that
// stopped, and a yearly home insurance; the other categories split their month
// unevenly across their titles, so they are not taken for subscriptions.

const RECURRING: [string, number, number | null][] = [
  ['Affitto', 70000, 70000],
  ['Spesa', 32000, 30000],
  ['Ristoranti', 14000, 12000],
  ['Trasporti', 9000, null],
  ['Sport', 6000, 6000],
  ['Svago | Libri', 2500, null],
]

/** Invented demo map: category → [macro, uber]. */
const DEMO_GROUPS: Record<string, [string, MoneyUber | null]> = {
  Stipendio: ['Lavoro', null],
  Tredicesima: ['Lavoro', null],
  Affitto: ['Casa', 'need'],
  Spesa: ['Casa', 'need'],
  Trasporti: ['Spostamenti', 'need'],
  Computer: ['Casa', 'need'],
  Ristoranti: ['Uscite', 'want'],
  Caffè: ['Uscite', 'want'],
  Sport: ['Tempo libero', 'want'],
  Abbonamenti: ['Tempo libero', 'want'],
  Assicurazioni: ['Casa', 'need'],
  'Svago | Libri': ['Tempo libero', 'want'],
  Regali: ['Persone', 'want'],
  Viaggi: ['Viaggi', 'want'],
  Gestione: ['Gestione', 'gestioni'],
  'Prestiti *Debiti': ['Prestiti', 'debiti'],
}

export async function seedDemoMoney(): Promise<void> {
  const now = new Date()
  const rows: MoneyTotal[] = []
  // Deterministic wobble so the demo looks the same on every reset.
  const wobble = (i: number, amp: number) => Math.round(Math.sin(i * 1.7) * amp)
  const add = (month: string, category: string, kind: MoneyKind, amount: number, budget: number | null) =>
    rows.push({
      id: lineKey(month, category),
      month,
      category,
      kind,
      amount,
      budget,
      macro: DEMO_GROUPS[category]?.[0] ?? null,
      uber: DEMO_GROUPS[category]?.[1] ?? null,
      updatedAt: 1,
    })
  for (let y = now.getFullYear() - 2; y <= now.getFullYear(); y++) {
    const lastM = y === now.getFullYear() ? now.getMonth() + 1 : 12
    for (let m = 1; m <= lastM; m++) {
      const month = `${y}-${String(m).padStart(2, '0')}`
      const i = y * 12 + m
      add(month, 'Stipendio', 'income', 210000 + (y - now.getFullYear() + 2) * 8000, null)
      if (m === 12) add(month, 'Tredicesima', 'income', 180000, null)
      RECURRING.forEach(([cat, base, budget], k) => {
        add(month, cat, 'auto', -(base + wobble(i + k, base * 0.25)), budget === null ? null : -budget)
      })
      const k = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m
      add(month, 'Abbonamenti', 'auto', -demoSubs(k, now).reduce((sum, [, , c]) => sum + c, 0), -4000)
      if (m === now.getMonth() + 1) add(month, 'Assicurazioni', 'auto', -18000, null)
      // A budget that starts mid-year (October of the current year), as in real use.
      const lateBudget = y === now.getFullYear() && m >= 10 ? -2000 : null
      add(month, 'Caffè', 'auto', -(1800 + wobble(i, 300)), lateBudget)
      // Gifts: given most months, a lot received in December of odd years (income that year).
      add(month, 'Regali', 'auto', m === 12 && y % 2 === 1 ? 60000 : -3000, null)
      if (m === 8) add(month, 'Viaggi', 'oneoff', -(150000 + wobble(i, 30000)), null)
      if (m === 3 && y % 2 === 0) add(month, 'Computer', 'oneoff', -120000, null)
      // Gestione: the reconciliation line, swings both ways and mostly cancels out.
      if (m % 2 === 1) add(month, 'Gestione', 'auto', wobble(i * 3, 15000), null)
      if (m === 5) add(month, 'Prestiti *Debiti', 'pass', -50000, null)
      if (m === 7) add(month, 'Prestiti *Debiti', 'pass', 50000, null)
    }
  }
  await db.moneyTotals.bulkPut(rows)
  const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  const txMonths = Array.from({ length: 13 }, (_, k) => ym(new Date(now.getFullYear(), now.getMonth() - k, 1)))
  await db.moneyTransactions.bulkPut(txRows(demoTransactions(rows, txMonths, now), 1))
  const budgets: MoneyBudget[] = [
    {
      id: 'demo-trasporti',
      category: 'Trasporti',
      monthly: 10000,
      from: `${now.getFullYear()}-06`,
      to: null,
      updatedAt: 1,
    },
    {
      id: 'demo-ristoranti',
      category: 'Ristoranti',
      monthly: 15000,
      from: ym(new Date(now.getFullYear(), now.getMonth() - 3, 1)),
      to: null,
      updatedAt: 1,
    },
  ]
  await db.moneyBudgets.bulkPut(budgets)
  const goals: MoneyGoal[] = [{ id: String(now.getFullYear() - 1), rateBp: 2000, updatedAt: 1 }]
  await db.moneyGoals.bulkPut(goals)
}

/**
 * The invented subscriptions paid `k` months before the current month: [title,
 * day, cents]. Streaming goes up 3 € five months ago, cloud photos started 3
 * months ago, the magazine stopped 5 months ago. In the current month only
 * those already due by today.
 */
function demoSubs(k: number, now: Date): [string, number, number][] {
  const subs: [string, number, number][] = [
    ['Streaming Demo', 5, k < 5 ? 1299 : 999],
    ['Musica Demo', 12, 1099],
    ['Telefono Demo', 20, 899],
  ]
  if (k >= 5) subs.push(['Rivista Demo', 15, 450])
  if (k <= 3) subs.push(['Cloud foto Demo', 2, 299])
  return k === 0 ? subs.filter(([, day]) => day <= now.getDate()) : subs
}

/** Invented shop names per demo category; others use the category's own name. */
const DEMO_TITLES: Record<string, string[]> = {
  Spesa: ['Supermercato Demo', 'Mercato rionale', 'Alimentari Esempio'],
  Ristoranti: ['Trattoria Finta', 'Pizzeria Demo', 'Sushi Esempio'],
  Trasporti: ['Abbonamento bus', 'Benzina', 'Treno'],
  Caffè: ['Bar Demo', 'Bar della piazza', 'Caffetteria'],
  Regali: ['Libreria Demo', 'Negozio di giochi', 'Fiorista'],
}
const DEMO_NOTES: Record<string, string> = { Ristoranti: 'cena con amici', Regali: 'compleanno di un amico' }

/** The demo months' totals split into 1-3 transactions each (they add up to the month's total). */
function demoTransactions(rows: readonly MoneyTotal[], months: readonly string[], now: Date): TxLine[] {
  const out: TxLine[] = []
  for (const r of rows) {
    if (!months.includes(r.month) || r.category === 'Gestione' || r.amount === 0) continue
    const [y, m] = r.month.split('-').map(Number) as [number, number]
    const k = (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m
    if (r.category === 'Abbonamenti' || r.category === 'Assicurazioni') {
      const subs: [string, number, number][] =
        r.category === 'Abbonamenti' ? demoSubs(k, now) : [['Assicurazione casa Demo', 1, -r.amount]]
      for (const [title, day, cents] of subs)
        out.push({
          date: `${r.month}-${String(day).padStart(2, '0')}`,
          account: 'Carta demo',
          category: r.category,
          title,
          note: '',
          amount: -cents,
        })
      continue
    }
    const parts = r.kind === 'income' || Math.abs(r.amount) > 50000 ? 1 : 3
    const isCur = y === now.getFullYear() && m === now.getMonth() + 1
    const lastDay = isCur ? now.getDate() : new Date(y, m, 0).getDate()
    const titles = DEMO_TITLES[r.category] ?? [r.category]
    // Uneven shares that rotate month by month: a shop's amount jumps, so it is not a subscription.
    const share = (i: number) => (parts === 1 ? 1 : [0.5, 0.3, 0.2][(i + k) % 3]!)
    let given = 0
    for (let i = 0; i < parts; i++) {
      const day = Math.max(1, Math.min(lastDay, 2 + i * 9 + (r.category.length % 5)))
      const amount = i === parts - 1 ? r.amount - given : Math.round(r.amount * share(i))
      given += amount
      out.push({
        date: `${r.month}-${String(day).padStart(2, '0')}`,
        account: i % 2 === 0 ? 'Conto demo' : 'Carta demo',
        category: r.category,
        title: titles[i % titles.length]!,
        note: i === 0 ? (DEMO_NOTES[r.category] ?? '') : '',
        amount,
      })
    }
  }
  return out
}
