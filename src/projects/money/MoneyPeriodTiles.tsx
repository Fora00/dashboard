import { Stat } from '../../components/Stat'
import { goalProgress, pctText, type YearGoal } from './moneyGoals'
import { euro, keptOf, outOf, pctChange, type Totals } from './moneyStats'

// Totals of the period views (MoneyPeriods.tsx).

function vs(now: number, before: number | undefined, compareLabel: string | null): string | undefined {
  if (before === undefined || compareLabel === null) return undefined
  const p = pctChange(now, before)
  return `${compareLabel}: ${euro(before)}${p ? ` (${p})` : ''}`
}

export function Tiles({
  t,
  ct,
  compareLabel,
  goal,
}: {
  t: Totals
  ct: Totals | null
  compareLabel: string | null
  goal: YearGoal | null
}) {
  const kept = keptOf(t)
  const rate = t.income > 0 ? Math.round((kept / t.income) * 100) : null
  return (
    <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3 lg:grid-cols-5">
      <Stat label="entrate" value={euro(t.income)} sub={vs(t.income, ct?.income, compareLabel)} />
      <Stat label="uscite" value={euro(outOf(t))} sub={vs(outOf(t), ct ? outOf(ct) : undefined, compareLabel)} />
      <Stat
        label={`messo da parte${rate !== null ? ` · ${rate}%` : ''}`}
        value={euro(kept)}
        sub={vs(kept, ct ? keptOf(ct) : undefined, compareLabel)}
      >
        {goal && <GoalBar t={t} goal={goal} />}
      </Stat>
      <Stat label="uscite senza una tantum" value={euro(t.spend)} sub={vs(t.spend, ct?.spend, compareLabel)} />
      <Stat label="una tantum" value={euro(t.oneoff)} sub={vs(t.oneoff, ct?.oneoff, compareLabel)} />
    </div>
  )
}

/**
 * MO13, under "messo da parte": the goal as text (▲ reached / ▼ still missing,
 * so colour is never the only signal) and a thin bar of kept against target.
 */
function GoalBar({ t, goal }: { t: Totals; goal: YearGoal }) {
  const g = goalProgress(t, goal.rateBp)
  const share = g.target > 0 ? Math.max(0, Math.min(1, g.kept / g.target)) : g.reached ? 1 : 0
  return (
    <div className="mt-1" data-testid="money-goal-tile">
      <div className="text-[10px] text-slate-600 dark:text-slate-300">
        obiettivo {pctText(goal.rateBp)}
        {goal.inherited ? ` (dal ${goal.fromYear})` : ''} · {g.reached ? '▲ raggiunto' : `▼ mancano ${euro(g.gap)}`}
      </div>
      <div
        className="mx-auto mt-1 h-1 w-4/5 overflow-hidden rounded-full bg-slate-300 dark:bg-slate-600"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-full ${g.reached ? 'bg-sky-600 dark:bg-sky-400' : 'bg-slate-500 dark:bg-slate-300'}`}
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </div>
    </div>
  )
}
