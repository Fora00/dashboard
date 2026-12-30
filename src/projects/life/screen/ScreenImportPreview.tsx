import { addDays } from '../../../lib/dates'
import { weekKey } from '../model'
import { screenDuration, screenStats, type ScreenImportPlan } from '../model/screenDays'

// The preview of a measured screen time import in the import hub (/import):
// which days are new / changed / unchanged, and the newest week the link
// carries (Mac · iPhone · night · Claude Code, totals). Planning and writing
// stay with the hub (importKinds.ts).

const dm = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

export function ScreenImportPreview({ plan }: { plan: ScreenImportPlan }) {
  const last = plan.days[plan.days.length - 1]
  const monday = last ? weekKey(new Date(`${last.date}T12:00:00`)) : null
  const week = new Map(
    plan.days.filter((d) => monday && d.date >= monday && d.date <= addDays(monday, 6)).map((d) => [d.date, d.data]),
  )
  const s = screenStats(week)
  const first = plan.days[0]
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-slate-800 dark:text-slate-100" data-testid="screen-import-summary">
        {first && last ? `${dm(first.date)} → ${dm(last.date)}: ` : ''}
        {plan.added.length} nuovi, {plan.changed.length} aggiornati, {plan.unchanged} invariati
      </p>
      {plan.changed.length > 0 && (
        <p className="text-xs text-slate-600 dark:text-slate-300">Aggiornati: {plan.changed.map(dm).join(', ')}</p>
      )}
      {plan.kept.length > 0 && (
        <p className="text-xs text-slate-600 dark:text-slate-300" data-testid="screen-import-kept">
          Saltati, nel link sono a metà e qui ci sono interi: {plan.kept.map(dm).join(', ')}
        </p>
      )}
      {monday && s.days > 0 && (
        <p className="text-xs text-slate-600 dark:text-slate-300" data-testid="screen-import-week">
          Settimana dal {dm(monday)} ({s.days} {s.days === 1 ? 'giorno' : 'giorni'}): Mac {screenDuration(s.total.mac)}{' '}
          · iPhone {screenDuration(s.total.iphone)}
          {s.total.ipad ? ` · iPad ${screenDuration(s.total.ipad)}` : ''} · notte {screenDuration(s.total.night)} ·
          Claude Code {screenDuration(s.total.claude)}, {s.total.messages} messaggi
        </p>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Tempo schermo misurato dal Mac (Mac, iPhone, notte, sessioni Claude Code), solo durate e nomi di app. I giorni
        che il link non porta restano come sono.
      </p>
    </div>
  )
}
