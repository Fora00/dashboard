import { useLiveQuery } from 'dexie-react-hooks'
import { INPUT } from '../../components/field'
import { db, type HabitMoneyLimit } from '../../lib/db'
import { ADJUST_CATEGORY } from '../money/moneyStats'
import { MAX_MONEY_CATEGORY_LENGTH, MAX_MONEY_LIMITS, MAX_MONEY_MONTHLY_CENTS } from '../../lib/habitCaps'

/** Cents as the euro amount typed in the field ("" for none). */
const toField = (cents: number | null) => (cents === null ? '' : String(cents / 100))

/** The money list of a measured habit (HabitForm, measure 'money'): 1-3 Soldi
 *  spending categories, each with a monthly limit in euros or "budget" (= the
 *  budget the Soldi page already has for that category and month). The
 *  category field suggests the categories on this device's Soldi page (Dexie
 *  only). Blank rows are dropped on save (habitSync cleanMoneyLimits). 40px targets. */
export function MoneyLimitsEditor({
  value,
  onChange,
}: {
  value: readonly HabitMoneyLimit[]
  onChange: (next: HabitMoneyLimit[]) => void
}) {
  const categories = useLiveQuery(async () => {
    const rows = await db.moneyTotals.toArray()
    return [
      ...new Set(
        rows
          .filter((r) => r.kind !== 'income' && r.kind !== 'pass' && r.category !== ADJUST_CATEGORY)
          .map((r) => r.category),
      ),
    ].sort()
  }, [])
  const rows = value.length ? value : [{ category: '', monthly: null }]
  const patch = (i: number, p: Partial<HabitMoneyLimit>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)))
  return (
    <div className="space-y-2" role="group" aria-label="Limiti spese">
      <datalist id="habit-money-categories">
        {(categories ?? []).map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {rows.map((r, i) => {
        const budget = r.monthly === null
        return (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <input
              value={r.category}
              onChange={(e) => patch(i, { category: e.target.value })}
              maxLength={MAX_MONEY_CATEGORY_LENGTH}
              placeholder="Categoria di Soldi"
              list="habit-money-categories"
              autoComplete="off"
              aria-label={`Categoria ${i + 1}`}
              className={`${INPUT} min-w-0 flex-1 basis-40`}
            />
            <button
              type="button"
              aria-pressed={budget}
              onClick={() => patch(i, { monthly: budget ? 0 : null })}
              className={`min-h-10 shrink-0 rounded-full border px-3 text-xs ${
                budget
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              budget di Soldi
            </button>
            {!budget && (
              <>
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={MAX_MONEY_MONTHLY_CENTS / 100}
                  step="any"
                  value={r.monthly ? toField(r.monthly) : ''}
                  onChange={(e) => patch(i, { monthly: Math.round((Number(e.target.value) || 0) * 100) })}
                  aria-label={`Categoria ${i + 1}: euro al mese`}
                  className={`${INPUT} w-24`}
                />
                <span className="shrink-0">€/mese</span>
              </>
            )}
            <button
              type="button"
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
              aria-label={`Togli categoria ${i + 1}`}
              className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
            >
              ✕
            </button>
          </div>
        )
      })}
      {rows.length < MAX_MONEY_LIMITS && (
        <button
          type="button"
          onClick={() => onChange([...rows, { category: '', monthly: null }])}
          className="min-h-10 text-sm text-slate-500 dark:text-slate-400"
        >
          + Aggiungi categoria
        </button>
      )}
    </div>
  )
}
