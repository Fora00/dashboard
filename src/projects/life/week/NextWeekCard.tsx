import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '../../../lib/db'
import { addFocus, removeFocus, startQuickWeek } from '../../../lib/lifeSync'
import { runSafe } from '../../../lib/runSafe'
import { useUndoSnackbar } from '../../../lib/useUndoSnackbar'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Snackbar } from '../../../components/Snackbar'
import { LIFE_CAPS, addDays, parseDayKey } from '../model'
import { weekRangeIt } from '../timeline/timeline'
import { AddLine } from './AddLine'
import { addFocusLine } from './addFocusLine'
import { CarryFocus } from './CarryFocus'

/**
 * On Saturday and Sunday: prepare next week from the phone (RV11). "Prepara"
 * makes the week (startQuickWeek: rules, questions and mini habit of the latest
 * plan); then its focus, with the unfinished lines to bring over. A plan
 * imported later keeps the lines typed here.
 */
export function NextWeekCard({ today, week }: { today: string; week: string }) {
  const next = addDays(week, 7)
  const dow = parseDayKey(today).getDay()
  const weekend = dow === 6 || dow === 0
  const [open, setOpen] = useState(false)
  const row = useLiveQuery(() => db.lifeWeeks.get(next).then((w) => w ?? null), [next])
  const { pending, trigger, confirmUndo } = useUndoSnackbar()
  if (!weekend || row === undefined) return null
  const focus = row?.plan.focus ?? []

  const prepare = async () => {
    if (!row) await startQuickWeek(next)
    setOpen(true)
  }

  return (
    <Card className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">La settimana prossima</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {weekRangeIt(next)} · {row ? `${focus.length}/${LIFE_CAPS.focus} focus` : 'da preparare'}
          </p>
        </div>
        {open && row ? (
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Chiudi
          </Button>
        ) : (
          <Button
            variant={row ? 'ghost' : 'primary'}
            onClick={() => void runSafe(prepare, 'Salvataggio non riuscito')()}
          >
            {row ? 'Apri' : 'Prepara'}
          </Button>
        )}
      </div>
      {open && row && (
        <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
          <h3 className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-200">⭐ Focus</h3>
          <ul className="space-y-1">
            {focus.map((f) => (
              <li key={f.id} className="flex min-h-11 items-center gap-2">
                <span className="min-w-0 flex-1 break-words">{f.title}</span>
                <button
                  type="button"
                  aria-label={`Togli dalla settimana prossima: ${f.title}`}
                  onClick={() =>
                    void runSafe(async () => {
                      await removeFocus(next, f.id)
                      trigger('Focus tolto', async () => {
                        await addFocus(next, f.title)
                      })
                    }, 'Salvataggio non riuscito')()
                  }
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          {focus.length < LIFE_CAPS.focus && (
            <div className="mt-2">
              <AddLine
                onAdd={(t) => addFocusLine(next, t)}
                placeholder="Aggiungi focus settimanale"
                maxLength={LIFE_CAPS.focusTitle}
              />
            </div>
          )}
          <CarryFocus week={next} focus={focus} />
          <Link
            to={`/life/edit?week=${next}`}
            className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-2"
          >
            Regole, domande, attività e check-in
          </Link>
        </div>
      )}
      {pending && <Snackbar label={pending.label} onUndo={confirmUndo} />}
    </Card>
  )
}
