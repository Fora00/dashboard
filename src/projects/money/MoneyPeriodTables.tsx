import { CategoryName } from './CategoryName'
import { Card } from '../../components/Card'
import { SectionTitle } from '../../components/SectionTitle'
import type { ChartCompare } from './MoneyMonthChart'
import { MONTHS_IT, budgetMonthsLabel, euro, keptOf, type CategoryRow, type Totals } from './moneyStats'

// Tabella: the period views as tables (MoneyPeriods.tsx).

const TH_BASE = 'px-2 py-1.5 font-medium text-slate-500 dark:text-slate-400'

const TH = `${TH_BASE} text-right`

const TH_LEFT = `${TH_BASE} text-left`

const TD = 'px-2 py-1.5 text-right tabular-nums'

export function Tables(props: {
  label: string
  compareLabel: string | null
  months: string[]
  values: (Totals | null)[]
  compare: ChartCompare | null
  rows: Record<'spend' | 'oneoff' | 'income', CategoryRow[]>
  multiYear: boolean
  flags: ReadonlyMap<string, { dashboard: boolean; conflict: boolean }>
  /** Opens the budget sheet for a spend or one-off category. */
  onOpen: (category: string) => void
}) {
  const { label, compareLabel, months, values, compare, rows, multiYear, flags, onOpen } = props
  const cell = (t: Totals | null, f: (x: Totals) => number) => (t ? euro(f(t)) : '—')
  const cmpAt = (i: number) => (compare ? ((compare.flat ? compare.values[0] : compare.values[i]) ?? null) : null)
  const kinds: [string, CategoryRow[]][] = [
    ['entrata', rows.income],
    ['uscita', rows.spend],
    ['una tantum', rows.oneoff],
  ]
  const monthName = (m: string) => `${MONTHS_IT[Number(m.slice(5, 7)) - 1]}${multiYear ? ` ${m.slice(0, 4)}` : ''}`
  return (
    <>
      <section aria-label="Tabella mesi">
        <SectionTitle>Mese per mese · {label}</SectionTitle>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className={TH_LEFT}>Mese</th>
                <th className={TH}>Entrate</th>
                <th className={TH}>Uscite</th>
                <th className={TH}>Una tantum</th>
                <th className={TH}>Gestione</th>
                <th className={TH}>Messo da parte</th>
                {compareLabel !== null && <th className={TH}>{compareLabel}</th>}
              </tr>
            </thead>
            <tbody>
              {months.map((m, i) => {
                const t = values[i] ?? null
                const c = cmpAt(i)
                if (!t && !c) return null
                return (
                  <tr key={m} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-2 py-1.5">{monthName(m)}</td>
                    <td className={TD}>{cell(t, (x) => x.income)}</td>
                    <td className={TD}>{cell(t, (x) => x.spend)}</td>
                    <td className={TD}>{cell(t, (x) => x.oneoff)}</td>
                    <td className={`${TD} text-violet-700 dark:text-violet-300`}>{cell(t, (x) => x.adjust)}</td>
                    <td className={`${TD} font-medium`}>{cell(t, keptOf)}</td>
                    {compareLabel !== null && <td className={TD}>{cell(c, keptOf)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </section>
      <section aria-label="Tabella categorie">
        <SectionTitle>Per categoria</SectionTitle>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className={TH_LEFT}>Categoria</th>
                <th className={TH_LEFT}>Tipo</th>
                <th className={TH}>{label}</th>
                <th className={TH}>Budget</th>
                <th className={TH}>Sforato</th>
                {compareLabel !== null && <th className={TH}>{compareLabel}</th>}
              </tr>
            </thead>
            <tbody>
              {kinds.flatMap(([kind, list]) =>
                list.map((r) => (
                  <tr
                    key={`${kind}:${r.category}`}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800"
                  >
                    <td className="px-2 py-1.5">
                      {kind === 'entrata' ? (
                        <CategoryName name={r.category} />
                      ) : (
                        <button
                          type="button"
                          className="-my-1.5 min-h-10 text-left underline decoration-slate-300 underline-offset-2 dark:decoration-slate-600"
                          onClick={() => onOpen(r.category)}
                          aria-label={`Budget di ${r.category}`}
                        >
                          <CategoryName name={r.category} />
                        </button>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-slate-500 dark:text-slate-400">{kind}</td>
                    <td className={TD}>{euro(r.value)}</td>
                    <td className={TD}>
                      {r.budget === null ? 'senza budget' : euro(r.budget)}
                      {budgetMonthsLabel(r, multiYear) && (
                        <span className="text-slate-500 dark:text-slate-400"> ({budgetMonthsLabel(r, multiYear)})</span>
                      )}
                      {flags.get(r.category)?.dashboard && (
                        <span className="text-slate-500 dark:text-slate-400"> · dashboard</span>
                      )}
                      {flags.get(r.category)?.conflict && (
                        <span className="font-semibold text-orange-700 dark:text-orange-400"> ⚠ conflitto</span>
                      )}
                    </td>
                    <td className={TD}>{r.over > 0 ? `▲ ${euro(r.over)}` : ''}</td>
                    {compareLabel !== null && <td className={TD}>{r.compare === null ? '—' : euro(r.compare)}</td>}
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </Card>
      </section>
    </>
  )
}
