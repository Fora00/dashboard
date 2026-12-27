import { normalize } from '../../lib/fuzzy'
import { MUSCLE_LABELS, type Equipment, type Exercise, type Group, type Muscle } from './types'

export const EXERCISES: readonly Exercise[] = [
  {
    id: 'piegamenti',
    name: 'Piegamenti sulle braccia',
    groups: ['forza', 'arrampicata'],
    equipment: 'corpo',
    summary: 'La spinta di base; per chi arrampica bilancia tutto il tirare.',
    primary: ['petto', 'tricipiti'],
    secondary: ['spalle', 'addome'],
    positions: [
      {
        label: 'Braccia tese, corpo in linea',
        pose: {
          view: 'side',
          head: [151, 80],
          shoulder: [138, 88],
          hip: [103.9, 99.3],
          arms: [{ end: [138, 126], bend: 'left' }],
          legs: [{ end: [47, 118], bend: 'right', joint: [75.5, 108.6] }],
          toes: [70],
        },
      },
      {
        label: 'Petto vicino al pavimento',
        pose: {
          view: 'side',
          head: [157, 108],
          shoulder: [142.8, 112],
          hip: [106.9, 114.2],
          arms: [{ end: [138, 126], bend: 'left' }],
          legs: [{ end: [47, 118], bend: 'right' }],
          toes: [70],
          arrows: [
            [
              [170, 84],
              [170, 106],
            ],
          ],
        },
      },
    ],
    steps: [
      'Mani a terra poco più larghe delle spalle, dita in avanti.',
      'Stringi glutei e addome: testa, schiena e gambe fanno una linea sola.',
      'Scendi in 2-3 secondi, con i gomiti a circa 45° dal busto.',
      'Fermati poco sopra il pavimento, poi spingi fino a distendere le braccia.',
    ],
    mistakes: [
      'Il bacino cade o sale: stringi i glutei, o passa alla versione più facile.',
      'Gomiti aperti a T: caricano di più la spalla.',
      'Mezza discesa: meglio poche ripetizioni complete.',
    ],
    dose: '3 serie da 6-12, con 1-2 minuti di pausa.',
    easier: 'Mani su un tavolo o contro il muro: più sei in piedi, più è facile.',
    harder: 'Elastico dietro la schiena, tenuto sotto le mani, oppure discesa in 5 secondi.',
    stop: 'Fermati se senti dolore davanti alla spalla o al polso.',
  },
  {
    id: 'rematore-elastico',
    name: 'Rematore seduto con elastico',
    groups: ['forza'],
    equipment: 'elastico',
    summary: 'Tirare verso di sé: schiena e braccia, senza sbarra.',
    primary: ['dorsali', 'trapezio'],
    secondary: ['bicipiti', 'spalle'],
    positions: [
      {
        label: 'Braccia tese, elastico ai piedi',
        pose: {
          view: 'side',
          head: [82, 67],
          shoulder: [80, 82],
          hip: [78, 118],
          arms: [{ end: [115, 96], bend: 'left' }],
          legs: [{ end: [136, 120], bend: 'right' }],
          toes: [-80],
          bands: [
            [
              [115, 96],
              [139, 114],
            ],
          ],
        },
      },
      {
        label: 'Gomiti indietro, scapole vicine',
        pose: {
          view: 'side',
          head: [80, 67],
          shoulder: [78, 82],
          hip: [78, 118],
          arms: [{ end: [88, 104], bend: 'left' }],
          legs: [{ end: [136, 120], bend: 'right' }],
          toes: [-80],
          bands: [
            [
              [88, 104],
              [139, 114],
            ],
          ],
          arrows: [
            [
              [116, 88],
              [96, 92],
            ],
          ],
        },
      },
    ],
    steps: [
      'Siediti a terra, gambe quasi tese, elastico attorno alla pianta dei piedi.',
      'Schiena dritta, spalle basse, un capo per mano.',
      'Tira verso l’ombelico: prima le scapole, poi i gomiti, vicini al busto.',
      'Resta un secondo, poi torna avanti piano, senza farti tirare.',
    ],
    mistakes: [
      'Dondolare con il busto per aiutarsi.',
      'Spalle che salgono verso le orecchie.',
      'Lasciare tornare l’elastico di colpo.',
    ],
    dose: '3 serie da 10-15.',
    easier: 'Elastico più leggero, o preso più lontano dai piedi.',
    harder: 'Elastico più corto, o 3 secondi fermo con le scapole vicine.',
    stop: 'Controlla che l’elastico non sia rovinato e non scivoli dai piedi. Fermati se senti dolore alla schiena.',
  },
  {
    id: 'gatto-mucca',
    name: 'Gatto e mucca',
    groups: ['mobilita'],
    equipment: 'corpo',
    summary: 'Muove tutta la schiena, piano: buono al mattino e come riscaldamento.',
    primary: ['lombari'],
    secondary: ['addome', 'trapezio'],
    positions: [
      {
        label: 'Gatto: schiena in alto',
        pose: {
          view: 'side',
          head: [145, 101],
          shoulder: [130, 88],
          hip: [94, 95],
          spine: -13,
          arms: [{ end: [130, 126], bend: 'left' }],
          legs: [{ end: [64, 125], bend: 'right' }],
          toes: [180],
          arrows: [
            [
              [110, 66],
              [110, 52],
            ],
          ],
        },
      },
      {
        label: 'Mucca: pancia verso terra',
        pose: {
          view: 'side',
          head: [144, 77],
          shoulder: [130, 88],
          hip: [94, 95],
          spine: 13,
          arms: [{ end: [130, 126], bend: 'left' }],
          legs: [{ end: [64, 125], bend: 'right' }],
          toes: [180],
          arrows: [
            [
              [110, 74],
              [110, 88],
            ],
          ],
        },
      },
    ],
    steps: [
      'A quattro zampe: mani sotto le spalle, ginocchia sotto le anche.',
      'Espira e spingi la schiena verso il soffitto, mento verso il petto.',
      'Inspira e lascia scendere la pancia, petto in avanti, sguardo poco più su.',
      'Passa da una all’altra lentamente, seguendo il respiro.',
    ],
    mistakes: ['Andare veloce.', 'Muovere solo il collo.', 'Piegare i gomiti invece di muovere la schiena.'],
    dose: '8-10 respiri lenti.',
    easier: 'Da seduto su una sedia, mani sulle ginocchia.',
    harder: 'Muovi una vertebra alla volta, partendo dal bacino.',
    stop: 'Resta dove non fa male. Fermati se il dolore scende lungo una gamba o un braccio.',
  },
  {
    id: 'affondo-flessori',
    name: 'Allungamento dei flessori dell’anca',
    groups: ['mobilita'],
    equipment: 'corpo',
    summary: 'Apre il davanti dell’anca, che si accorcia stando seduti.',
    primary: ['flessori-anca'],
    secondary: ['quadricipiti'],
    stretch: true,
    positions: [
      {
        label: 'Mezzo inginocchiato, busto dritto',
        pose: {
          view: 'side',
          head: [92, 45],
          shoulder: [91, 60],
          hip: [90, 96],
          arms: [{ end: [115, 88], bend: 'left' }],
          legs: [
            { end: [120, 122], bend: 'right' },
            { end: [60, 125], bend: 'right' },
          ],
          toes: [0, 180],
        },
      },
      {
        label: 'Bacino in avanti',
        pose: {
          view: 'side',
          head: [104, 48],
          shoulder: [103, 63],
          hip: [102, 99],
          arms: [{ end: [130, 88], bend: 'left' }],
          legs: [
            { end: [120, 122], bend: 'right' },
            { end: [60, 125], bend: 'right' },
          ],
          toes: [0, 180],
          arrows: [
            [
              [66, 88],
              [86, 88],
            ],
          ],
        },
      },
    ],
    steps: [
      'Un ginocchio a terra, su qualcosa di morbido, l’altro piede davanti.',
      'Stringi il gluteo della gamba dietro e porta il pube verso l’alto.',
      'Senza inarcare la schiena, sposta il bacino in avanti di pochi centimetri.',
      'Tieni e respira, poi cambia gamba.',
    ],
    mistakes: [
      'Inarcare la schiena: sembra più profondo, ma l’anca non si allunga.',
      'Lasciare il gluteo molle.',
      'Molleggiare.',
    ],
    dose: '30-45 secondi per lato, 2 volte.',
    easier: 'Una mano su una sedia e meno spostamento in avanti.',
    harder: 'Alza il braccio del lato della gamba dietro e inclinati appena dall’altra parte.',
    stop: 'Deve tirare, non pungere. Fermati se fa male il ginocchio o l’inguine.',
  },
  {
    id: 'rotazione-esterna-elastico',
    name: 'Rotazione esterna con elastico',
    groups: ['arrampicata', 'forza'],
    equipment: 'elastico',
    summary: 'Rinforza la parte dietro della spalla, poco usata quando si arrampica.',
    primary: ['cuffia'],
    secondary: ['spalle', 'trapezio'],
    positions: [
      {
        label: 'Gomiti ai fianchi, mani davanti',
        pose: {
          view: 'front',
          head: [100, 16],
          shoulder: [100, 32],
          hip: [100, 68],
          arms: [
            { end: [92, 54], bend: 'left', joint: [83, 51] },
            { end: [108, 54], bend: 'right', joint: [117, 51] },
          ],
          legs: [
            { end: [87, 126], bend: 'left', joint: [90, 97] },
            { end: [113, 126], bend: 'right', joint: [110, 97] },
          ],
          toes: [160, 20],
          bands: [
            [
              [92, 54],
              [108, 54],
            ],
          ],
        },
      },
      {
        label: 'Mani verso fuori, gomiti fermi',
        pose: {
          view: 'front',
          head: [100, 16],
          shoulder: [100, 32],
          hip: [100, 68],
          arms: [
            { end: [65, 53], bend: 'left', joint: [83, 51] },
            { end: [135, 53], bend: 'right', joint: [117, 51] },
          ],
          legs: [
            { end: [87, 126], bend: 'left', joint: [90, 97] },
            { end: [113, 126], bend: 'right', joint: [110, 97] },
          ],
          toes: [160, 20],
          bands: [
            [
              [65, 53],
              [135, 53],
            ],
          ],
          arrows: [
            [
              [58, 53],
              [42, 53],
            ],
            [
              [142, 53],
              [158, 53],
            ],
          ],
        },
      },
    ],
    steps: [
      'In piedi, gomiti piegati a 90° e fermi contro i fianchi, palmi in su.',
      'Tieni l’elastico tra le mani, già un po’ teso.',
      'Apri le mani verso fuori, senza staccare i gomiti.',
      'Fermati un secondo e torna in 3 secondi.',
    ],
    mistakes: [
      'Staccare i gomiti dal busto.',
      'Piegare i polsi invece di ruotare la spalla.',
      'Elastico troppo duro: qui serve controllo, non forza.',
    ],
    dose: '2-3 serie da 12-15, elastico leggero.',
    easier: 'Un braccio alla volta, con l’elastico più lento.',
    harder: 'Tieni 5 secondi in apertura.',
    stop: 'Fermati se senti dolore o uno scatto doloroso nella spalla.',
  },
  {
    id: 'apertura-dita-elastico',
    name: 'Apertura delle dita con elastico',
    groups: ['arrampicata'],
    equipment: 'elastico',
    summary: 'Il contrario dello stringere la presa: bilancia dita e avambracci.',
    primary: ['estensori-dita'],
    secondary: [],
    positions: [
      { label: 'Punte vicine, elastico attorno', pose: { view: 'hand', open: 0 } },
      { label: 'Dita aperte a ventaglio', pose: { view: 'hand', open: 1 } },
    ],
    steps: [
      'Avvicina le punte delle cinque dita e metti l’elastico attorno, vicino alle unghie.',
      'Apri tutte le dita insieme, più che puoi.',
      'Resta aperto 2 secondi.',
      'Chiudi piano, senza farti chiudere dall’elastico.',
    ],
    mistakes: ['Aprire solo pollice e indice.', 'Piegare il polso.', 'Lasciar chiudere l’elastico di colpo.'],
    dose: '2-3 serie da 15-20 per mano, anche dopo aver arrampicato.',
    easier: 'Un elastico sottile, o nessun elastico.',
    harder: 'Due elastici, o 5 secondi in apertura.',
    stop: 'Fermati se senti dolore alle dita o al gomito.',
  },
]

export const exerciseById = (id: string): Exercise | undefined => EXERCISES.find((e) => e.id === id)

export interface ExerciseFilter {
  group?: Group | undefined
  muscle?: Muscle | undefined
  equipment?: Equipment | undefined
}

/** Every word of the query must be in the name, the summary or a muscle; main muscles come first when filtering. */
export function searchExercises(query: string, { group, muscle, equipment }: ExerciseFilter = {}): Exercise[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const found = EXERCISES.filter((e) => {
    if (group && !e.groups.includes(group)) return false
    if (equipment && e.equipment !== equipment) return false
    if (muscle && !e.primary.includes(muscle) && !e.secondary.includes(muscle)) return false
    const text = normalize(
      [e.name, e.summary, ...[...e.primary, ...e.secondary].map((m) => MUSCLE_LABELS[m])].join(' '),
    )
    return words.every((w) => text.includes(w))
  })
  if (!muscle) return found
  return found.sort((a, b) => Number(b.primary.includes(muscle)) - Number(a.primary.includes(muscle)))
}
