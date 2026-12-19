import { INPUT } from '../../components/field'
import { MAX_MEAL_MIN, cleanMealMin } from '../../lib/habitCaps'
import { AppLimitsEditor } from './AppLimitsEditor'
import { CHECK_KINDS, checkKind, withDirection, withMeasure } from './habitChecks'
import { APPS_MINIMO_CHOICES, MONEY_PCT_CHOICES } from './habitFormDefaults'
import { ChipRow, ChoiceChips, Group, Hint, MinimoChips, type SectionProps } from './HabitFormParts'
import { countUnit } from './habitLevels'
import { MoneyLimitsEditor } from './MoneyLimitsEditor'

/** "Che tipo di abitudine": to do or to avoid. */
export function DirectionSection({ v, update }: SectionProps) {
  return (
    <Group label="Direzione" title="Che tipo di abitudine">
      <ChipRow
        fit="fill"
        options={[
          { value: 'do', label: '✅ Da fare' },
          { value: 'avoid', label: '🚫 Da evitare' },
        ]}
        value={v.direction}
        onPick={(direction) => update((prev) => withDirection(prev, direction))}
      />
      <Hint>
        {v.direction === 'avoid'
          ? 'Tenuta ogni giorno finché non segni uno scivolone. Contano solo i giorni in cui hai usato l’app, così un registro fermo non sembra mai una serie perfetta.'
          : 'Fatta quando la tocchi (o raggiungi i tocchi impostati).'}
      </Hint>
    </Group>
  )
}

/** "Verifica": how the habit is checked (habitChecks.ts) and the fields of the chosen check. */
export function CheckSection({ v, set, update, kind, problemNote }: SectionProps) {
  return (
    <Group label="Verifica">
      <ChipRow
        wrap
        fit="fill"
        options={CHECK_KINDS.map((k) => ({ value: k.measure, label: k.label }))}
        value={v.measure}
        onPick={(measure) => update((prev) => withMeasure(prev, measure))}
      />
      <Hint>{checkKind(v.measure).hint}</Hint>
      {v.measure === 'meal-diary' && (
        <CountInput
          label="Voci al giorno, almeno"
          value={v.measureMealMin}
          onChange={(n) => set('measureMealMin', n)}
        />
      )}
      {v.measure === 'sessions' && (
        <ChipRow
          label="Sport"
          fit="fill"
          options={[
            { value: 'climb', label: '🧗 Arrampicata' },
            { value: 'run', label: '🏃 Corsa' },
          ]}
          value={v.measureSport}
          onPick={(sport) => set('measureSport', sport)}
        />
      )}
      {v.measure === 'chat-reach' && (
        <CountInput
          label="Persone al giorno per il Pieno"
          value={v.measureMealMin}
          onChange={(n) => set('measureMealMin', n)}
        />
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
          onPick={(n) => update((prev) => ({ ...prev, grace: n, graceScope: 'week' }))}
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
    </Group>
  )
}

function CountInput({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_MEAL_MIN}
        value={value}
        onChange={(e) => onChange(cleanMealMin(Number(e.target.value)))}
        className={`${INPUT} w-20`}
      />
    </label>
  )
}
