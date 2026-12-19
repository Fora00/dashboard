import { useState } from 'react'
import type { MoneyBudget } from '../../lib/db'
import { Button } from '../../components/Button'
import { TEXTAREA } from '../../components/field'
import { budgetsCsv } from './moneyBudgets'

/**
 * "Copia budget per ~/life": the dashboard rules as plain CSV on the
 * clipboard, for `npm run sync:budgets` (reads pbpaste) to write into
 * ~/life/money/data/budgets-dashboard.csv. Nothing goes to the cloud. Without
 * a clipboard the text shows in a box to copy by hand.
 */
export function CopyBudgets({ rules }: { rules: MoneyBudget[] }) {
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState<string | null>(null)
  async function copy() {
    const text = budgetsCsv(rules)
    try {
      if (!navigator.clipboard) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
      setFallback(null)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setFallback(text)
    }
  }
  return (
    <section aria-label="Budget per ~/life" className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" onClick={() => void copy()}>
          Copia budget per ~/life
        </Button>
        <span className="text-xs text-slate-500 dark:text-slate-400" role="status">
          {copied ? 'Copiato: ora npm run sync:budgets sul Mac.' : `${rules.length} budget dashboard`}
        </span>
      </div>
      {fallback !== null && (
        <textarea
          readOnly
          aria-label="Budget in CSV"
          className={`${TEXTAREA} h-32 font-mono text-xs`}
          value={fallback}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </section>
  )
}
