import type { Dispatch } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Habit, HabitDayState } from '../../lib/db'
import { isAutomaticOn } from './habitAutomatic'
import { Button } from '../../components/Button'
import { Sheet } from '../../components/Sheet'
import { addExtraTap, setArchived, setDayState, setSlipCount } from '../../lib/habitSync'
import { runSafe } from '../../lib/runSafe'
import { HabitLevelChoices } from './HabitLevelChoices'
import { extraTapLabel } from './habitLevelOptions'
import { HabitQuickSheet } from './HabitQuickSheet'
import { habitPath } from './habitRoute'
import { NO_SHEET, type HabitSheet, type HabitSheetAction } from './useHabitSheets'
import type { HabitDaysData } from './habitDaysData'
import { habitStats, restWarnings, shiftDayKey } from './habitStats'
import { MISS_REASONS, NEG_OVERSHOOT_ICON, REST_REASONS, STATE_ICON, slipLimit } from './habitStates'

const noStates = new Map<string, HabitDayState>()

interface Props {
  data: HabitDaysData
  today: string
  sheet: HabitSheet
  dispatch: Dispatch<HabitSheetAction>
}

/** The Habits sheets (slip, today's state with its reason, reset, the small
 *  detail sheet), shared by the Habits page and Life: all open in place. The
 *  full detail is the page /habits/:id (HabitPage), linked from the sheets. */
export function HabitSheets({ data, today, sheet, dispatch }: Props) {
  const find = (kind: HabitSheet['kind']) =>
    sheet.kind === kind && sheet.kind !== 'none' ? (data.habits.find((h) => h.id === sheet.id) ?? null) : null
  // An automatic habit (habitAutomatic.ts) has no hand sheets today: slip, pick and reset never open for it.
  const hand = (h: Habit | null) => (h && isAutomaticOn(h, today) ? null : h)
  const openHabit = find('detail')
  const slipHabit = hand(find('slip'))
  const pickHabit = hand(find('pick'))
  const resetHabit = hand(find('reset'))
  const reasonFor = sheet.kind === 'pick' ? sheet.reasonFor : null
  const close = () => dispatch(NO_SHEET)
  const navigate = useNavigate()
  const location = useLocation()
  const openPage = (id: string) =>
    navigate(habitPath(id), { state: { from: `${location.pathname}${location.search}` } })
  const save = runSafe(setDayState, 'Salvataggio non riuscito')
  const statesOf = (id: string) => data.states.get(id) ?? noStates
  const slipsToday = (id: string) => data.slips.get(id)?.get(today) ?? 0

  return (
    <>
      <Sheet open={slipHabit !== null} onClose={close} title={slipHabit ? `${slipHabit.emoji} ${slipHabit.name}` : ''}>
        {slipHabit && (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">
              Uno scivolone è un dato, non un verdetto. L’obiettivo è mai due di fila.
            </p>
            {slipHabit.anchor && <p className="text-sm text-slate-500">Invece: {slipHabit.anchor}</p>}
            {(slipHabit.grace ?? 0) > 0 &&
              (() => {
                const st = habitStats(slipHabit, statesOf(slipHabit.id), today)
                const left = Math.max(0, st.grace - st.graceUsedWeek)
                return (
                  <p className="rounded-lg bg-amber-300/15 p-2 text-sm text-amber-800 dark:text-amber-200">
                    {left > 0
                      ? `Tolleranza rimasta questa settimana: ${left} su ${st.grace}. Questo scivolone ne usa uno e non spezza la serie.`
                      : `Tolleranza finita questa settimana (${st.grace} usati). Questo scivolone conta e spezza la serie.`}
                  </p>
                )
              })()}
            {slipHabit.floor && (
              <Button
                className="w-full"
                onClick={() => {
                  void save(slipHabit.id, today, 'floor')
                  close()
                }}
              >
                🌱 Nel mio limite: {slipHabit.floor}
              </Button>
            )}
            <p className="text-sm text-slate-500">O, se l’ho superato, cos’è stato?</p>
            <div className="grid grid-cols-2 gap-2">
              {MISS_REASONS.map(([reason, label]) => (
                <Button
                  key={reason}
                  variant="ghost"
                  onClick={() => {
                    void save(slipHabit.id, today, 'fail', reason)
                    close()
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                void save(slipHabit.id, today, 'fail', '')
                close()
              }}
            >
              Nessun motivo
            </Button>
          </div>
        )}
      </Sheet>

      <HabitQuickSheet habit={openHabit} data={data} today={today} onClose={close} />

      <Sheet
        open={resetHabit !== null}
        onClose={close}
        title={resetHabit ? `${resetHabit.emoji} ${resetHabit.name}` : ''}
      >
        {resetHabit && (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">
              Un vuoto dice qualcosa dell’impostazione, non di te. Cosa si è messo in mezzo? Un tocco: serve solo per la
              domenica.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {MISS_REASONS.map(([reason, label]) => (
                <Button
                  key={reason}
                  variant="ghost"
                  onClick={() => {
                    void save(resetHabit.id, shiftDayKey(today, -1), 'fail', reason)
                    close()
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
            <p className="text-sm text-slate-500">
              È il test di Spock: fatti, non colpe. Ora sistema l’impostazione entro dieci minuti:
            </p>
            <Button className="w-full" onClick={() => openPage(resetHabit.id)}>
              Sposta l’ancora o riduci il minimo
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                close()
                void runSafe(setArchived, 'Archiviazione non riuscita')(resetHabit, true)
              }}
            >
              🗄 Archivia questa abitudine
            </Button>
          </div>
        )}
      </Sheet>

      <Sheet open={pickHabit !== null} onClose={close} title={pickHabit ? `${pickHabit.emoji} ${pickHabit.name}` : ''}>
        {pickHabit && (
          <div className="space-y-3">
            {pickHabit.direction === 'avoid' &&
              slipsToday(pickHabit.id) >= (pickHabit.graceScope === 'day' ? slipLimit(pickHabit) : 1) && (
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() =>
                    void runSafe(setSlipCount, 'Salvataggio non riuscito')(
                      pickHabit.id,
                      today,
                      slipsToday(pickHabit.id) + 1,
                    )
                  }
                >
                  {NEG_OVERSHOOT_ICON} {slipsToday(pickHabit.id)}/{slipLimit(pickHabit)}
                </Button>
              )}
            {pickHabit.direction === 'avoid' && pickHabit.graceScope === 'day' && slipsToday(pickHabit.id) > 0 && (
              <Button
                className="w-full"
                onClick={() => {
                  void runSafe(setSlipCount, 'Salvataggio non riuscito')(
                    pickHabit.id,
                    today,
                    slipsToday(pickHabit.id) - 1,
                  )
                  close()
                }}
              >
                ↩ Annulla uno scivolone
              </Button>
            )}
            {reasonFor === null ? (
              <>
                <HabitLevelChoices
                  habit={pickHabit}
                  day={today}
                  state={statesOf(pickHabit.id).get(today)}
                  dayChecks={data.checks.filter((c) => c.habitId === pickHabit.id && c.day === today)}
                  weekDone={habitStats(pickHabit, statesOf(pickHabit.id), today).week.done}
                  onDone={close}
                />
                <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                  {(
                    [
                      ['skip', STATE_ICON.skip, 'Riposo'],
                      ['fail', STATE_ICON.fail, pickHabit.direction === 'avoid' ? 'Scivolone' : 'Saltato'],
                    ] as const
                  ).map(([state, icon, label]) => (
                    <Button
                      key={state}
                      variant="ghost"
                      className="flex-1 aria-pressed:ring-2 aria-pressed:ring-slate-400"
                      aria-pressed={statesOf(pickHabit.id).get(today) === state}
                      onClick={() => dispatch({ kind: 'reason', reasonFor: state })}
                    >
                      {icon} {label}
                    </Button>
                  ))}
                  {(() => {
                    // Every habit to do (owner 2026-12-07): once the day is done, ⚡ +1 adds one more, past it = Over.
                    const n = data.counts.get(pickHabit.id)?.get(today) ?? 0
                    const label = extraTapLabel(pickHabit, n)
                    if (label === null) return null
                    return (
                      <Button
                        variant="ghost"
                        className="flex-1"
                        aria-label={`Un tocco in più (${n}/${pickHabit.perDay ?? 1})`}
                        onClick={() =>
                          void runSafe(addExtraTap, 'Salvataggio non riuscito')(pickHabit.id, today, n + 1)
                        }
                      >
                        {label}
                      </Button>
                    )
                  })()}
                </div>
              </>
            ) : (
              <>
                {reasonFor === 'skip' &&
                  restWarnings(
                    habitStats(pickHabit, statesOf(pickHabit.id), today),
                    statesOf(pickHabit.id).get(today) === 'skip',
                  ).map((w) => (
                    <p key={w} className="rounded-lg bg-amber-300/15 p-2 text-sm text-amber-800 dark:text-amber-200">
                      {w}
                    </p>
                  ))}
                {reasonFor === 'skip' && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      void save(pickHabit.id, today, 'floor')
                      close()
                    }}
                  >
                    🌱 Fai il minimo invece
                  </Button>
                )}
                <p className="text-sm text-slate-500">
                  {reasonFor === 'skip'
                    ? 'Un giorno di riposo va bene. Com’era?'
                    : 'Un problema di sistema, non un difetto. Cosa è andato storto?'}{' '}
                  Un tocco.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(reasonFor === 'skip' ? REST_REASONS : MISS_REASONS).map(([reason, label]) => (
                    <Button
                      key={reason}
                      variant="ghost"
                      className="aria-pressed:ring-2 aria-pressed:ring-slate-400"
                      aria-pressed={
                        statesOf(pickHabit.id).get(today) === reasonFor &&
                        data.notes.get(pickHabit.id)?.get(today) === reason
                      }
                      onClick={() => {
                        void save(pickHabit.id, today, reasonFor, reason)
                        close()
                      }}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    void save(pickHabit.id, today, reasonFor, '')
                    close()
                  }}
                >
                  Nessun motivo
                </Button>
              </>
            )}
            {reasonFor === null && statesOf(pickHabit.id).get(today) !== undefined && (
              <div className="flex justify-center">
                <button
                  type="button"
                  className="min-h-10 px-3 text-sm text-rose-600 underline-offset-2 hover:underline dark:text-rose-400"
                  onClick={() => {
                    void save(pickHabit.id, today, null)
                    close()
                  }}
                >
                  Cancella oggi
                </button>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </>
  )
}
