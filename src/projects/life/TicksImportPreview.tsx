import type { TicksPlan } from './model/ticks'

// The preview of the ticks made in Things (import hub, kind `ticks`): the week's
// ⭐ and the Oggi lines that will be ticked or cancelled. Renders only: planning and
// writing stay with the hub (importKinds.ts).

const dm = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

export function TicksImportPreview({ plan }: { plan: TicksPlan }) {
  const n = plan.upserts.length
  const s = plan.stars.length
  const parts = [
    ...(s > 0 ? [`${s} ⭐ della settimana`] : []),
    ...(n > 0 || s === 0 ? [`${n} ${n === 1 ? 'riga' : 'righe'} di Oggi`] : []),
  ]
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium" data-testid="ticks-import-summary">
        Da chiudere: {parts.join(' e ')}
      </p>
      <ul className="space-y-1 text-slate-600 dark:text-slate-300">
        {plan.stars.map(({ title, entry }) => (
          <li key={entry.id} className="break-words" data-testid="ticks-import-line">
            {entry.value.cancelled ? '✕' : '✓'} ⭐ {title}{' '}
            <span className="text-xs">(settimana del {dm(entry.week)})</span>
          </li>
        ))}
        {plan.upserts.map((r) => (
          <li key={r.id} className="break-words" data-testid="ticks-import-line">
            {r.cancelled ? '✕' : '✓'} {r.title} <span className="text-xs">({dm(r.day)})</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Chiuse in Things. Tocca solo quelle ancora aperte: non ne aggiunge e non toglie spunte.
        {plan.skipped > 0 && ` Già a posto o cambiate: ${plan.skipped}.`}
      </p>
    </div>
  )
}
