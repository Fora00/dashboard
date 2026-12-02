import type { DayFocusImportPlan, FocusLinePlan } from './dayFocusPlan'

// The preview of an "Oggi" link (day, lines, chores), shared by /life/oggi
// (LifeToday.tsx) and the import hub (/import). Renders only: planning and
// writing stay with the page. Saving appends, so a line already on the day is
// shown as skipped, never as a replacement.

const SECTION_LABEL: Record<FocusLinePlan['section'], string | null> = {
  focus: null,
  urgent: 'Urgenze',
  late: 'In ritardo',
}

export function DayFocusImportPreview({ plan }: { plan: DayFocusImportPlan }) {
  const adds = plan.lines.filter((l) => l.status === 'add').length
  return (
    <>
      <p className="text-sm font-medium" data-testid="oggi-import-summary">
        {plan.day}
        {plan.lines.length > 0 && `: ${adds} ${adds === 1 ? 'riga nuova' : 'righe nuove'}`}
      </p>
      {plan.lines.length > 0 && (
        <ul className="space-y-2">
          {plan.lines.map((l, i) => {
            const label = SECTION_LABEL[l.section]
            return (
              <li
                key={i}
                className={`flex min-h-10 flex-wrap items-center gap-x-3 rounded-xl border px-4 py-2 text-base ${
                  l.status === 'add'
                    ? 'border-amber-300/70 dark:border-amber-400/30'
                    : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                }`}
                data-testid="oggi-import-line"
              >
                <span className="min-w-0 break-words">{l.title}</span>
                {label && (
                  <span
                    className={`text-xs font-semibold ${l.section === 'urgent' ? 'text-rose-700 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}
                  >
                    {label}
                  </span>
                )}
                {l.status !== 'add' && (
                  <span className="ml-auto text-xs">{l.status === 'present' ? 'già presente' : 'niente posto'}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {plan.chores && (
        <div className="space-y-1 text-sm">
          <p>🏠 Casa: {plan.chores.length} faccende</p>
          <ul className="space-y-1 text-slate-600 dark:text-slate-300">
            {plan.chores.map((c) => (
              <li key={c.name}>
                {c.done ? '✓' : '○'} {c.name}
                {c.repeat ? ` · 🔁 ${c.count}×` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      {plan.lines.length > 0 && plan.existing > 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {plan.existing === 1
            ? 'Si aggiunge alla riga già presente per questo giorno: non viene sostituita.'
            : `Si aggiunge alle ${plan.existing} righe già presenti per questo giorno: nessuna viene sostituita.`}
        </p>
      )}
    </>
  )
}
