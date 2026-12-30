import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { useLateEdit } from '../lateEdit'
import { WeekBody } from './WeekBody'

const SUBTITLES = {
  open: 'La settimana scorsa, fino a martedì: il focus, il check della domenica, il tempo schermo e i check-in accettano ancora risposte. Il resto è in sola lettura.',
  exported: 'La settimana scorsa. Esportata, quindi in sola lettura.',
  closed: 'Sola lettura.',
  reopened:
    'Riaperta a mano: il focus, il check della domenica, il tempo schermo e i check-in accettano risposte. Il resto è in sola lettura.',
} as const

export function PastWeek({
  weekKeyValue,
  onBack,
  backLabel = '← Timeline',
}: {
  weekKeyValue: string
  onBack: () => void
  backLabel?: string
}) {
  const late = useLateEdit(weekKeyValue)
  // A locked week (exported, or past its Tuesday) can be reopened on purpose,
  // for this visit only: a forgotten Sunday check must never be lost.
  const [reopened, setReopened] = useState(false)
  const answerable = late === 'open' || reopened
  const weekRow = useLiveQuery(() => db.lifeWeeks.get(weekKeyValue).then((w) => w ?? null), [weekKeyValue])
  const entries = useLiveQuery(() => db.lifeEntries.where('week').equals(weekKeyValue).toArray(), [weekKeyValue])
  return (
    <div>
      <PageHeader
        emoji="🧭"
        title={`Settimana del ${weekKeyValue}`}
        subtitle={SUBTITLES[late === 'open' || !reopened ? late : 'reopened']}
      >
        {!answerable && (
          <Button variant="ghost" onClick={() => setReopened(true)}>
            Riapri per rispondere
          </Button>
        )}
        <Button variant="ghost" onClick={onBack}>
          {backLabel}
        </Button>
      </PageHeader>
      {weekRow === undefined || entries === undefined ? (
        <SkeletonList rows={4} rowClassName="h-16" />
      ) : !weekRow ? (
        <EmptyState emoji="🧭" title="Settimana non trovata" />
      ) : (
        <WeekBody
          key={weekKeyValue}
          week={weekKeyValue}
          plan={weekRow.plan}
          entries={entries}
          readOnly
          lateEdit={answerable}
        />
      )}
    </div>
  )
}
