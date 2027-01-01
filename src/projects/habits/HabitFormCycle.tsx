import { DATE, INPUT } from '../../components/field'
import { Button } from '../../components/Button'
import type { HabitKind, HabitVerdict } from '../../lib/db'
import { hasCycleEnd } from '../../lib/habitCaps'
import { ENGINES } from '../../lib/lifeEngines'
import { CYCLE_DAYS } from './habitFormDefaults'
import { ChipRow, Group, Hint, type SectionProps } from './HabitFormParts'
import { shiftDayKey } from './habitStats'
import { MAX_VERSION_NOTE_LENGTH } from './habitVersions'

const VERDICTS: { value: HabitVerdict; label: string }[] = [
  { value: 'up', label: '⬆ su' },
  { value: 'stay', label: '＝ resta' },
  { value: 'down', label: '⬇ giù' },
  { value: 'closed', label: '✕ chiusa' },
]
const KINDS: { value: HabitKind; label: string; hint: string }[] = [
  { value: 'forever', label: '♾ Per sempre', hint: 'una delle 2–3 che voglio davvero per la vita' },
  {
    value: 'experiment',
    label: '🧪 Esperimento',
    hint: 'una prova con una data di fine, chiudibile senza sensi di colpa',
  },
]

const ENGINE_OPTIONS = ENGINES.map((e) => ({ value: e.key, label: e.label }))

/** Engine, forever or experiment, and the cycle's dates (a forever habit has only the start: hasCycleEnd). */
export function CycleSection({ v, set }: SectionProps) {
  const hasEnd = hasCycleEnd(v)
  return (
    <>
      <Group label="Engine">
        <Hint>
          L’unica area di vita che questa abitudine alimenta (obbligatoria). La verifica del mese elenca le abitudini di
          ogni engine.
        </Hint>
        <ChipRow wrap options={ENGINE_OPTIONS} value={v.engine} onPick={(engine) => set('engine', engine)} />
      </Group>

      <Group label="Tipo">
        <ChipRow fit="fill" options={KINDS} value={v.kind} onPick={(kind) => set('kind', kind)} />
        <Hint>{KINDS.find((k) => k.value === v.kind)?.hint}</Hint>
      </Group>

      <div className="space-y-1">
        <span className="text-sm font-medium">Ciclo</span>
        <div className="flex gap-2">
          <label className="flex-1 text-xs text-slate-500 dark:text-slate-400">
            Inizio
            <input
              type="date"
              value={v.cycleStart}
              onChange={(e) => set('cycleStart', e.target.value)}
              className={DATE}
            />
          </label>
          {hasEnd && (
            <label className="flex-1 text-xs text-slate-500 dark:text-slate-400">
              Fine
              <input
                type="date"
                value={v.cycleEnd}
                onChange={(e) => set('cycleEnd', e.target.value)}
                className={DATE}
              />
            </label>
          )}
        </div>
        {hasEnd && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => v.cycleStart && set('cycleEnd', shiftDayKey(v.cycleStart, CYCLE_DAYS - 1))}
            disabled={!v.cycleStart}
          >
            4 settimane dall’inizio
          </Button>
        )}
      </div>
    </>
  )
}

/** Editing a cycle: how it went. */
export function VerdictSection({ v, set }: SectionProps) {
  return (
    <Group label="Verdetto">
      <ChipRow
        wrap
        options={VERDICTS}
        value={v.verdict}
        onPick={(verdict) => set('verdict', v.verdict === verdict ? undefined : verdict)}
      />
    </Group>
  )
}

/** Editing a habit: why the rules change, kept in its history (HB-AUTO B2). */
export function ChangeNoteSection({ v, set }: SectionProps) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">Nota (perché)</span>
      <input
        type="text"
        value={v.changeNote ?? ''}
        maxLength={MAX_VERSION_NOTE_LENGTH}
        onChange={(e) => set('changeNote', e.target.value)}
        placeholder="Facoltativa: perché cambi le regole"
        className={INPUT}
      />
      <Hint>
        Le regole nuove contano da oggi per i giorni e da lunedì prossimo per la settimana; il passato resta giudicato
        con le regole di allora. Ogni modifica finisce nello storico.
      </Hint>
    </label>
  )
}
