import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { PageHeader } from '../../../components/PageHeader'
import { SkeletonList } from '../../../components/Skeleton'
import { useLateEdit } from '../lateEdit'
import { WeekBody } from './WeekBody'

const SUBTITLES = {
  open: 'La settimana scorsa, fino a martedì: il check della domenica e i check-in accettano ancora risposte. Il resto è in sola lettura.',
  exported: 'La settimana scorsa. Esportata, quindi in sola lettura.',
  closed: 'Sola lettura.',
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
  const weekRow = useLiveQuery(() => db.lifeWeeks.get(weekKeyValue).then((w) => w ?? null), [weekKeyValue])
  const entries = useLiveQuery(() => db.lifeEntries.where('week').equals(weekKeyValue).toArray(), [weekKeyValue])
  return (
    <div>
      <PageHeader emoji="🧭" title={`Settimana del ${weekKeyValue}`} subtitle={SUBTITLES[late]}>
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
          lateEdit={late === 'open'}
        />
      )}
    </div>
  )
}
