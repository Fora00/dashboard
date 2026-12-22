import { INPUT } from '../../components/field'
import { MAX_TEXT_LENGTH } from '../../lib/habitSync'
import type { AvoidLimit } from './habitFormDefaults'
import { ChipRow, Field, Group, Hint, LevelInputs, MinimoChips, type SectionProps } from './HabitFormParts'

const TARGETS = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: n === 7 ? 'ogni giorno' : `${n}×` }))
const TAPS = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => ({ value: n, label: n === 1 ? 'una volta' : `${n}×` }))
const GRACES = [0, 1, 2, 3, 4].map((n) => ({ value: n, label: n === 0 ? 'nessuno' : `${n}×` }))
const AVOID_LIMITS: { value: AvoidLimit; label: string }[] = [
  { value: 'day', label: 'scivoloni al giorno' },
  { value: 'week', label: 'scivoloni a settimana' },
  { value: 'amount', label: 'una quantità' },
]

/** Habits to do: days a week and taps a day, each with its Minimo. */
export function FrequencySection({ v, set, kind, problemNote }: SectionProps) {
  return (
    <>
      <Group label="Volte a settimana" title="Quanto spesso">
        <ChipRow wrap fit="square" options={TARGETS} value={v.target} onPick={(n) => set('target', n)} />
        <Hint>
          {v.target === 7
            ? 'Ogni giorno: vale la regola dei due giorni (mai saltare due volte).'
            : `${v.target} volte a settimana: l’anello conta la settimana, in qualsiasi giorno.`}
        </Hint>
      </Group>
      {(kind === 'week' || kind === 'taps-week' || kind === 'qty-week') &&
        (v.target > 1 ? (
          <MinimoChips
            label="Minimo a settimana"
            max={v.target - 1}
            value={v.minimoDays}
            unit={(n) => `${n} ${n === 1 ? 'giorno' : 'giorni'} la settimana`}
            onPick={(n) => set('minimoDays', n)}
          />
        ) : (
          <Hint>Una volta a settimana: nessun minimo sotto, la settimana è fatta o no.</Hint>
        ))}
      {kind === 'week' && problemNote}

      <Group label="Tocchi al giorno">
        <ChipRow wrap fit="square" options={TAPS} value={v.perDay} onPick={(n) => set('perDay', n)} />
        <Hint>
          {v.perDay === 1
            ? 'Un tocco e il giorno è fatto.'
            : `Tocca ${v.perDay} volte al giorno (bicchieri d’acqua, pasti…): il giorno è fatto a ${v.perDay}.`}
        </Hint>
      </Group>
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
  )
}

/** Pieno and Minimo in words, with a quantity for the kinds that have one. */
export function LevelsSection({ v, set, update, kind, problemNote }: SectionProps) {
  const avoid = v.direction === 'avoid'
  // A daily single habit has Pieno as a quantity, a weekly one may (UP1: optional, typing it adds the day's
  // Minimo / Pieno / Over); an amount limit ("1 caffè") has the Minimo one.
  const quantity = kind === 'qty' || kind === 'amount' || kind === 'qty-week'
  const pienoQty = kind === 'qty' || kind === 'qty-week' || kind === 'week'
  return (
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
      {pienoQty && (
        <LevelInputs
          name="Pieno"
          value={v.pienoValue}
          unit={v.pienoUnit}
          onValue={(x) => set('pienoValue', x)}
          // Minimo's unit follows Pieno's until it is typed apart.
          onUnit={(x) =>
            update((prev) => ({
              ...prev,
              pienoUnit: x,
              minimoUnit: prev.minimoUnit === '' || prev.minimoUnit === prev.pienoUnit ? x : prev.minimoUnit,
            }))
          }
        />
      )}
      {(kind === 'week' || kind === 'qty-week') && (
        <Hint>
          {kind === 'week'
            ? 'Facoltativo: una quantità al giorno (es. 10000 passi) per segnare anche il 🌱 Minimo del giorno.'
            : 'Ogni giorno: 🌱 Minimo, ✅ Pieno o ⚡ Over. Nella settimana un giorno 🌱 conta mezzo.'}
        </Hint>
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
  )
}

/** Habits to avoid, ticked by hand: how many slips are still within the limit. */
export function ToleranceSection({ v, set, update }: SectionProps) {
  return (
    <Group label="Tolleranza" title="Limite (Minimo)">
      <Hint>Pulito = ✅ Tenuto; entro il limite = 🌱 Nel limite; oltre = ❌ Scivolone.</Hint>
      <ChipRow
        wrap
        fit="fill"
        label="Come conto il limite"
        options={AVOID_LIMITS}
        value={v.avoidLimit}
        onPick={(avoidLimit) =>
          update((prev) => ({
            ...prev,
            avoidLimit,
            graceScope: avoidLimit === 'day' ? 'day' : 'week',
            grace: avoidLimit === 'amount' ? 0 : prev.grace,
          }))
        }
      />
      {v.avoidLimit !== 'amount' && (
        <ChipRow
          wrap
          fit="square"
          label="Scivoloni tollerati"
          options={GRACES}
          value={v.grace}
          onPick={(n) => set('grace', n)}
        />
      )}
      <Hint>
        {v.avoidLimit === 'amount'
          ? 'Il limite è la quantità del Minimo qui sopra (es. 1 caffè): un giorno dentro lo segni 🌱 Nel limite.'
          : v.grace === 0
            ? 'Nessun limite: ogni scivolone spezza la serie.'
            : v.avoidLimit === 'day'
              ? `Ogni tocco sul riquadro è uno scivolone. Fino a ${v.grace} al giorno il giorno è 🌱 Nel limite; il successivo di quel giorno è uno scivolone vero.`
              : `Fino a ${v.grace} scivolon${v.grace === 1 ? 'e' : 'i'} a settimana la settimana è 🌱 al minimo e la serie regge; il successivo no. Zero = ✅.`}
      </Hint>
    </Group>
  )
}
