import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeWeek } from '../../../lib/db'
import { useMonthLead } from './useMonthLead'
import { Card } from '../../../components/Card'
import { ATTENTION_COLOR, ATTENTION_KEYS, ATTENTION_SHORT, attentionBars, attentionLabel, weekEngines } from '../model'

/** '2026-12-07' → '7/12'. */
function weekLabel(week: string): string {
  return `${Number(week.slice(8, 10))}/${Number(week.slice(5, 7))}`
}

/**
 * "Attenzione": the last 8 weeks, one stacked bar per week (a share per
 * engine, Me and System), the month's lead outlined, and this week's lens.
 * Dexie only; numbers come from the week plans' `engines`, and for weeks
 * without them (past weeks have no plan) from the engine history's `work`
 * (lifeEngineWeeks, EA1b): see the precedence in model/attentionView.ts.
 */
export function AttentionCard({
  weeks,
  month,
  currentWeek,
}: {
  weeks: readonly LifeWeek[]
  month: string
  currentWeek: string
}) {
  const lead = useMonthLead(month)
  const history = useLiveQuery(() => db.lifeEngineWeeks.where('id').belowOrEqual(currentWeek).toArray(), [currentWeek])
  const bars = attentionBars(
    weeks.filter((w) => w.week <= currentWeek),
    8,
    history ?? [],
  )
  if (bars.length === 0) return null
  const lensWeek = weeks.find((w) => w.week === currentWeek)
  const engines = weekEngines(lensWeek)
  const lens = engines?.lens ?? null
  const used = new Set(bars.flatMap((b) => b.segments.map((s) => s.key)))
  return (
    <Card className="space-y-3" aria-label="Attenzione">
      <div>
        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Attenzione</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dove vanno le ultime settimane, per engine
          {lead ? ` (lead del mese: ${attentionLabel(lead)}, evidenziato)` : ''}.
        </p>
      </div>
      <ul className="space-y-1.5">
        {bars.map((b) => (
          <li
            key={b.week}
            className="flex items-center gap-2"
            data-testid={`attention-${b.week}`}
            data-source={b.source ?? 'none'}
          >
            <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {weekLabel(b.week)}
            </span>
            <div
              role="img"
              aria-label={
                b.hasEngines ? b.segments.map((s) => `${attentionLabel(s.key)} ${s.share}%`).join(', ') : 'nessun dato'
              }
              className="flex h-5 min-w-0 flex-1 overflow-hidden rounded bg-slate-200 dark:bg-slate-700"
            >
              {b.segments.map((s) => (
                <span
                  key={s.key}
                  style={{ width: `${s.width}%` }}
                  className={`${ATTENTION_COLOR[s.key]} ${
                    lead === s.key ? 'ring-2 ring-inset ring-slate-900 dark:ring-white' : ''
                  }`}
                />
              ))}
              {!b.hasEngines && (
                <span className="flex-1 text-center text-[11px] leading-5 text-slate-500 dark:text-slate-400">—</span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <ul
        className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300"
        aria-label="Legenda"
      >
        {ATTENTION_KEYS.filter((k) => used.has(k)).map((k) => (
          <li key={k} className="flex items-center gap-1">
            <span className={`inline-block size-2.5 rounded-sm ${ATTENTION_COLOR[k]}`} />
            {ATTENTION_SHORT[k]}
          </li>
        ))}
      </ul>
      {lens && (
        <p className="text-sm text-slate-700 dark:text-slate-200" data-testid="attention-lens">
          Lente di questa settimana: <span className="font-medium">{attentionLabel(lens)}</span>
          {engines?.lensNote ? <span className="text-slate-500 dark:text-slate-400"> — {engines.lensNote}</span> : null}
        </p>
      )}
    </Card>
  )
}
