import type { TicksPlan } from './model/ticks'

// The preview of the ticks made in Things (import hub, kind `ticks`): the Oggi
// lines that will be ticked or cancelled, by day. Renders only: planning and
// writing stay with the hub (importKinds.ts).

const dm = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

export function TicksImportPreview({ plan }: { plan: TicksPlan }) {
  const n = plan.upserts.length
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium" data-testid="ticks-import-summary">
        {n} {n === 1 ? 'riga di Oggi da chiudere' : 'righe di Oggi da chiudere'}
      </p>
      <ul className="space-y-1 text-slate-600 dark:text-slate-300">
        {plan.upserts.map((r) => (
          <li key={r.id} className="break-words" data-testid="ticks-import-line">
            {r.cancelled ? '✕' : '✓'} {r.title} <span className="text-xs">({dm(r.day)})</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Chiuse in Things. Tocca solo righe ancora aperte: non ne aggiunge e non toglie spunte.
        {plan.skipped > 0 && ` Già a posto o cambiate: ${plan.skipped}.`}
      </p>
    </div>
  )
}
