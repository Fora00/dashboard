// Esercizi (ES8): ready-made sets of exercises already in the library. Fixed lists, read-only, offline.
//
// How the minutes are counted: `rounds × work + (rounds - 1) × rest` for every exercise, plus CHANGE_SECONDS to get
// into position. `work` is one round in seconds, both sides together: about 3 s a repetition (5 s when slow or with a
// hold), 5 s a breath, held times as written. The optional band additions are not counted.

export const CHANGE_SECONDS = 15

export interface SetItem {
  id: string
  /** What to do here, within the dose of the exercise page (fewer rounds are fine). */
  dose: string
  rounds: number
  /** Seconds of one round, both sides included. */
  work: number
  /** Seconds of pause between rounds. */
  rest: number
}

export interface ExerciseSet {
  id: string
  name: string
  summary: string
  /** The stated time; sets.test.ts checks that the items add up to it. */
  minutes: number
  note?: string
  /** No equipment: at most a chair, wall, sofa or books. In order. */
  items: readonly SetItem[]
  /** Band only, "if you have it": never needed, not in the minutes. */
  extras?: readonly Pick<SetItem, 'id' | 'dose'>[]
}

export const itemSeconds = (i: SetItem): number => CHANGE_SECONDS + i.rounds * i.work + (i.rounds - 1) * i.rest

export const setSeconds = (s: ExerciseSet): number => s.items.reduce((sum, i) => sum + itemSeconds(i), 0)

const item = (id: string, dose: string, rounds: number, work: number, rest = 0): SetItem => ({
  id,
  dose,
  rounds,
  work,
  rest,
})

export const SETS: readonly ExerciseSet[] = [
  {
    id: 'riscaldamento-arrampicata',
    name: 'Riscaldamento prima di arrampicare',
    summary: 'Movimenti, non allungamenti tenuti: polsi, anche, schiena e spalle.',
    minutes: 11,
    note: 'Se puoi, comincia con qualche minuto di cammino svelto. Poi fai i primi tiri o blocchi facili.',
    items: [
      item('cerchi-polsi', '10 cerchi per verso, poi apri e chiudi le dita.', 1, 60),
      item('slanci-gamba', '10 per gamba, partendo piccolo.', 1, 60),
      item('gatto-mucca', '8 respiri lenti.', 1, 40),
      item('rotazioni-schiena', '6 per lato, lente.', 1, 60),
      item('squat', '1 serie da 10, senza fatica.', 1, 30),
      item('anche-90-90', '8 per lato, lente.', 1, 80),
      item('angeli-muro', '1 serie da 8.', 1, 40),
      item('piegamenti-scapolari', '1 serie da 10.', 1, 30),
      item('squat-laterale', '2 serie da 5 per lato. Pausa 45 secondi.', 2, 50, 45),
    ],
    extras: [
      { id: 'apertura-dita-elastico', dose: '1 serie da 15 per mano.' },
      { id: 'rotazione-esterna-elastico', dose: '1 serie da 12, elastico leggero.' },
    ],
  },
  {
    id: 'dopo-arrampicata',
    name: 'Dopo l’arrampicata: scarico e allungamento',
    summary: 'Avambracci, petto, schiena e anche, con calma.',
    minutes: 13,
    items: [
      item('allungamento-avambracci', '30 secondi per posizione, 2 volte.', 2, 60, 10),
      item('petto-muro', '30 secondi per lato, 2 volte.', 2, 60, 10),
      item('dorsali-sedia', '30 secondi, 2 volte.', 2, 30, 10),
      item('posizione-bambino', '8 respiri lenti.', 1, 40),
      item('figura-quattro', '30 secondi per lato, 2 volte.', 2, 60, 10),
      item('farfalla', '45 secondi, 2 volte.', 2, 45, 10),
      item('torsione-sdraiato', '6 respiri per lato.', 1, 60),
    ],
    extras: [{ id: 'apertura-dita-elastico', dose: '2 serie da 15 per mano.' }],
  },
  {
    id: 'schiena-spalle-computer',
    name: 'Schiena e spalle dopo il computer',
    summary: 'Collo, petto e parte alta della schiena, senza sforzi forti.',
    minutes: 12,
    items: [
      item('allungamento-collo', '20 secondi per lato, 2 volte.', 2, 40, 10),
      item('estensione-dorso-sedia', '8 volte, lente.', 1, 40),
      item('petto-muro', '30 secondi per lato, 2 volte.', 2, 60, 10),
      item('angeli-muro', '2 serie da 8. Pausa 30 secondi.', 2, 40, 30),
      item('libro-aperto', '6 per lato, con un respiro in apertura.', 1, 70),
      item('gatto-mucca', '8 respiri lenti.', 1, 40),
      item('ytw', '2 serie da 6 per lettera. Pausa 30 secondi.', 2, 60, 30),
    ],
    extras: [{ id: 'apertura-elastico-petto', dose: '2 serie da 12, elastico leggero.' }],
  },
  {
    id: 'forza-15',
    name: 'Forza in 15 minuti, tutto il corpo',
    summary: 'Gambe, spinta, schiena e addome. Servono solo il pavimento e un po’ di spazio.',
    minutes: 15,
    note: 'Chiudi ogni serie quando ne faresti ancora 1 o 2.',
    items: [
      item('ponte-glutei', '1 serie da 12.', 1, 40),
      item('squat', '2 serie da 12. Pausa 60 secondi.', 2, 36, 60),
      item('piegamenti', '2 serie da 8. Pausa 75 secondi.', 2, 25, 75),
      item('affondi-indietro', '2 serie da 8 per gamba. Pausa 45 secondi.', 2, 50, 45),
      item('angeli-pancia', '2 serie da 8. Pausa 30 secondi.', 2, 35, 30),
      item('dead-bug', '2 serie da 6 per lato. Pausa 30 secondi.', 2, 50, 30),
      item('plank', '2 volte da 30 secondi. Pausa 30 secondi.', 2, 30, 30),
    ],
    extras: [{ id: 'rematore-elastico', dose: '2 serie da 12.' }],
  },
  {
    id: 'arrampicata-casa',
    name: 'Arrampicata a casa: addome, spalle e dita',
    summary: 'Tensione del corpo e spalle solide; per le dita serve l’elastico.',
    minutes: 15,
    note: 'Senza elastico le dita non si allenano: qui ci sono solo mobilità e allungamento di polsi e avambracci.',
    items: [
      item('cerchi-polsi', '10 cerchi per verso.', 1, 60),
      item('piegamenti-scapolari', '2 serie da 10. Pausa 45 secondi.', 2, 30, 45),
      item('scivolate-muro', '2 serie da 10. Pausa 45 secondi.', 2, 40, 45),
      item('hollow-body', '3 volte da 20 secondi. Pausa 45 secondi.', 3, 20, 45),
      item('ytw', '1 serie da 6 per lettera.', 1, 60),
      item('tirata-gomiti-terra', '2 serie da 8. Pausa 45 secondi.', 2, 40, 45),
      item('plank-tocco-spalle', '2 serie da 6 per lato. Pausa 45 secondi.', 2, 36, 45),
      item('allungamento-avambracci', '30 secondi per posizione, 1 volta.', 1, 60),
    ],
    extras: [
      { id: 'apertura-dita-elastico', dose: '2 serie da 15 per mano.' },
      { id: 'estensione-polsi-elastico', dose: '2 serie da 12 per mano.' },
      { id: 'flessione-polsi-elastico', dose: '2 serie da 12 per mano.' },
    ],
  },
  {
    id: 'anche-aperte',
    name: 'Anche aperte',
    summary: 'Prima si muovono, poi si allungano: utile anche per la parete.',
    minutes: 14,
    items: [
      item('slanci-gamba', '10 per gamba, partendo piccolo.', 1, 60),
      item('squat-rana', '2 serie da 8. Pausa 30 secondi.', 2, 40, 30),
      item('anche-90-90', '8 per lato, lente.', 1, 80),
      item('affondo-flessori', '30 secondi per lato, 2 volte.', 2, 60, 10),
      item('figura-quattro', '30 secondi per lato, 2 volte.', 2, 60, 10),
      item('rana', '45 secondi, 2 volte.', 2, 45, 15),
      item('farfalla', '45 secondi, 2 volte.', 2, 45, 10),
    ],
  },
  {
    id: 'addome-10',
    name: 'Addome in 10 minuti',
    summary: 'Davanti e sui fianchi, tenendo ferma la schiena.',
    minutes: 10,
    items: [
      item('dead-bug', '2 serie da 6 per lato. Pausa 30 secondi.', 2, 50, 30),
      item('bird-dog', '1 serie da 6 per lato.', 1, 48),
      item('crunch-inverso', '2 serie da 10. Pausa 30 secondi.', 2, 30, 30),
      item('plank', '3 volte da 30 secondi. Pausa 30 secondi.', 3, 30, 30),
      item('plank-laterale', '2 volte da 20 secondi per lato. Pausa 15 secondi.', 2, 40, 15),
    ],
  },
  {
    id: 'mattina-5',
    name: 'Mattina: 5 minuti per svegliarsi',
    summary: 'Piano, dal pavimento a in piedi.',
    minutes: 5,
    items: [
      item('torsione-sdraiato', '5 respiri per lato.', 1, 50),
      item('ponte-glutei', '1 serie da 12.', 1, 36),
      item('gatto-mucca', '8 respiri lenti.', 1, 40),
      item('bird-dog', '1 serie da 6 per lato.', 1, 48),
      item('inclinazione-laterale', '4 respiri per lato.', 1, 40),
    ],
  },
]

export const setById = (id: string | null | undefined): ExerciseSet | undefined => SETS.find((s) => s.id === id)
