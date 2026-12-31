// What each exercise is for in a workout: the proposal (build.ts) picks one per slot, in this order, skipping what the
// person does not have or has discarded. Every exercise of the library is in one slot or in ADVANCED (build.test.ts).

const SLOTS_DEF = {
  // Moving, before the work.
  'muovi-schiena': ['gatto-mucca', 'rotazioni-schiena', 'rotolata-in-piedi'],
  'muovi-anche': ['slanci-gamba', 'anche-90-90', 'squat-rana', 'ginocchio-muro'],
  'muovi-spalle': ['angeli-muro', 'scivolate-muro', 'estensione-dorso-sedia', 'passaggi-elastico', 'halo-kettlebell'],
  'muovi-polsi': ['cerchi-polsi'],
  // Work.
  gambe: ['goblet-squat', 'squat-elastico', 'squat', 'squat-muro', 'squat-rematore-elastico'],
  'una-gamba': ['affondi-indietro', 'affondi-kettlebell', 'squat-laterale', 'affondo-elastico', 'piede-alto'],
  'dietro-gambe': [
    'stacco-kettlebell',
    'stacco-rumeno-elastico',
    'hip-thrust',
    'ponte-glutei',
    'ponte-kettlebell',
    'leg-curl-elastico',
  ],
  fianchi: ['camminata-laterale-elastico', 'abduzione-elastico', 'slanci-indietro', 'calcio-indietro-elastico'],
  caviglie: ['polpacci', 'equilibrio-una-gamba', 'tibiali-muro'],
  spinta: ['piegamenti', 'spinta-petto-elastico', 'spinta-terra-kettlebell'],
  sopra: ['spinta-kettlebell', 'spinte-sopra-elastico', 'alzate-laterali-elastico'],
  tirata: [
    'rematore-kettlebell',
    'rematore-elastico',
    'tirata-alto-elastico',
    'rematore-piegato-elastico',
    'tirata-scapolare-elastico',
    'tirata-gomiti-terra',
    'angeli-pancia',
  ],
  scapole: [
    'face-pull-elastico',
    'apertura-elastico-petto',
    'ytw',
    'rotazione-esterna-elastico',
    'piegamenti-scapolari',
    'diagonale-elastico',
    'rotazione-interna-elastico',
  ],
  braccia: ['curl-elastico', 'tricipiti-elastico', 'tricipiti-testa-elastico'],
  addome: [
    'dead-bug',
    'plank',
    'crunch-inverso',
    'bird-dog',
    'mountain-climber',
    'hollow-body',
    'orso',
    'plank-tocco-spalle',
    'crunch-ginocchio-elastico',
    'bicicletta-elastico',
    'ginocchio-alto-elastico',
    'alzate-gambe',
  ],
  obliqui: [
    'plank-laterale',
    'pallof-press',
    'camminata-kettlebell',
    'taglialegna-alto',
    'taglialegna-basso',
    'fianchi-elastico',
  ],
  dita: ['apertura-dita-elastico', 'estensione-polsi-elastico', 'flessione-polsi-elastico', 'pronazione-elastico'],
  // Stretching, at the end.
  'allunga-avambracci': ['allungamento-avambracci'],
  'allunga-anche': [
    'affondo-flessori',
    'figura-quattro',
    'farfalla',
    'rana',
    'squat-profondo',
    'piccione',
    'bambino-felice',
    'divaricata-terra',
  ],
  'allunga-gambe': [
    'allungamento-femorali',
    'polpacci-muro',
    'quadricipiti-in-piedi',
    'cane-testa-giu',
    'piegamento-seduto',
    'dita-piedi',
  ],
  'allunga-petto': ['petto-muro', 'dorsali-sedia', 'allungamento-collo'],
  'allunga-schiena': [
    'posizione-bambino',
    'libro-aperto',
    'torsione-sdraiato',
    'filo-ago',
    'inclinazione-laterale',
    'ginocchia-petto',
    'cobra',
  ],
} as const satisfies Record<string, readonly string[]>

export type Slot = keyof typeof SLOTS_DEF
export const SLOTS: Record<Slot, readonly string[]> = SLOTS_DEF

/** Never proposed: they ask for strength, balance or practice first. One can still add them by hand. */
export const ADVANCED: ReadonlySet<string> = new Set([
  'swing-kettlebell',
  'alzata-turca',
  'stacco-una-gamba-kettlebell',
  'squat-una-gamba',
  'squat-bulgaro',
  'pike',
  'piegamenti-stretti',
  'piegamenti-elastico',
  'dip-sedia',
  'chaturanga',
  'femorali-scivolati',
  'plank-rovesciato',
  'plank-braccio-gamba',
  'plank-adduttori',
  'l-sit',
  'compressione-seduto',
])

const SLOT_OF: ReadonlyMap<string, Slot> = new Map(
  (Object.keys(SLOTS) as Slot[]).flatMap((s) => SLOTS[s].map((id): [string, Slot] => [id, s])),
)
export const slotOf = (id: string): Slot | undefined => SLOT_OF.get(id)

const HEAVY: ReadonlySet<Slot> = new Set(['gambe', 'una-gamba', 'dietro-gambe', 'spinta', 'sopra', 'tirata'])

/** Seconds of pause between sets: long after the big movements, short after small ones, a breath between stretches. */
export function restSeconds(id: string): number {
  if (ADVANCED.has(id)) return 90
  const slot = slotOf(id)
  if (slot === undefined) return 60
  if (slot.startsWith('allunga')) return 10
  return HEAVY.has(slot) ? 75 : 45
}

/** The next exercise when one is at the top and there is no heavier load. Only pairs that the exercise pages name
 *  ("passa al goblet squat o allo squat bulgaro", "Più facile: ponte per i glutei"…). */
export const HARDER: Readonly<Record<string, readonly string[]>> = {
  squat: ['goblet-squat', 'squat-elastico', 'squat-bulgaro'],
  'affondi-indietro': ['squat-bulgaro', 'affondi-kettlebell', 'affondo-elastico'],
  'ponte-glutei': ['hip-thrust', 'ponte-kettlebell'],
  'hip-thrust': ['ponte-kettlebell'],
  piegamenti: ['piegamenti-elastico'],
  'bird-dog': ['plank-braccio-gamba'],
  'slanci-indietro': ['calcio-indietro-elastico'],
  'rematore-elastico': ['rematore-kettlebell'],
  'spinte-sopra-elastico': ['spinta-kettlebell'],
  'figura-quattro': ['piccione'],
}
