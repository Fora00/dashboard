import { INPUT } from '../../components/field'
import { MAX_EMOJI_LENGTH, MAX_NAME_LENGTH, MAX_TEXT_LENGTH } from '../../lib/habitSync'
import { AVOID_IDEAS, AVOID_PRESETS, IDEAS, PRESETS } from './habitFormDefaults'
import { Chip, ChipRow, Field, Group, Hint, type SectionProps } from './HabitFormParts'

/** Starting points for a new habit: a tap fills the form. */
export function PresetsSection({ v, update }: SectionProps) {
  const avoid = v.direction === 'avoid'
  return (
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
                <Chip
                  key={p.label}
                  onClick={() =>
                    update((prev) => ({
                      ...prev,
                      ...p.values,
                      ...(p.values.direction === 'avoid'
                        ? { avoidLimit: p.values.graceScope === 'day' ? ('day' as const) : ('week' as const) }
                        : {}),
                    }))
                  }
                >
                  {p.label}
                </Chip>
              ))}
            </div>
          </div>
        ))}
      </div>
    </details>
  )
}

/** Name, why, with whom, anchor. */
export function BasicsSection({ v, set }: SectionProps) {
  const avoid = v.direction === 'avoid'
  return (
    <>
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

      <Group label="Con chi">
        <Hint>Le abitudini con una persona reggono; quelle da soli sono le fragili.</Hint>
        <ChipRow
          fit="fill"
          options={[
            { value: 'person', label: '👥 Con una persona' },
            { value: 'alone', label: '🧍 Da solo' },
          ]}
          value={v.social}
          onPick={(social) => set('social', v.social === social ? undefined : social)}
        />
      </Group>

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
    </>
  )
}
