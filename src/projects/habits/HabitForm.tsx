import { DATE, INPUT } from '../../components/field'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { HabitKind, HabitMeasure, HabitVerdict } from '../../lib/db'
import { Button } from '../../components/Button'
import { cleanLimits, cleanMoneyLimits, MAX_EMOJI_LENGTH, MAX_NAME_LENGTH, MAX_TEXT_LENGTH } from '../../lib/habitSync'
import { ENGINES } from '../life/model/engines'
import { shiftDayKey } from './habitStats'
import {
  CHAT_REACH_MINIMO,
  CHAT_REACH_PIENO,
  MAX_LEVEL_UNIT_LENGTH,
  MAX_MEAL_MIN,
  cleanMealMin,
} from '../../lib/habitCaps'
import { countUnit } from './habitLevels'
import { AppLimitsEditor } from './AppLimitsEditor'
import { MAX_VERSION_NOTE_LENGTH } from './habitVersions'
import { MoneyLimitsEditor } from './MoneyLimitsEditor'
import {
  AVOID_IDEAS,
  AVOID_PRESETS,
  CYCLE_DAYS,
  IDEAS,
  PRESETS,
  withLevels,
  levelsProblem,
  formLevelKind,
  APPS_MINIMO_CHOICES,
  MONEY_PCT_CHOICES,
  type AvoidLimit,
  type HabitFormValues,
} from './habitFormDefaults'

/** A measure that marks a habit to do (count-based): meal diary, Notion sessions, chats (HB-AUTO2). */
const isDoMeasure = (m: HabitMeasure | undefined) => m === 'meal-diary' || m === 'sessions' || m === 'chat-reach'

const CHIP = 'min-h-10 rounded-lg border px-3 text-sm'
const CHIP_ON = 'border-(color:--accent-ring) bg-(color:--accent)/15'
const CHIP_OFF = 'border-slate-300 dark:border-slate-700'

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

interface Props {
  initial: HabitFormValues
  submitLabel: string
  onSubmit: (values: HabitFormValues) => void | Promise<void>
  /** Show the starting-point presets (new habit only). */
  presets?: boolean
  /** Show the verdict row (editing a cycle). */
  verdict?: boolean
  /** Extra button next to submit (e.g. Archive). */
  extra?: ReactNode
  /** Editing a habit (HB-AUTO B2): show "Nota (perché)", saved with the change in its history, then cleared. */
  changeNote?: boolean
}

/** A level's quantity and unit (HB1): "10" + "pagine", two labeled fields. Blank quantity = no measure. */
function LevelInputs({
  name,
  value,
  unit,
  onValue,
  onUnit,
}: {
  name: string
  value: string
  unit: string
  onValue: (v: string) => void
  onUnit: (v: string) => void
}) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">{name}: quanto</span>
        <input
          value={value}
          onChange={(e) => onValue(e.target.value)}
          inputMode="decimal"
          placeholder="30"
          aria-label={`${name}: quantità`}
          className={INPUT}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">Unità</span>
        <input
          value={unit}
          onChange={(e) => onUnit(e.target.value)}
          maxLength={MAX_LEVEL_UNIT_LENGTH}
          placeholder="unità (min, pagine…)"
          aria-label={`${name}: unità`}
          className={INPUT}
        />
      </label>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      {hint && <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
      {children}
    </label>
  )
}

/** The Minimo of a multi-tap or weekly habit (HB1c): chips 1×…(max)×, same look as the Pieno chips above it. */
function MinimoChips({
  label,
  max,
  value,
  unit,
  onPick,
}: {
  label: string
  max: number
  value: number
  unit: (n: number) => string
  onPick: (n: number) => void
}) {
  return (
    <div role="group" aria-label={label} className="space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onPick(n)}
            className={`${CHIP} min-w-11 ${value === n ? CHIP_ON : CHIP_OFF}`}
          >
            {n}×
          </button>
        ))}
      </div>
      <span className="block text-xs text-slate-500 dark:text-slate-400">
        {value >= 1 && value <= max
          ? `Con ${unit(value)} è 🌱 Minimo; al Pieno è ✅.`
          : 'La versione più piccola che conta ancora.'}
      </span>
    </div>
  )
}

/** A Minimo picked from fixed choices (app extensions, % over budget): same chip look. */
function ChoiceChips({
  label,
  choices,
  value,
  text,
  hint,
  onPick,
}: {
  label: string
  choices: readonly number[]
  value: number
  text: (n: number) => string
  hint: string
  onPick: (n: number) => void
}) {
  return (
    <div role="group" aria-label={label} className="space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap gap-2">
        {choices.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            onClick={() => onPick(n)}
            className={`${CHIP} min-w-11 ${value === n ? CHIP_ON : CHIP_OFF}`}
          >
            {text(n)}
          </button>
        ))}
      </div>
      <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
    </div>
  )
}

/** The add and edit form for a habit: the same guided fields in both places. */
export function HabitForm({ initial, submitLabel, onSubmit, presets, verdict, extra, changeNote }: Props) {
  const [v, setV] = useState(initial)
  const avoid = v.direction === 'avoid'
  // What the Minimo counts (HB1c, habitLevels.ts): taps a day, days a week, slips, entries, %, or a quantity.
  // Re-derived on every edit, so a perDay / target / entries change re-validates it (levelsProblem).
  const kind = formLevelKind(v)
  // Only a daily single habit has Pieno as a quantity; an amount limit ("1 caffè") has the Minimo one.
  const quantity = kind === 'qty' || kind === 'amount'
  const problem = levelsProblem(v)
  const problemNote = problem && (
    <p className="text-xs font-medium text-amber-700 dark:text-amber-300" data-testid="levels-problem">
      {problem}
    </p>
  )
  const set = <K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!v.name.trim() || problem) return
    await onSubmit(withLevels(v))
    // The reason belongs to this change only: the next save starts without one.
    if (changeNote && v.changeNote) set('changeNote', '')
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div role="group" aria-label="Direzione" className="space-y-1">
        <span className="text-sm font-medium">Che tipo di abitudine</span>
        <div className="flex gap-2">
          {(
            [
              ['do', '✅ Da fare'],
              ['avoid', '🚫 Da evitare'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={v.direction === value}
              onClick={() =>
                setV((prev) => ({
                  ...prev,
                  direction: value,
                  target: value === 'avoid' ? 7 : prev.target,
                  perDay: value === 'avoid' ? 1 : prev.perDay,
                  grace: value === 'avoid' ? prev.grace : 0,
                  // A habit measured by slips is a habit to avoid; a count-based one (meal diary, Notion
                  // sessions, chats) is a habit to do.
                  measure:
                    value === 'avoid'
                      ? isDoMeasure(prev.measure)
                        ? undefined
                        : prev.measure
                      : isDoMeasure(prev.measure)
                        ? prev.measure
                        : undefined,
                }))
              }
              className={`${CHIP} flex-1 ${v.direction === value ? CHIP_ON : CHIP_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          {avoid
            ? 'Tenuta ogni giorno finché non segni uno scivolone. Contano solo i giorni in cui hai usato l’app, così un registro fermo non sembra mai una serie perfetta.'
            : 'Fatta quando la tocchi (o raggiungi i tocchi impostati).'}
        </span>
      </div>

      <div role="group" aria-label="Verifica" className="space-y-1">
        <span className="text-sm font-medium">Verifica</span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              [undefined, '✋ a mano'],
              ['meal-diary', '🍽 diario pasti'],
              ['sessions', '🧗🏃 sessioni Notion'],
              ['chat-reach', '💬 chat'],
              ['app-limits', '📱 limiti app'],
              ['money', '💶 spese'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={v.measure === value}
              onClick={() =>
                setV((prev) => ({
                  ...prev,
                  measure: value,
                  // Meal diary, Notion sessions, chats: a habit to do, any weekly target. App limits and money
                  // count slips. Chats start at Minimo 2 / Pieno 4 people (owner, HB-AUTO2), editable.
                  ...(value === 'chat-reach' && prev.measure !== 'chat-reach'
                    ? { measureMealMin: CHAT_REACH_PIENO, minimoMeal: CHAT_REACH_MINIMO }
                    : value === 'meal-diary' && prev.measure === 'chat-reach'
                      ? { measureMealMin: 1, minimoMeal: 0 }
                      : {}),
                  ...(isDoMeasure(value)
                    ? { direction: 'do' as const, grace: 0 }
                    : value
                      ? { direction: 'avoid' as const, target: 7, perDay: 1 }
                      : {}),
                }))
              }
              className={`${CHIP} flex-1 ${v.measure === value ? CHIP_ON : CHIP_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          {v.measure === 'app-limits'
            ? 'Si segna da sola: niente spunte a mano. Ogni giorno misurato sull’iPhone (tempo schermo da ~/life) conta le estensioni: una ogni 15 min oltre il limite giornaliero di un’app. 0 = tenuto, 1 o più = scivolone; oggi e i giorni senza dati restano vuoti. La tolleranza vale per le estensioni.'
            : v.measure === 'money'
              ? 'Abitudine complessa: la domenica le spese di Soldi per categoria (speso finora nel mese) si confrontano con la quota del limite mensile (limite × giorni passati / giorni del mese). Tutte dentro = ok; una oltre = mancata. Le spunte restano come riserva; senza un import recente la settimana resta da verificare.'
              : v.measure === 'meal-diary'
                ? 'Si segna da sola: niente spunte a mano. Conta le voci del diario pasti di ogni giorno (solo quante, mai cosa). Senza voci il giorno resta vuoto, cioè non fatto; riposi solo da 🏖 Vacanza o pausa.'
                : v.measure === 'sessions'
                  ? 'Si segna da sola dalle sessioni in Notion: niente spunte a mano. Un giorno con una sessione fatta (Done) = fatto, 2 o più = Over; senza sessioni resta vuoto, riposi solo da 🏖 Vacanza o pausa. Conta da oggi: i giorni prima restano come erano.'
                  : v.measure === 'chat-reach'
                    ? 'Si segna da sola dalle chat (persone che cerchi tu): niente spunte a mano. Conta le persone a cui scrivi in una chat 1:1 ferma da almeno 24 ore (solo quante, mai chi). Oggi si segna appena arrivi al Minimo. Conta da oggi: i giorni prima restano come erano.'
                    : 'Conta solo quello che segni.'}
        </span>
        {v.measure === 'meal-diary' && (
          <label className="flex items-center gap-2 text-sm">
            Voci al giorno, almeno
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_MEAL_MIN}
              value={v.measureMealMin}
              onChange={(e) => set('measureMealMin', cleanMealMin(Number(e.target.value)))}
              className={`${INPUT} w-20`}
            />
          </label>
        )}
        {v.measure === 'sessions' && (
          <div role="group" aria-label="Sport" className="flex gap-2">
            {(
              [
                ['climb', '🧗 Arrampicata'],
                ['run', '🏃 Corsa'],
              ] as const
            ).map(([sport, label]) => (
              <button
                key={sport}
                type="button"
                aria-pressed={v.measureSport === sport}
                onClick={() => set('measureSport', sport)}
                className={`${CHIP} flex-1 ${v.measureSport === sport ? CHIP_ON : CHIP_OFF}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {v.measure === 'chat-reach' && (
          <label className="flex items-center gap-2 text-sm">
            Persone al giorno per il Pieno
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_MEAL_MIN}
              value={v.measureMealMin}
              onChange={(e) => set('measureMealMin', cleanMealMin(Number(e.target.value)))}
              className={`${INPUT} w-20`}
            />
          </label>
        )}
        {kind === 'count' && v.measure !== 'sessions' && v.measureMealMin > 1 && (
          <MinimoChips
            label={v.measure === 'chat-reach' ? 'Minimo di persone' : 'Minimo di voci'}
            max={v.measureMealMin - 1}
            value={v.minimoMeal}
            unit={(n) =>
              v.measure === 'chat-reach'
                ? `${n} ${countUnit('chat-reach', n)}`
                : `${n} ${countUnit(v.measure, n)} nel diario`
            }
            onPick={(n) => set('minimoMeal', n)}
          />
        )}
        {v.measure === 'app-limits' && (
          <AppLimitsEditor value={v.measureLimits} onChange={(rows) => set('measureLimits', rows)} />
        )}
        {v.measure === 'money' && (
          <MoneyLimitsEditor value={v.measureMoney} onChange={(rows) => set('measureMoney', rows)} />
        )}
        {kind === 'apps' && (
          <ChoiceChips
            label="Minimo: estensioni a settimana"
            choices={APPS_MINIMO_CHOICES}
            value={v.grace}
            text={(n) => `${n}×`}
            hint="Nessuna estensione provata = ✅; fino a queste = 🌱 al minimo; di più = ❌."
            onPick={(n) => setV((prev) => ({ ...prev, grace: n, graceScope: 'week' }))}
          />
        )}
        {kind === 'money' && (
          <ChoiceChips
            label="Minimo: oltre il budget fino a"
            choices={MONEY_PCT_CHOICES}
            value={v.minimoPct}
            text={(n) => `+${n}%`}
            hint="Tutte le categorie entro la quota = ✅; la peggiore oltre di non più di questa percentuale = 🌱 al minimo; di più = ❌."
            onPick={(n) => set('minimoPct', n)}
          />
        )}
        {(kind === 'apps' || kind === 'money' || kind === 'count') && problemNote}
      </div>

      {presets && (
        <details className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
          <summary className="cursor-pointer font-medium">Idee e abitudini pronte</summary>
          <div className="mt-3 space-y-3">
            {[
              { area: avoid ? '⭐ Pronte' : '⭐ I cicli di novembre', items: avoid ? AVOID_PRESETS : PRESETS },
              ...(avoid ? [{ area: '🚫 Altre da evitare', items: AVOID_IDEAS }] : IDEAS),
            ].map((g) => (
              <div key={g.area}>
                <p className="mb-1.5 text-xs text-slate-500 dark:text-slate-400">{g.area}</p>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setV((prev) => ({
                          ...prev,
                          ...p.values,
                          ...(p.values.direction === 'avoid'
                            ? { avoidLimit: p.values.graceScope === 'day' ? ('day' as const) : ('week' as const) }
                            : {}),
                        }))
                      }
                      className={`${CHIP} ${CHIP_OFF}`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}

      <div className="flex gap-2">
        <input
          value={v.emoji}
          onChange={(e) => set('emoji', e.target.value)}
          placeholder="✅"
          maxLength={MAX_EMOJI_LENGTH}
          autoComplete="off"
          aria-label="Emoji"
          className={`${INPUT} w-14 text-center`}
        />
        <input
          value={v.name}
          onChange={(e) => set('name', e.target.value)}
          placeholder="Nome, es. Diario"
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          required
          aria-label="Nome"
          className={INPUT}
        />
      </div>

      <Field
        label="Perché"
        hint="A cosa serve e cosa mi costa. Un’abitudine senza un prezzo dichiarato si molla alla prima settimana storta."
      >
        <input
          value={v.why}
          onChange={(e) => set('why', e.target.value)}
          maxLength={MAX_TEXT_LENGTH}
          className={INPUT}
        />
      </Field>

      <div role="group" aria-label="Con chi" className="space-y-1">
        <span className="text-sm font-medium">Con chi</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          Le abitudini con una persona reggono; quelle da soli sono le fragili.
        </span>
        <div className="flex gap-2">
          {(
            [
              ['person', '👥 Con una persona'],
              ['alone', '🧍 Da solo'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={v.social === value}
              onClick={() => set('social', v.social === value ? undefined : value)}
              className={`${CHIP} flex-1 ${v.social === value ? CHIP_ON : CHIP_OFF}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <Field
        label={avoid ? 'Cosa faccio invece' : 'Ancora'}
        hint={
          avoid
            ? 'Quando arriva la voglia: il sostituto che rende tutto più facile.'
            : 'Dopo cosa, e dove. Un’abitudine con un’àncora sopravvive; senza, va alla deriva.'
        }
      >
        <input
          value={v.anchor}
          onChange={(e) => set('anchor', e.target.value)}
          placeholder="Dopo cena, il diario sul tavolo"
          maxLength={MAX_TEXT_LENGTH}
          className={INPUT}
        />
      </Field>

      {!avoid && (
        <>
          <div role="group" aria-label="Volte a settimana" className="space-y-1">
            <span className="text-sm font-medium">Quanto spesso</span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={v.target === n}
                  onClick={() => set('target', n)}
                  className={`${CHIP} min-w-11 ${v.target === n ? CHIP_ON : CHIP_OFF}`}
                >
                  {n === 7 ? 'ogni giorno' : `${n}×`}
                </button>
              ))}
            </div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {v.target === 7
                ? 'Ogni giorno: vale la regola dei due giorni (mai saltare due volte).'
                : `${v.target} volte a settimana: l’anello conta la settimana, in qualsiasi giorno.`}
            </span>
          </div>
          {(kind === 'week' || kind === 'taps-week') &&
            (v.target > 1 ? (
              <MinimoChips
                label="Minimo a settimana"
                max={v.target - 1}
                value={v.minimoDays}
                unit={(n) => `${n} ${n === 1 ? 'giorno' : 'giorni'} la settimana`}
                onPick={(n) => set('minimoDays', n)}
              />
            ) : (
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Una volta a settimana: nessun minimo sotto, la settimana è fatta o no.
              </span>
            ))}
          {kind === 'week' && problemNote}

          <div role="group" aria-label="Tocchi al giorno" className="space-y-1">
            <span className="text-sm font-medium">Tocchi al giorno</span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={v.perDay === n}
                  onClick={() => set('perDay', n)}
                  className={`${CHIP} min-w-11 ${v.perDay === n ? CHIP_ON : CHIP_OFF}`}
                >
                  {n === 1 ? 'una volta' : `${n}×`}
                </button>
              ))}
            </div>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {v.perDay === 1
                ? 'Un tocco e il giorno è fatto.'
                : `Tocca ${v.perDay} volte al giorno (bicchieri d’acqua, pasti…): il giorno è fatto a ${v.perDay}.`}
            </span>
          </div>
          {(kind === 'taps' || kind === 'taps-week') && (
            <MinimoChips
              label="Minimo al giorno"
              max={v.perDay - 1}
              value={v.minimoTaps}
              unit={(n) => `${n} ${n === 1 ? 'tocco' : 'tocchi'} al giorno`}
              onPick={(n) => set('minimoTaps', n)}
            />
          )}
          {/* A multi-tap weekly habit (HB1d) has both selectors: its one note sits under the last. */}
          {(kind === 'taps' || kind === 'taps-week') && problemNote}
        </>
      )}

      <>
        <Field
          label={avoid ? 'Ideale' : 'Versione normale'}
          hint={avoid ? 'Come è un giorno pulito: nessuno.' : 'Come è un buon giorno.'}
        >
          <input
            value={v.normal}
            onChange={(e) => set('normal', e.target.value)}
            maxLength={MAX_TEXT_LENGTH}
            className={INPUT}
          />
        </Field>
        {kind === 'qty' && (
          <LevelInputs
            name="Pieno"
            value={v.pienoValue}
            unit={v.pienoUnit}
            onValue={(x) => set('pienoValue', x)}
            // Minimo's unit follows Pieno's until it is typed apart.
            onUnit={(x) =>
              setV((prev) => ({
                ...prev,
                pienoUnit: x,
                minimoUnit: prev.minimoUnit === '' || prev.minimoUnit === prev.pienoUnit ? x : prev.minimoUnit,
              }))
            }
          />
        )}

        <Field
          label={avoid ? 'Limite (il minimo)' : 'Minimo'}
          hint={
            avoid
              ? 'Il massimo che mi concedo in un giorno storto. Restarci dentro vale ancora come tenuto; superarlo è uno scivolone.'
              : 'La versione più piccola che conta ancora, nel tuo giorno peggiore. Vale sempre; tutto il resto è un bonus.'
          }
        >
          <input
            value={v.floor}
            onChange={(e) => set('floor', e.target.value)}
            placeholder={avoid ? 'Un caffè, prima di mezzogiorno' : 'Data + una riga'}
            maxLength={MAX_TEXT_LENGTH}
            className={INPUT}
          />
        </Field>
        {quantity && (
          <LevelInputs
            name="Minimo"
            value={v.minimoValue}
            unit={v.minimoUnit}
            onValue={(x) => set('minimoValue', x)}
            onUnit={(x) => set('minimoUnit', x)}
          />
        )}
        {quantity && problemNote}
      </>
      {avoid && !v.measure && (
        <div role="group" aria-label="Tolleranza" className="space-y-1">
          <span className="text-sm font-medium">Limite (Minimo)</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            Pulito = ✅ Tenuto; entro il limite = 🌱 Nel limite; oltre = ❌ Scivolone.
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Come conto il limite">
            {(
              [
                ['day', 'scivoloni al giorno'],
                ['week', 'scivoloni a settimana'],
                ['amount', 'una quantità'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={v.avoidLimit === value}
                onClick={() =>
                  setV((prev) => ({
                    ...prev,
                    avoidLimit: value as AvoidLimit,
                    graceScope: value === 'day' ? 'day' : 'week',
                    grace: value === 'amount' ? 0 : prev.grace,
                  }))
                }
                className={`${CHIP} flex-1 ${v.avoidLimit === value ? CHIP_ON : CHIP_OFF}`}
              >
                {label}
              </button>
            ))}
          </div>
          {v.avoidLimit !== 'amount' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Scivoloni tollerati">
              {[0, 1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={v.grace === n}
                  onClick={() => set('grace', n)}
                  className={`${CHIP} min-w-11 ${v.grace === n ? CHIP_ON : CHIP_OFF}`}
                >
                  {n === 0 ? 'nessuno' : `${n}×`}
                </button>
              ))}
            </div>
          )}
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {v.avoidLimit === 'amount'
              ? 'Il limite è la quantità del Minimo qui sopra (es. 1 caffè): un giorno dentro lo segni 🌱 Nel limite.'
              : v.grace === 0
                ? 'Nessun limite: ogni scivolone spezza la serie.'
                : v.avoidLimit === 'day'
                  ? `Ogni tocco sul riquadro è uno scivolone. Fino a ${v.grace} al giorno il giorno è 🌱 Nel limite; il successivo di quel giorno è uno scivolone vero.`
                  : `Fino a ${v.grace} scivolon${v.grace === 1 ? 'e' : 'i'} a settimana la settimana è 🌱 al minimo e la serie regge; il successivo no. Zero = ✅.`}
          </span>
        </div>
      )}
      <div role="group" aria-label="Engine" className="space-y-1">
        <span className="text-sm font-medium">Engine</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          L’unica area di vita che questa abitudine alimenta (obbligatoria). La verifica del mese elenca le abitudini di
          ogni engine.
        </span>
        <div className="flex flex-wrap gap-2">
          {ENGINES.map((e) => (
            <button
              key={e.key}
              type="button"
              aria-pressed={v.engine === e.key}
              onClick={() => set('engine', e.key)}
              className={`${CHIP} ${v.engine === e.key ? CHIP_ON : CHIP_OFF}`}
            >
              {e.label}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Tipo" className="space-y-1">
        <span className="text-sm font-medium">Tipo</span>
        <div className="flex gap-2">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              aria-pressed={v.kind === k.value}
              onClick={() => set('kind', k.value)}
              className={`${CHIP} flex-1 ${v.kind === k.value ? CHIP_ON : CHIP_OFF}`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <span className="block text-xs text-slate-500 dark:text-slate-400">
          {KINDS.find((k) => k.value === v.kind)?.hint}
        </span>
      </div>

      <div className="space-y-1">
        <span className="text-sm font-medium">Ciclo</span>
        <div className="flex gap-2">
          <label className="flex-1 text-xs text-slate-500">
            Inizio
            <input
              type="date"
              value={v.cycleStart}
              onChange={(e) => set('cycleStart', e.target.value)}
              className={DATE}
            />
          </label>
          <label className="flex-1 text-xs text-slate-500">
            Fine
            <input type="date" value={v.cycleEnd} onChange={(e) => set('cycleEnd', e.target.value)} className={DATE} />
          </label>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => v.cycleStart && set('cycleEnd', shiftDayKey(v.cycleStart, CYCLE_DAYS - 1))}
          disabled={!v.cycleStart}
        >
          4 settimane dall’inizio
        </Button>
      </div>

      {verdict && (
        <div role="group" aria-label="Verdetto" className="space-y-1">
          <span className="text-sm font-medium">Verdetto</span>
          <div className="flex flex-wrap gap-2">
            {VERDICTS.map((x) => (
              <button
                key={x.value}
                type="button"
                aria-pressed={v.verdict === x.value}
                onClick={() => set('verdict', v.verdict === x.value ? undefined : x.value)}
                className={`${CHIP} ${v.verdict === x.value ? CHIP_ON : CHIP_OFF}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {changeNote && (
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
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            Le regole nuove contano da oggi per i giorni e da lunedì prossimo per la settimana; il passato resta
            giudicato con le regole di allora. Ogni modifica finisce nello storico.
          </span>
        </label>
      )}

      <div className="flex gap-2">
        <Button
          type="submit"
          className="flex-1"
          disabled={
            !v.name.trim() ||
            v.engine === undefined ||
            problem !== null ||
            (v.measure === 'app-limits' && cleanLimits(v.measureLimits).length === 0) ||
            (v.measure === 'money' &&
              (cleanMoneyLimits(v.measureMoney).length === 0 ||
                v.measureMoney.some((r) => r.category.trim() !== '' && r.monthly !== null && r.monthly < 1)))
          }
        >
          {submitLabel}
        </Button>
        {extra}
      </div>
    </form>
  )
}
