import { FOCUS_RING } from '../../components/focus'
import { MUTED } from '../../components/text'
import { BELL_KG, HARDNESS_LABELS, LOOP_LABELS, LOOPS, NO_GEAR, type Gear } from './gear'
import { HARDNESS } from './types'
import { CHIP, CHIP_OFF, CHIP_ON } from './chips'

const toggled = <T,>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** "Cosa hai": bands by length, kettlebells by weight. The list then shows only what can be done with them. */
export function GearPicker({ gear, onChange }: { gear: Gear | null; onChange: (g: Gear | null) => void }) {
  const cur = gear ?? NO_GEAR
  const chip = (on: boolean) => `${CHIP} ${on ? CHIP_ON : CHIP_OFF}`
  return (
    <div className="mt-3 space-y-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/50">
      <div role="group" aria-label="Elastici ad anello">
        <p className="mb-2 text-sm font-semibold">Elastici ad anello</p>
        <div className="flex flex-wrap gap-2">
          {LOOPS.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={cur.loops.includes(l)}
              onClick={() => onChange({ ...cur, loops: LOOPS.filter((x) => toggled(cur.loops, l).includes(x)) })}
              className={chip(cur.loops.includes(l))}
            >
              {LOOP_LABELS[l]}
            </button>
          ))}
        </div>
        {cur.loops.map((l) => (
          <div key={l} role="group" aria-label={`Durezza, anello ${l}`} className="mt-3">
            <p className="mb-2 text-sm">Durezza, anello {l}</p>
            <div className="flex flex-wrap gap-2">
              {HARDNESS.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={cur.hardness[l].includes(h)}
                  onClick={() => {
                    const own = toggled(cur.hardness[l], h)
                    onChange({
                      ...cur,
                      hardness: { ...cur.hardness, [l]: HARDNESS.filter((x) => own.includes(x)) },
                    })
                  }}
                  className={chip(cur.hardness[l].includes(h))}
                >
                  {HARDNESS_LABELS[l][h]}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className={`${MUTED} mt-2`}>
          Stendi l’anello piatto e misuralo. Uno lungo si può accorciare facendo un giro in più; uno corto non si
          allunga. Più lo tendi, più tira: i chili stampati sopra di solito valgono quando è lungo il doppio, a metà
          strada sono circa la metà.
        </p>
      </div>
      <div role="group" aria-label="Kettlebell, in chili">
        <p className="mb-2 text-sm font-semibold">Kettlebell (kg)</p>
        <div className="flex flex-wrap gap-2">
          {BELL_KG.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={cur.bells.includes(k)}
              onClick={() => onChange({ ...cur, bells: toggled(cur.bells, k).sort((a, b) => a - b) })}
              className={`${chip(cur.bells.includes(k))} min-w-12`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4">
        <button type="button" onClick={() => onChange(NO_GEAR)} className={`min-h-10 text-sm underline ${FOCUS_RING}`}>
          Non ho attrezzi
        </button>
        {gear && (
          <button type="button" onClick={() => onChange(null)} className={`min-h-10 text-sm underline ${FOCUS_RING}`}>
            Mostra tutti gli esercizi
          </button>
        )}
      </div>
      <p className={MUTED}>La scelta resta su questo dispositivo.</p>
    </div>
  )
}
