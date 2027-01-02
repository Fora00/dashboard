// The trips' guides: static and public (the repo is). Personal details never go here: they come from a file each visitor
// imports, kept on the device (tripPlan.ts).

export interface Trip {
  id: string
  name: string
  emoji: string
  summary: string
  history: { when: string; text: string }[]
  stories: { title: string; text: string }[]
  notice: { title: string; text: string }[]
  show: {
    title: string
    until: string
    about: string
    idea: string
    path: string[]
    works: { title: string; text: string }[]
    prices: string[]
    /** What has to be checked again before going. */
    recheck: string
    phone: string
    site: string
  }
  sources: { label: string; url: string }[]
}

const SHOW_SITE = 'https://www.palazzodiamanti.it/en/mostre/da-monet-a-van-gogh-a-kandinsky/'

export const TRIPS: readonly Trip[] = [
  {
    id: 'ferrara',
    name: 'Ferrara',
    emoji: '🏰',
    summary: 'Gli Este, il Castello, il Palazzo dei Diamanti e una mostra.',
    history: [
      { when: '1242', text: 'Gli Este prendono la città e la tengono per tre secoli e mezzo.' },
      {
        when: '1385',
        text: 'Prima pietra del Castello, per il marchese Niccolò II. Nasce come fortezza, non come casa.',
      },
      { when: '1471', text: 'Ferrara diventa ducato.' },
      {
        when: '1492',
        text: 'Ercole I fa disegnare a Biagio Rossetti l’Addizione Erculea: la città dentro le mura triplica, con strade larghe e dritte.',
      },
      { when: '1493-1503', text: 'Si costruisce il Palazzo dei Diamanti, anche questo di Rossetti.' },
      {
        when: '1598',
        text: 'Il duca Alfonso II è morto senza eredi legittimi: la città passa al Papa e gli Este vanno a Modena.',
      },
    ],
    stories: [
      {
        title: 'Ugo e Parisina (1425)',
        text: 'Niccolò III scopre che la giovane moglie e suo figlio sono amanti, e li fa giustiziare. Le prigioni sono sotto la Torre dei Leoni, con i graffiti sui mattoni.',
      },
      {
        title: 'Il passaggio coperto (1476)',
        text: 'Un nipote del duca tenta un colpo di Stato. La Via Coperta, che unisce il palazzo al castello, diventa decisiva, e da allora la corte abita nella fortezza.',
      },
      {
        title: 'Don Giulio',
        text: 'Chiuso in prigione nel 1506 per una congiura contro il duca, esce nel 1559 a 81 anni. Gira per Ferrara vestito alla moda di cinquant’anni prima.',
      },
    ],
    notice: [
      {
        title: 'Castello',
        text: 'Il fossato e le quattro torri; i parapetti di marmo al posto dei merli; nella Loggia degli Aranci la granata in fiamme, simbolo di Alfonso I.',
      },
      {
        title: 'Palazzo dei Diamanti',
        text: 'Circa 8.500 blocchi di marmo a punta. Le punte non guardano tutte dalla stessa parte: sono girate per prendere la luce.',
      },
    ],
    show: {
      title: 'Da Monet a Van Gogh a Kandinsky',
      until: 'fino al 10 gennaio 2027',
      about: 'Oltre 120 opere, in gran parte del museo Boijmans di Rotterdam, chiuso per restauri.',
      idea: 'Come il paesaggio, in meno di un secolo, smette di copiare la natura e diventa astratto.',
      path: [
        'Barbizon (si dipinge all’aperto)',
        'macchiaioli',
        'impressionisti',
        'scuola dell’Aia',
        'postimpressionisti',
        'divisionisti italiani',
        'città e futurismo',
        'ritorno all’ordine',
        'astrazione',
      ],
      works: [
        {
          title: 'Signac, Veduta del porto, Saint-Briac',
          text: 'Ancora impressionista, ma con i colori complementari già accostati.',
        },
        { title: 'Grubicy, Sensazioni gioiose', text: 'La luce fatta di una trama di segni.' },
        { title: 'Segantini, Testa di vacca', text: 'C’è della foglia d’oro.' },
        {
          title: 'Kandinsky, Lirico (1911)',
          text: 'Cerca il cavallo e il cavaliere: si vedono ancora. Nella sala c’è la musica di Schönberg.',
        },
        { title: 'Marc, La pecora', text: 'Animale e paesaggio diventano una cosa sola.' },
        {
          title: 'Mondrian, Composizione N. II (1929)',
          text: 'La fine del percorso: la natura non c’è più.',
        },
      ],
      prices: ['Intero 16 €', 'Biglietto Open 19 €, prenotazione inclusa'],
      recheck: 'Orari e posti: da ricontrollare sul sito o al telefono.',
      phone: '0532 244949',
      site: SHOW_SITE,
    },
    sources: [
      {
        label: 'Mostra, recensione',
        url: 'https://www.finestresullarte.info/mostre/da-monet-a-van-gogh-per-fattori-e-previati-ferrara-mostra-italiani-europei',
      },
      { label: 'Mostra, sito ufficiale', url: SHOW_SITE },
      { label: 'Gli Este', url: 'https://www.studenti.it/ferrara-este-storia-caratteristiche-protagonisti.html' },
      { label: 'Castello', url: 'https://it.wikipedia.org/wiki/Castello_Estense' },
      { label: 'Palazzo dei Diamanti', url: 'https://it.wikipedia.org/wiki/Palazzo_dei_Diamanti' },
    ],
  },
]
