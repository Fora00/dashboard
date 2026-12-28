import type { Exercise } from '../types'

export const ARRAMPICATA: readonly Exercise[] = [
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
  {
    id: 'apertura-elastico-petto',
    name: 'Apertura dell’elastico davanti al petto',
    groups: ['arrampicata', 'forza'],
    equipment: 'elastico',
    summary: 'Riporta indietro le spalle: l’opposto della posizione in parete e al computer.',
    primary: ['trapezio', 'spalle'],
    secondary: ['cuffia'],
    positions: [
      {
        label: 'Braccia avanti, elastico teso',
        pose: {
          view: 'front',
          head: [100, 16],
          shoulder: [100, 32],
          hip: [100, 68],
          arms: [
            { end: [88, 44], bend: 'left', joint: [82, 40] },
            { end: [112, 44], bend: 'right', joint: [118, 40] },
          ],
          legs: [
            { end: [88, 126], bend: 'left' },
            { end: [112, 126], bend: 'right' },
          ],
          toes: [160, 20],
          bands: [
            [
              [88, 44],
              [112, 44],
            ],
          ],
        },
      },
      {
        label: 'Braccia aperte, elastico al petto',
        pose: {
          view: 'front',
          head: [100, 16],
          shoulder: [100, 32],
          hip: [100, 68],
          arms: [
            { end: [50, 37], bend: 'left' },
            { end: [150, 37], bend: 'right' },
          ],
          legs: [
            { end: [88, 126], bend: 'left' },
            { end: [112, 126], bend: 'right' },
          ],
          toes: [160, 20],
          bands: [
            [
              [50, 37],
              [100, 42],
              [150, 37],
            ],
          ],
          arrows: [
            [
              [44, 54],
              [28, 54],
            ],
            [
              [156, 54],
              [172, 54],
            ],
          ],
        },
      },
    ],
    steps: [
      'In piedi, braccia tese davanti al petto, elastico tra le mani.',
      'Spalle basse, gomiti appena morbidi.',
      'Apri le braccia finché l’elastico tocca il petto.',
      'Resta un secondo con le scapole vicine e torna in 3 secondi.',
    ],
    mistakes: ['Spalle che salgono.', 'Inarcare la schiena.', 'Tornare di colpo.'],
    dose: '3 serie da 12-15, elastico leggero.',
    easier: 'Mani più lontane tra loro.',
    harder: 'Mani più vicine, o 3 secondi in apertura.',
    stop: 'Fermati se senti dolore alla spalla.',
  },
  {
    id: 'face-pull-elastico',
    name: 'Tirata al viso con elastico',
    groups: ['arrampicata', 'forza'],
    equipment: 'elastico',
    summary: 'Il face pull: parte dietro delle spalle e scapole, per tenere le spalle sane.',
    primary: ['spalle', 'trapezio'],
    secondary: ['cuffia', 'bicipiti'],
    positions: [
      {
        label: 'Braccia tese verso la porta',
        pose: {
          view: 'side',
          head: [82, 17],
          shoulder: [81, 32],
          hip: [80, 68],
          arms: [{ end: [117, 27], bend: 'right' }],
          legs: [
            { end: [84, 126], bend: 'right' },
            { end: [70, 126], bend: 'right' },
          ],
          wall: 164,
          bands: [
            [
              [117, 27],
              [163, 22],
            ],
          ],
        },
      },
      {
        label: 'Mani ai lati del viso',
        pose: {
          view: 'side',
          head: [82, 17],
          shoulder: [81, 32],
          hip: [80, 68],
          arms: [{ end: [88, 20], bend: 'left', joint: [66, 27] }],
          legs: [
            { end: [84, 126], bend: 'right' },
            { end: [70, 126], bend: 'right' },
          ],
          wall: 164,
          bands: [
            [
              [88, 20],
              [163, 22],
            ],
          ],
          arrows: [
            [
              [132, 40],
              [112, 40],
            ],
          ],
        },
      },
    ],
    steps: [
      'Fissa l’elastico in una porta chiusa, all’altezza del viso, con un nodo dall’altra parte.',
      'Un passo indietro, braccia tese, elastico appena teso.',
      'Tira verso il viso con i gomiti alti e larghi, separando le mani.',
      'Resta un secondo: mani ai lati delle orecchie. Torna piano.',
    ],
    mistakes: ['Gomiti bassi: diventa un rematore.', 'Buttare indietro il busto.', 'Elastico troppo duro.'],
    dose: '3 serie da 12-15.',
    easier: 'Più vicino alla porta.',
    harder: 'Resta 3 secondi in fondo.',
    stop: 'Prova l’ancoraggio con uno strappo leggero: l’elastico punta al viso. Fermati se senti dolore alla spalla.',
  },
  {
    id: 'ytw',
    name: 'Y-T-W a pancia in giù',
    groups: ['arrampicata', 'mobilita'],
    equipment: 'corpo',
    summary: 'Tre lettere con le braccia: rinforza i muscoli piccoli attorno alle scapole.',
    primary: ['trapezio', 'cuffia'],
    secondary: ['spalle', 'lombari'],
    positions: [
      {
        label: 'Y (visto dall’alto)',
        pose: {
          view: 'front',
          above: true,
          head: [100, 27],
          shoulder: [100, 43],
          hip: [100, 79],
          arms: [
            { end: [68, 11], bend: 'left' },
            { end: [132, 11], bend: 'right' },
          ],
          legs: [
            { end: [91, 127], bend: 'left', joint: [92, 103] },
            { end: [109, 127], bend: 'right', joint: [108, 103] },
          ],
          toes: [95, 85],
        },
      },
      {
        label: 'T: braccia aperte',
        pose: {
          view: 'front',
          above: true,
          head: [100, 27],
          shoulder: [100, 43],
          hip: [100, 79],
          arms: [
            { end: [49, 43], bend: 'left', joint: [68, 43] },
            { end: [151, 43], bend: 'right', joint: [132, 43] },
          ],
          legs: [
            { end: [91, 127], bend: 'left', joint: [92, 103] },
            { end: [109, 127], bend: 'right', joint: [108, 103] },
          ],
          toes: [95, 85],
        },
      },
      {
        label: 'W: gomiti verso i fianchi',
        pose: {
          view: 'front',
          above: true,
          head: [100, 27],
          shoulder: [100, 43],
          hip: [100, 79],
          arms: [
            { end: [62, 38], bend: 'left', joint: [72, 55] },
            { end: [138, 38], bend: 'right', joint: [128, 55] },
          ],
          legs: [
            { end: [91, 127], bend: 'left', joint: [92, 103] },
            { end: [109, 127], bend: 'right', joint: [108, 103] },
          ],
          toes: [95, 85],
        },
      },
    ],
    steps: [
      'A pancia in giù, fronte vicina a terra, pollici verso il soffitto.',
      'Y: braccia in alto e larghe; alzale di pochi centimetri.',
      'T: braccia aperte di lato; alzale avvicinando le scapole.',
      'W: gomiti piegati verso i fianchi; alza mani e gomiti insieme.',
      'Resta 2-3 secondi in ogni lettera.',
    ],
    mistakes: ['Alzare la testa.', 'Spalle verso le orecchie.', 'Fare slancio.'],
    dose: '2-3 serie da 6-8 per lettera.',
    easier: 'Una lettera alla volta, con pausa.',
    harder: 'Resta 5 secondi in ogni lettera.',
    stop: 'Fermati se senti dolore o scatti dolorosi nella spalla.',
  },
  {
    id: 'piegamenti-scapolari',
    name: 'Piegamenti scapolari',
    groups: ['arrampicata', 'forza'],
    equipment: 'corpo',
    summary: 'Braccia sempre tese: si muovono solo le scapole. Spalle più stabili in parete.',
    primary: ['spalle'],
    secondary: ['petto', 'trapezio', 'addome'],
    positions: [
      {
        label: 'Petto giù tra le spalle',
        pose: {
          view: 'side',
          head: [152, 88],
          shoulder: [138, 94],
          hip: [103, 102],
          spine: 3,
          arms: [{ end: [138, 126], bend: 'left', joint: [138, 110] }],
          legs: [{ end: [46, 118], bend: 'right' }],
          toes: [70],
          arrows: [
            [
              [120, 70],
              [120, 84],
            ],
          ],
        },
      },
      {
        label: 'Spingi via il pavimento',
        pose: {
          view: 'side',
          head: [152, 85],
          shoulder: [138, 87],
          hip: [103, 97],
          spine: -4,
          arms: [{ end: [138, 125], bend: 'left' }],
          legs: [{ end: [47, 118], bend: 'right' }],
          toes: [70],
          arrows: [
            [
              [120, 72],
              [120, 58],
            ],
          ],
        },
      },
    ],
    steps: [
      'Posizione dei piegamenti, braccia tese.',
      'Lascia scendere il petto: le scapole si avvicinano.',
      'Spingi via il pavimento: le scapole si allontanano e la parte alta della schiena sale.',
      'I gomiti restano sempre tesi; il movimento è piccolo.',
    ],
    mistakes: ['Piegare i gomiti.', 'Muovere il bacino.', 'Muovere solo la testa.'],
    dose: '3 serie da 10-15.',
    easier: 'A quattro zampe, o con le mani al muro.',
    harder: 'Resta 5 secondi nella spinta.',
    stop: 'Fermati se senti dolore alla spalla o al polso.',
  },
  {
    id: 'hollow-body',
    name: 'Hollow body',
    groups: ['arrampicata', 'forza'],
    equipment: 'corpo',
    summary: 'Il corpo come una barchetta: la tensione che tiene i piedi in parete sugli strapiombi.',
    primary: ['addome'],
    secondary: ['flessori-anca', 'obliqui', 'quadricipiti'],
    positions: [
      {
        label: 'Ginocchia piegate, spalle su',
        pose: {
          view: 'side',
          head: [45, 102],
          shoulder: [58, 110],
          hip: [93, 119],
          arms: [{ end: [94, 104], bend: 'left' }],
          legs: [{ end: [131, 95], bend: 'right', joint: [102, 91] }],
          toes: [-60],
        },
      },
      {
        label: 'Braccia e gambe tese',
        pose: {
          view: 'side',
          head: [46, 100],
          shoulder: [58, 109],
          hip: [93, 119],
          spine: 2,
          arms: [{ end: [27, 88], bend: 'left' }],
          legs: [{ end: [150, 105], bend: 'right' }],
          toes: [-20],
        },
      },
    ],
    steps: [
      'Sulla schiena, schiaccia la parte bassa della schiena a terra.',
      'Alza testa e spalle, mento verso il petto.',
      'Stendi le gambe basse e porta le braccia vicino alle orecchie.',
      'Tieni finché la schiena resta a terra, respirando corto.',
    ],
    mistakes: [
      'Schiena che si stacca da terra: alza le gambe o piega le ginocchia.',
      'Trattenere il respiro.',
      'Tirare con il collo.',
    ],
    dose: '3-4 volte da 15-30 secondi.',
    easier: 'Ginocchia piegate e braccia avanti, come nel primo disegno.',
    harder: 'Dondola avanti e indietro senza cambiare forma.',
    stop: 'Fermati quando la schiena si stacca, o se fa male.',
  },
  {
    id: 'estensione-polsi-elastico',
    name: 'Estensione dei polsi con elastico',
    groups: ['arrampicata'],
    equipment: 'elastico',
    summary: 'Rinforza il dorso dell’avambraccio: bilancia la presa e protegge il gomito.',
    primary: ['estensori-dita'],
    secondary: [],
    positions: [
      {
        label: 'Avambraccio sulla coscia, mano giù',
        pose: {
          view: 'side',
          head: [103, 48],
          shoulder: [96, 62],
          hip: [80, 94],
          arms: [{ end: [118, 87], bend: 'left', joint: [99, 82] }],
          hands: [70],
          legs: [{ end: [110, 125], bend: 'right', joint: [110, 95] }],
          seat: [78, 103],
          bands: [
            [
              [121, 95],
              [117, 128],
            ],
          ],
        },
      },
      {
        label: 'Mano verso l’alto',
        pose: {
          view: 'side',
          head: [103, 48],
          shoulder: [96, 62],
          hip: [80, 94],
          arms: [{ end: [118, 87], bend: 'left', joint: [99, 82] }],
          hands: [-40],
          legs: [{ end: [110, 125], bend: 'right', joint: [110, 95] }],
          seat: [78, 103],
          bands: [
            [
              [125, 81],
              [117, 128],
            ],
          ],
          arrows: [
            [
              [140, 96],
              [140, 76],
            ],
          ],
        },
      },
    ],
    steps: [
      'Seduto, avambraccio sulla coscia, palmo in giù, mano oltre il ginocchio.',
      'Un capo dell’elastico sotto il piede, l’altro in mano.',
      'Alza il dorso della mano verso di te.',
      'Scendi in 3-4 secondi: è la parte più utile.',
    ],
    mistakes: ['Staccare l’avambraccio dalla coscia.', 'Elastico troppo duro.', 'Scendere di colpo.'],
    dose: '3 serie da 12-15 per mano.',
    easier: 'Senza elastico, o con l’altra mano che aiuta a salire.',
    harder: 'Scendi in 6 secondi.',
    stop: 'Fermati se il dolore al gomito aumenta durante l’esercizio o il giorno dopo.',
  },
  {
    id: 'allungamento-avambracci',
    name: 'Allungamento degli avambracci',
    groups: ['arrampicata', 'mobilita'],
    equipment: 'corpo',
    summary: 'Per gli avambracci duri dopo l’arrampicata o la tastiera.',
    primary: ['avambracci'],
    secondary: [],
    stretch: true,
    positions: [
      {
        label: 'Dita verso le ginocchia',
        pose: {
          view: 'side',
          head: [145, 84],
          shoulder: [130, 88],
          hip: [94, 93],
          arms: [{ end: [130, 125], bend: 'left' }],
          hands: [180],
          legs: [{ end: [64, 125], bend: 'right' }],
          toes: [180],
        },
      },
      {
        label: 'Bacino piano indietro',
        pose: {
          view: 'side',
          head: [133, 87],
          shoulder: [118, 90],
          hip: [82, 96],
          arms: [{ end: [130, 125], bend: 'left' }],
          hands: [180],
          legs: [{ end: [64, 125], bend: 'right' }],
          toes: [180],
          arrows: [
            [
              [70, 78],
              [52, 78],
            ],
          ],
        },
      },
    ],
    steps: [
      'A quattro zampe, gira le mani: palmi a terra, dita verso le ginocchia.',
      'Gomiti tesi, ma non bloccati.',
      'Sposta piano il bacino indietro, finché senti tirare all’interno dell’avambraccio.',
      'Tieni e respira, poi torna avanti.',
    ],
    mistakes: ['Alzare il palmo.', 'Andare indietro di scatto.', 'Mettere troppo peso sui polsi.'],
    dose: '20-30 secondi, 2-3 volte.',
    easier: 'In piedi: braccio teso davanti, e l’altra mano tira piano le dita verso di te.',
    harder: 'Un po’ più indietro, o una mano alla volta.',
    stop: 'Fermati se senti dolore dentro il polso o formicolio alle dita.',
  },
  {
    id: 'rana',
    name: 'Posizione della rana per le anche',
    groups: ['arrampicata', 'mobilita'],
    equipment: 'corpo',
    summary: 'Apre le anche verso fuori: aiuta a stare vicini alla parete.',
    primary: ['adduttori'],
    secondary: ['flessori-anca'],
    stretch: true,
    positions: [
      {
        label: 'Ginocchia un po’ larghe (visto dall’alto)',
        pose: {
          view: 'front',
          above: true,
          head: [100, 34],
          shoulder: [100, 50],
          hip: [100, 86],
          arms: [
            { end: [90, 22], bend: 'left', joint: [80, 37] },
            { end: [110, 22], bend: 'right', joint: [120, 37] },
          ],
          legs: [
            { end: [76, 126], bend: 'left', joint: [74, 100] },
            { end: [124, 126], bend: 'right', joint: [126, 100] },
          ],
          toes: [180, 0],
        },
      },
      {
        label: 'Ginocchia larghe, bacino giù',
        pose: {
          view: 'front',
          above: true,
          head: [100, 34],
          shoulder: [100, 50],
          hip: [100, 86],
          arms: [
            { end: [90, 22], bend: 'left', joint: [80, 37] },
            { end: [110, 22], bend: 'right', joint: [120, 37] },
          ],
          legs: [
            { end: [63, 118], bend: 'left', joint: [63, 88] },
            { end: [137, 118], bend: 'right', joint: [137, 88] },
          ],
          toes: [180, 0],
          arrows: [
            [
              [50, 88],
              [34, 88],
            ],
            [
              [150, 88],
              [166, 88],
            ],
          ],
        },
      },
    ],
    steps: [
      'A quattro zampe su qualcosa di morbido, poi scendi sugli avambracci.',
      'Allarga le ginocchia; piedi in linea con le ginocchia, punte verso fuori.',
      'Lascia scendere il bacino e spostalo piano indietro.',
      'Respira; per uscire, porta il peso avanti e chiudi le ginocchia.',
    ],
    mistakes: ['Inarcare la schiena.', 'Allargare troppo e subito.', 'Molleggiare.'],
    dose: '45-60 secondi, 2 volte.',
    easier: 'Un cuscino sotto la pancia, ginocchia meno larghe.',
    harder: 'Muovi il bacino avanti e indietro, lentamente.',
    stop: 'Fermati se senti dolore al ginocchio o pizzicare all’inguine.',
  },
]
