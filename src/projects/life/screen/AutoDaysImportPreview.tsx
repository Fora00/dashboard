import { autoDaysTotals, type AutoImportPlan } from '../model/autoDays'

// The preview of an automatic-habits import in the import hub (/import, kind
// `auto-days`, HB-AUTO2): which days are new / changed / unchanged and the
// totals per source the link carries (sessions in Notion by sport, people
// reached in the chats). Counts only. Planning and writing stay with the hub
// (importKinds.ts).

const dm = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`
const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`

export function AutoDaysImportPreview({ plan }: { plan: AutoImportPlan }) {
  const first = plan.days[0]
  const last = plan.days[plan.days.length - 1]
  const t = autoDaysTotals(plan.days)
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-slate-800 dark:text-slate-100" data-testid="auto-days-import-summary">
        {first && last ? `${dm(first.date)} → ${dm(last.date)}: ` : ''}
        {plan.added.length} nuovi, {plan.changed.length} aggiornati, {plan.unchanged} invariati
      </p>
      {plan.changed.length > 0 && (
        <p className="text-xs text-slate-600 dark:text-slate-300">Aggiornati: {plan.changed.map(dm).join(', ')}</p>
      )}
      <ul className="space-y-0.5 text-xs text-slate-600 dark:text-slate-300" data-testid="auto-days-import-totals">
        {t.sessionDays > 0 && (
          <li>
            🧗🏃 Sessioni Notion: {n(t.sessionDays, 'giorno', 'giorni')} · arrampicata {t.climb} · corsa {t.run}
          </li>
        )}
        {t.reachDays > 0 && (
          <li>
            💬 Chat: {n(t.reachDays, 'giorno', 'giorni')} · {n(t.reach, 'persona cercata', 'persone cercate')} in tutto
          </li>
        )}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Solo numeri per giorno, fatti sul Mac: mai nomi né testi. I giorni che il link non porta restano come sono.
      </p>
    </div>
  )
}
