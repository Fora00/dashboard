import { BELL_KG, LOOPS, type Gear, type Loop } from '../gear'
import { HARDNESS, type Exercise, type Hardness } from '../types'

// The weight or band of a set, as one short string: "kg:12" or "lungo:medio". '' = no load.

export type Load = '' | `kg:${number}` | `${Loop}:${Hardness}`

const BANDS: readonly Load[] = LOOPS.flatMap((l) => HARDNESS.map((h): Load => `${l}:${h}`))

export function isLoad(v: unknown): v is Load {
  if (typeof v !== 'string') return false
  if (v === '' || (BANDS as readonly string[]).includes(v)) return true
  const kg = /^kg:(\d{1,3}(?:\.\d)?)$/.exec(v)
  return kg !== null && Number(kg[1]) > 0
}

export const kgOf = (load: Load): number | null => (load.startsWith('kg:') ? Number(load.slice(3)) : null)

export function loadText(load: Load): string {
  const kg = kgOf(load)
  if (kg !== null) return `${String(kg).replace('.', ',')} kg`
  if (load === '') return ''
  const [loop, hardness] = load.split(':')
  return `elastico ${loop} ${hardness}`
}

type Needs = Pick<Exercise, 'equipment' | 'shortLoop' | 'band' | 'weight'>

/** What the person has that fits the exercise, lightest first. Bands in order within each length. */
export function ownLoads(e: Needs, gear: Gear | null): Load[] {
  if (e.equipment === 'kettlebell') {
    const max = e.weight?.max ?? Infinity
    return (gear?.bells ?? []).filter((k) => k <= max).map((k): Load => `kg:${k}`)
  }
  if (e.equipment !== 'elastico') return []
  return LOOPS.filter((l) => gear?.loops.includes(l) && (l === 'lungo' || e.shortLoop)).flatMap((l) =>
    HARDNESS.filter((h) => gear?.hardness[l].includes(h)).map((h): Load => `${l}:${h}`),
  )
}

/** What can be written down by hand: one's own, or every size when nothing was said. */
export function loadChoices(e: Needs, gear: Gear | null): Load[] {
  if (e.equipment === 'corpo') return []
  const own = ownLoads(e, gear)
  if (own.length > 0) return own
  if (e.equipment === 'kettlebell') return BELL_KG.map((k): Load => `kg:${k}`)
  return BANDS.filter((b) => b.startsWith('lungo') || e.shortLoop)
}

/** The load to begin with, never above the one the exercise page advises. null = everything one has is too much. */
export function startLoad(e: Needs, gear: Gear | null): Load | null {
  if (e.equipment === 'corpo') return ''
  const own = ownLoads(e, gear)
  if (e.equipment === 'kettlebell') return own.filter((l) => (kgOf(l) ?? 0) <= (e.weight?.start ?? 0)).pop() ?? null
  // The bands are there, but how hard they are was not said.
  if (own.length === 0) return ''
  const start = HARDNESS.indexOf(e.band ?? 'leggero')
  const fits = own.filter((l) => HARDNESS.indexOf(l.split(':')[1] as Hardness) <= start)
  const loop = fits[0]?.split(':')[0]
  return fits.filter((l) => l.startsWith(`${loop}:`)).pop() ?? null
}

/** The next load up (1) or down (-1) among one's own. A band only changes with one of the same length. */
export function stepLoad(e: Needs, gear: Gear | null, load: Load, by: 1 | -1): Load | null {
  const kind = load.split(':')[0]
  if (!kind) return null
  const own = ownLoads(e, gear).filter((l) => l.startsWith(`${kind}:`))
  const at = own.indexOf(load)
  if (at >= 0) return own[at + by] ?? null
  // Not among one's own any more: the nearest on that side.
  const kg = kgOf(load)
  if (kg === null) return null
  const side = own.filter((l) => ((kgOf(l) ?? 0) - kg) * by > 0)
  return (by === 1 ? side[0] : side[side.length - 1]) ?? null
}
