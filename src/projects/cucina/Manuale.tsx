import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { INPUT } from '../../components/field'
import { FOCUS_RING } from '../../components/focus'
import { MUTED } from '../../components/text'
import { addManualCard } from '../../lib/cucinaManualSync'
import { db } from '../../lib/db'
import { useGuestViewer } from '../../lib/useGuestViewer'
import { CucinaHeader } from './CucinaHeader'
import { mayDiscard } from './discard'
import { foodById } from './foods'
import { CHIP, CHIP_OFF, CHIP_ON } from './glossarioKit'
import { backTo, useListParams, useSearchText } from '../../lib/listState'
import { filterCards, MANUAL_CATEGORIES, manualCategory } from './manual'
import { ManualForm } from './ManualForm'

// /cucina/manuale (CU21): the owner's how-to cards (cleaning, storing, organising), written in the app.
// The owner's data: signed out it is this device's, a signed-in guest sees none of it.
// Search and category live in the URL, so going back from a card finds the list as it was.

export function Manuale() {
  const guest = useGuestViewer()
  const navigate = useNavigate()
  const [params, setParams] = useListParams()
  const [query, setQuery] = useSearchText(params.get('q') ?? '')
  const [adding, setAdding] = useState(false)
  const [changed, setChanged] = useState(false)
  const cards = useLiveQuery(() => db.cucinaManual.toArray(), [])

  if (guest) {
    return (
      <div>
        <CucinaHeader />
        <EmptyState
          emoji="🧽"
          title="Il manuale è personale"
          hint="Alimenti, Cosa ci faccio e Tecniche sono aperti a tutti."
        />
      </div>
    )
  }

  const category = MANUAL_CATEGORIES.find((c) => c.id === params.get('cat'))?.id ?? null
  async function close() {
    if (!(await mayDiscard(changed))) return
    setAdding(false)
    setChanged(false)
  }
  const shown = filterCards(cards ?? [], query, category)
  return (
    <div>
      <CucinaHeader>
        <Button aria-expanded={adding} onClick={() => (adding ? void close() : setAdding(true))}>
          + Nuova
        </Button>
      </CucinaHeader>
      {adding && (
        <ManualForm
          initial={{ title: '', category: category ?? 'pulizia', body: '', foodId: null }}
          onCancel={() => void close()}
          onChanged={() => setChanged(true)}
          onSave={async (form) => {
            const id = await addManualCard(form)
            if (id) await navigate(`/cucina/manuale/${id}`)
          }}
        />
      )}
      {cards?.length === 0 && !adding && (
        <EmptyState
          emoji="🧽"
          title="Manuale vuoto"
          hint="Come pulire, conservare, organizzare: aggiungi la prima scheda con + Nuova."
        />
      )}
      {cards && cards.length > 0 && (
        <>
          <input
            type="search"
            aria-label="Cerca nel manuale"
            placeholder="Cerca nel manuale…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setParams({ q: e.target.value })
            }}
            className={INPUT}
          />
          <div className="mt-2 mb-4 flex flex-wrap gap-2" role="group" aria-label="Categoria">
            {MANUAL_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setParams({ cat: category === c.id ? null : c.id })}
                className={`${CHIP} ${FOCUS_RING} ${category === c.id ? CHIP_ON : CHIP_OFF}`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="text-sm">Nessuna scheda trovata.</p>
          ) : (
            <Card className="!p-0">
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {shown.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/cucina/manuale/${c.id}`}
                      state={backTo('Manuale')}
                      data-testid="manual-card"
                      className={`flex min-h-12 items-center gap-3 px-4 py-2 text-sm ${FOCUS_RING}`}
                    >
                      <span aria-hidden="true" className="text-xl">
                        {(c.foodId && foodById(c.foodId)?.emoji) || manualCategory(c.category).emoji}
                      </span>
                      <span className="min-w-0 flex-1 font-medium break-words">{c.title}</span>
                      <span className={`shrink-0 ${MUTED}`}>{manualCategory(c.category).label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
