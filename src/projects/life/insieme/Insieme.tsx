import { useLiveQuery } from 'dexie-react-hooks'
import { useToday } from '../../../lib/useToday'
import { Card } from '../../../components/Card'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { MIN_SIDE } from './insiemeData'
import { INSIEME_DAYS, loadInsieme } from './loadInsieme'

// OF8 "Insieme": what goes together in the last 90 days, from this device's data only.
export function Insieme() {
  const today = useToday()
  const data = useLiveQuery(() => loadInsieme(today), [today])
  return (
    <div>
      <PageHeader
        emoji="🔗"
        title="Insieme"
        subtitle={`Cosa va insieme nei tuoi dati, ultimi ${INSIEME_DAYS} giorni. Conta i giorni, non dice perché.`}
        back={{ to: '/life/timeline', label: 'Timeline' }}
      />
      <div className="max-w-xl space-y-3">
        {!data ? (
          <SkeletonList rows={4} rowClassName="h-14" />
        ) : data.pairings.length === 0 ? (
          <EmptyState
            emoji="🌱"
            title="Ancora troppo pochi giorni"
            hint={`Servono almeno ${MIN_SIDE} giorni per parte per mostrare un abbinamento (${data.days} giorni registrati finora).`}
          />
        ) : (
          <Card className="space-y-3">
            <ul className="space-y-3">
              {data.pairings.map((p) => {
                const a = Math.round((100 * p.withYes) / p.withN)
                const b = Math.round((100 * p.othersYes) / p.othersN)
                return (
                  <li key={p.text} className="text-sm">
                    <p className="text-slate-800 dark:text-slate-100">{p.text}</p>
                    <div className="mt-1 grid grid-cols-[4rem_1fr_2.5rem] items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>con</span>
                      <span className="h-1.5 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                        <i className="block h-full bg-emerald-500" style={{ width: `${a}%` }} />
                      </span>
                      <span className="text-right">{a}%</span>
                      <span>gli altri</span>
                      <span className="h-1.5 overflow-hidden rounded bg-slate-100 dark:bg-slate-800">
                        <i className="block h-full bg-slate-400" style={{ width: `${b}%` }} />
                      </span>
                      <span className="text-right">{b}%</span>
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {data.days} giorni registrati · solo abbinamenti con almeno {MIN_SIDE} giorni per parte, i 5 con la
              differenza più grande.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}
