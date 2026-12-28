// Esercizi (ES1): static, typed exercise library. Local-only data: no Dexie, no sync, no network.

export type Pt = readonly [x: number, y: number]

/** Which way a joint points: the side of the shoulder→hand (or hip→ankle) line, as seen on screen. */
export type Bend = 'left' | 'right'

export interface Limb {
  /** Hand or ankle. Elbow and knee are worked out from the fixed bone lengths (skeleton.ts). */
  end: Pt
  bend: Bend
  /** Only for a limb seen end-on (front view), where the drawn bones are shorter than the real ones. */
  joint?: Pt
}

/** One position of the figure, in a 200×140 box with the floor at y = 128. */
export interface Pose {
  view: 'side' | 'front'
  head: Pt
  shoulder: Pt
  hip: Pt
  /** Side view: how far the middle of the back moves, up (negative) or down (positive). */
  spine?: number
  /** One entry = both limbs together; two = near and far (side) or left and right on screen (front). */
  arms: readonly Limb[]
  legs: readonly Limb[]
  /** Direction of the toes, in degrees (0 = right, 90 = down); one per leg, default 0. */
  toes?: readonly number[]
  /** Direction of the hands, in degrees, one per arm: only where the wrist matters. */
  hands?: readonly number[]
  /** Elastic bands, each a line through these points. */
  bands?: readonly (readonly Pt[])[]
  /** Movement arrows, from → to. */
  arrows?: readonly (readonly [from: Pt, to: Pt])[]
  /** A door or wall the band is fixed to: x of its edge. */
  wall?: number
  /** A chair or low bench: the middle of its top. */
  seat?: Pt
  /** Seen from above (lying down): a mat instead of the floor line. */
  above?: boolean
}

/** A hand seen from the back, for finger work: 0 = fingertips together, 1 = wide open. */
export interface HandPose {
  view: 'hand'
  open: number
}

export interface Position {
  /** Short label under the drawing. */
  label: string
  pose: Pose | HandPose
}

export const GROUPS = ['forza', 'mobilita', 'arrampicata'] as const
export type Group = (typeof GROUPS)[number]
export const GROUP_LABELS: Record<Group, string> = {
  forza: 'Forza',
  mobilita: 'Mobilità e stretching',
  arrampicata: 'Arrampicata',
}

/** The owner has these only (2026-12-27): an exercise that needs anything else does not go in. */
export const EQUIPMENT = ['corpo', 'elastico'] as const
export type Equipment = (typeof EQUIPMENT)[number]
export const EQUIPMENT_LABELS: Record<Equipment, string> = { corpo: 'Corpo libero', elastico: 'Elastico' }

export const MUSCLES = [
  'petto',
  'spalle',
  'cuffia',
  'trapezio',
  'dorsali',
  'bicipiti',
  'tricipiti',
  'avambracci',
  'estensori-dita',
  'addome',
  'obliqui',
  'lombari',
  'flessori-anca',
  'glutei',
  'quadricipiti',
  'adduttori',
  'femorali',
  'polpacci',
  'tibiali',
] as const
export type Muscle = (typeof MUSCLES)[number]
export const MUSCLE_LABELS: Record<Muscle, string> = {
  petto: 'Petto',
  spalle: 'Spalle',
  cuffia: 'Cuffia dei rotatori',
  trapezio: 'Trapezio e romboidi',
  dorsali: 'Dorsali',
  bicipiti: 'Bicipiti',
  tricipiti: 'Tricipiti',
  avambracci: 'Flessori dell’avambraccio',
  'estensori-dita': 'Estensori delle dita',
  addome: 'Addome',
  obliqui: 'Obliqui',
  lombari: 'Lombari',
  'flessori-anca': 'Flessori dell’anca',
  glutei: 'Glutei',
  quadricipiti: 'Quadricipiti',
  adduttori: 'Adduttori',
  femorali: 'Femorali',
  polpacci: 'Polpacci',
  tibiali: 'Tibiali (davanti alla gamba)',
}

export interface Exercise {
  id: string
  name: string
  /** The first is its main group; the others list it too. */
  groups: readonly Group[]
  equipment: Equipment
  summary: string
  /** Muscles that do the work, or that are stretched when `stretch` is set. */
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  stretch?: boolean
  positions: readonly Position[]
  steps: readonly string[]
  mistakes: readonly string[]
  /** How much to do, in plain words. */
  dose: string
  easier: string
  harder: string
  /** When to stop or skip it. */
  stop: string
}
