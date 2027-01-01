import { SectionTitle } from '../../../components/SectionTitle'
import { INPUT } from '../../../components/field'
import { LIFE_CAPS } from '../model'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { newId, removeAt, removeBtnClass, updateAt, type CheckinRow } from './rows'

export function CheckinsSection({
  checkins,
  setCheckins,
}: {
  checkins: CheckinRow[]
  setCheckins: (v: CheckinRow[]) => void
}) {
  return (
    <section className="mb-6">
      <SectionTitle>Check-ins</SectionTitle>
      <Card className="space-y-2">
        {checkins.map((c, i) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <input
              type="date"
              value={c.date}
              onChange={(e) => setCheckins(updateAt(checkins, i, { date: e.target.value }))}
              aria-label="Data del check-in"
              className={`${INPUT} w-40`}
            />
            <input
              value={c.label}
              onChange={(e) => setCheckins(updateAt(checkins, i, { label: e.target.value }))}
              maxLength={LIFE_CAPS.checkinLabel}
              placeholder="Etichetta…"
              aria-label="Etichetta del check-in"
              className={`${INPUT} order-last flex-1 basis-full sm:order-none sm:basis-0`}
            />
            <button
              type="button"
              onClick={() => setCheckins(removeAt(checkins, i))}
              aria-label="Rimuovi check-in"
              className={removeBtnClass}
            >
              ✕
            </button>
          </div>
        ))}
        {checkins.length < LIFE_CAPS.checkins && (
          <Button variant="ghost" onClick={() => setCheckins([...checkins, { id: newId(), date: '', label: '' }])}>
            + Aggiungi check-in
          </Button>
        )}
      </Card>
    </section>
  )
}
