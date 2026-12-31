import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { FOCUS_RING } from '../../components/focus'
import { BackLink, PageHeader } from '../../components/PageHeader'
import { MUTED } from '../../components/text'
import { confirm } from '../../lib/confirm'
import { deleteManualCard, saveManualCard, type ManualForm as Form } from '../../lib/cucinaManualSync'
import { db } from '../../lib/db'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { mayDiscard } from './discard'
import { foodById } from './foods'
import { backTo, useBack } from '../../lib/listState'
import { manualCategory } from './manual'
import { ManualForm } from './ManualForm'

// One card of the Manuale: /cucina/manuale/:id (CU21).

const LIST = '/cucina/manuale'

export function SchedaManuale() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const guest = useGuestViewer()
  /** What the form opened with; null = reading. */
  const [editing, setEditing] = useState<Form | null>(null)
  const [changed, setChanged] = useState(false)
  const back = useBack({ to: LIST, label: 'Manuale' })
  const card = useLiveQuery(async () => (await db.cucinaManual.get(id)) ?? null, [id])
  if (card === undefined) return null
  if (guest || !card) {
    return (
      <div>
        <BackLink to={LIST}>Manuale</BackLink>
        <p className="text-sm">Scheda non trovata.</p>
      </div>
    )
  }

  const category = manualCategory(card.category)
  const food = card.foodId ? foodById(card.foodId) : undefined

  async function remove(title: string) {
    if (!(await confirm({ title: `Eliminare ${title}?`, confirmLabel: 'Elimina', danger: true }))) return
    await deleteManualCard(id)
    await navigate(LIST, { replace: true })
  }

  async function stopEditing(): Promise<boolean> {
    if (!(await mayDiscard(changed))) return false
    setEditing(null)
    setChanged(false)
    return true
  }
  async function leave() {
    if (!(await stopEditing())) return
    if (back.onClick) back.onClick()
    else await navigate(back.to)
  }

  return (
    <div>
      <PageHeader
        emoji={food?.emoji ?? category.emoji}
        title={card.title}
        subtitle={category.label}
        back={editing ? { ...back, onClick: () => void leave() } : back}
      />
      {editing ? (
        <ManualForm
          initial={editing}
          onCancel={() => void stopEditing()}
          onChanged={() => setChanged(true)}
          onSave={async (form) => {
            await saveManualCard(id, editing, form)
            setEditing(null)
            setChanged(false)
          }}
        />
      ) : (
        <>
          <Card className="mb-3">
            {card.body ? (
              <p className="whitespace-pre-line break-words" data-testid="manual-body">
                {card.body}
              </p>
            ) : (
              <p className={MUTED}>Ancora da scrivere.</p>
            )}
          </Card>
          {food && (
            <Link
              to={`/cucina/glossario/${food.id}`}
              state={backTo(card.title)}
              className={`mb-3 inline-flex min-h-10 items-center rounded-lg px-1 text-sm text-emerald-700 underline dark:text-emerald-300 ${FOCUS_RING}`}
            >
              {food.emoji} {food.name} in Alimenti
            </Link>
          )}
          <div className="flex gap-2">
            <Button
              onClick={() =>
                setEditing({ title: card.title, category: card.category, body: card.body, foodId: card.foodId })
              }
            >
              Modifica
            </Button>
            <Button variant="danger" className="ml-auto" onClick={() => void remove(card.title)}>
              Elimina
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
