import { usePersistedState } from '../../lib/safeStorage'
import { EQUIPMENT_LABELS, HARDNESS, type Equipment, type Exercise, type Hardness, type StartWeight } from './types'

// "Cosa hai" (ES13): which bands (length, hardness) and kettlebells the person has. Kept on this device only (localStorage), no sync.

export const LOOPS = ['lungo', 'corto'] as const
export type Loop = (typeof LOOPS)[number]
export const LOOP_LABELS: Record<Loop, string> = { lungo: 'Lungo (circa 1 m)', corto: 'Corto (circa 30 cm)' }

/** The kilos are those printed on Decathlon's long bands: the pull at double length. Short ones say light / medium / hard. */
export const HARDNESS_LABELS: Record<Loop, Record<Hardness, string>> = {
  lungo: { leggero: 'Leggero (5-15 kg)', medio: 'Medio (25 kg)', duro: 'Duro (35 kg o più)' },
  corto: { leggero: 'Leggero', medio: 'Medio', duro: 'Duro' },
}

/** Common kettlebell weights, in kg. */
export const BELL_KG = [4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32] as const

export interface Gear {
  loops: Loop[]
  /** For each length, the bands they have; empty = not said. */
  hardness: Record<Loop, Hardness[]>
  /** Kettlebells in kg, lightest first. */
  bells: number[]
}

export const NO_GEAR: Gear = { loops: [], hardness: { lungo: [], corto: [] }, bells: [] }

/** null = never chosen: every exercise shows. */
export function sanitizeGear(raw: unknown): Gear | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { loops, hardness, bells } = raw as {
    loops?: unknown
    hardness?: Partial<Record<Loop, unknown>>
    bells?: unknown
  }
  const levels = (l: Loop) => {
    const own = hardness?.[l]
    return Array.isArray(own) ? HARDNESS.filter((h) => own.includes(h)) : []
  }
  return {
    loops: Array.isArray(loops) ? LOOPS.filter((l) => loops.includes(l)) : [],
    hardness: { lungo: levels('lungo'), corto: levels('corto') },
    bells: Array.isArray(bells) ? BELL_KG.filter((k) => bells.includes(k)) : [],
  }
}

export const GEAR_KEY = 'dashboard:esercizi-gear'
export const useGear = () => usePersistedState<Gear | null>(GEAR_KEY, null, sanitizeGear)

export function hasEquipment(gear: Gear | null, equipment: Equipment): boolean {
  if (!gear || equipment === 'corpo') return true
  return equipment === 'elastico' ? gear.loops.length > 0 : gear.bells.length > 0
}

/** A long loop does for every band exercise (it can be shortened with a turn); a short one only for some. */
export function canDo(gear: Gear | null, e: Pick<Exercise, 'equipment' | 'shortLoop'>): boolean {
  if (!hasEquipment(gear, e.equipment)) return false
  return !gear || e.equipment !== 'elastico' || gear.loops.includes('lungo') || e.shortLoop === true
}

const list = (words: readonly (string | number)[]) =>
  words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} e ${words[words.length - 1]}`

export function gearSummary(gear: Gear | null): string {
  if (!gear) return 'non scelto, vedi tutti gli esercizi'
  const parts = [
    ...gear.loops.map((l) => `elastico ${l}${gear.hardness[l].length > 0 ? ` (${list(gear.hardness[l])})` : ''}`),
    gear.bells.length > 0 && `kettlebell ${list(gear.bells)} kg`,
  ].filter((p) => p !== false)
  return parts.length > 0 ? parts.join(', ') : 'solo corpo libero'
}

export function equipmentText(e: Pick<Exercise, 'equipment' | 'shortLoop'>): string {
  const label = EQUIPMENT_LABELS[e.equipment]
  if (e.equipment !== 'elastico') return label
  return `${label}: anello lungo${e.shortLoop ? ' o corto' : ''}`
}

/** Which band to start with, among those the person has that fit the exercise. */
export function bandText(e: Pick<Exercise, 'shortLoop'> & { band: Hardness }, gear: Gear | null): string {
  const start = HARDNESS.indexOf(e.band)
  const own = HARDNESS.filter((h) =>
    LOOPS.some((l) => (l === 'lungo' || e.shortLoop) && gear?.loops.includes(l) && gear.hardness[l].includes(h)),
  )
  const softest = own[0]
  if (softest === undefined) return `Comincia con uno ${e.band}.`
  const first = own.filter((h) => HARDNESS.indexOf(h) <= start).pop()
  if (first === undefined)
    return `Il tuo più morbido è ${softest}, più del ${e.band} consigliato per cominciare: tendilo poco, o fai l’esercizio senza.`
  const next = own.filter((h) => HARDNESS.indexOf(h) > HARDNESS.indexOf(first))
  return `Comincia con quello ${first}${next.length > 0 ? `, più avanti ${list(next)}` : ''}.`
}

/** Which weight to start with, among those the person has. */
export function weightText({ start, max = Infinity, note }: StartWeight, gear: Gear | null): string {
  const bells = gear?.bells ?? []
  if (bells.length === 0) return `Comincia con circa ${start} kg. ${note}`
  const usable = bells.filter((k) => k <= max)
  const lightest = usable[0]
  if (lightest === undefined) return `I tuoi kettlebell sono troppo pesanti per questo esercizio: al massimo ${max} kg.`
  const first = usable.filter((k) => k <= start).pop()
  if (first === undefined)
    return `Il tuo più leggero è da ${lightest} kg, più degli ${start} consigliati per cominciare: usalo solo se sei già allenato. ${note}`
  const next = usable.filter((k) => k > first)
  return `Comincia con ${first} kg${next.length > 0 ? `, più avanti ${list(next)}` : ''}. ${note}`
}
