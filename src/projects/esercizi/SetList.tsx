import { Link } from 'react-router-dom'
import { FOCUS_RING } from '../../components/focus'
import { PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { SETS } from './sets'

/** The recommended sets (ES8). */
export function SetList() {
  return (
    <div>
      <PageHeader emoji="🤸" title="Set consigliati" subtitle="Sequenze pronte, a casa e senza attrezzi." />
      <ul className="grid gap-3 sm:grid-cols-2">
        {SETS.map((s) => (
          <li key={s.id}>
            <Link
              to={`/esercizi/set/${s.id}`}
              className={`block h-full rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING}`}
            >
              <span className="block text-sm font-semibold">{s.name}</span>
              <span className={`${MUTED} block`}>{s.summary}</span>
              <span className={`${MUTED} block`}>
                Circa {s.minutes} minuti · {s.items.length} esercizi
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className={`${MUTED} mt-6`}>Indicazioni generali: non sostituiscono un istruttore o un fisioterapista.</p>
    </div>
  )
}
