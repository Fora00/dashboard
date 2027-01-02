// The trips' guides: static and public (the repo is). Personal details never go here: they come from a file each visitor
// imports, kept on the device (tripPlan.ts).

import { FERRARA_MAP } from './ferraraMap'

/** A drawn map that works offline; the paths are SVG, in the units of width and height. */
export interface TripMap {
  west: number
  north: number
  xPerDegree: number
  yPerDegree: number
  width: number
  height: number
  /** The viewBox of the centre, zoomed in. */
  center: readonly [number, number, number, number]
  mainStreets: string
  streets: string
  walks: string[]
}

export interface TripPlace {
  title: string
  text: string
  lat: number
  lon: number
  /** Minutes on foot from the stop before. */
  walk?: number
  /** Opening hours and the like: to be checked again before going. */
  recheck?: string
}

export interface Artwork {
  title: string
  text: string
  /** The artist in two lines. */
  artist: { name: string; life: string; story: string }
}

export interface Trip {
  id: string
  name: string
  emoji: string
  summary: string
  history: { when: string; text: string }[]
  stories: { title: string; text: string }[]
  notice: { title: string; text: string }[]
  /** The walk, in order; it starts and ends at the first stop. `lunch`: the number of the stop that splits it in two. */
  route: { about: string; lunch: number; backWalk: number; stops: TripPlace[]; extras: TripPlace[]; map: TripMap }
  show: {
    title: string
    until: string
    about: string
    idea: string
    path: string[]
    works: Artwork[]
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
    route: {
      about: 'Circa 7,5 km in tutto, a giro: fuori dal centro all’andata, in centro dopo pranzo, le luci con il buio.',
      lunch: 4,
      backWalk: 21,
      stops: [
        { title: 'Stazione', text: 'Si parte e si torna qui.', lat: 44.8427, lon: 11.6036 },
        {
          title: 'Piazza Ariostea',
          text: 'Era la “piazza Nuova” dell’Addizione. Sulla colonna, prima di Ariosto (dal 1833), ci sono stati un papa e Napoleone. Qui si corre il Palio, l’ultima domenica di maggio.',
          lat: 44.84131,
          lon: 11.62639,
          walk: 29,
        },
        {
          title: 'Palazzo dei Diamanti',
          text: 'La mostra. È su corso Ercole I d’Este, la strada principale dell’Addizione: nel film di De Sica è una delle vie del Giardino dei Finzi-Contini.',
          lat: 44.84212,
          lon: 11.62132,
          walk: 7,
        },
        {
          title: 'Zazíe, via San Romano',
          text: 'Pranzo vegetariano e vegano, posto piccolo.',
          lat: 44.83411,
          lon: 11.61914,
          walk: 13,
          recheck: 'Telefonare: 331 266 8008.',
        },
        {
          title: 'Via delle Volte',
          text: 'La strada medievale degli archi e dei passaggi sospesi, quasi tutti del Duecento e Trecento. Seguiva la riva del Po, prima che il fiume cambiasse corso nel 1152.',
          lat: 44.83265,
          lon: 11.61913,
          walk: 3,
        },
        {
          title: 'Ghetto, via Vignatagliata',
          text: 'Istituito nel Seicento e chiuso da cinque cancelli. Al 79 c’era la scuola ebraica che nel 1938 accolse i ragazzi cacciati dalle scuole statali: vi insegnò Giorgio Bassani.',
          lat: 44.83393,
          lon: 11.62098,
          walk: 4,
        },
        {
          title: 'Biblioteca Ariostea',
          text: 'Palazzo Paradiso, del 1391. Dentro ci sono la tomba di Ariosto e un teatro anatomico del Settecento. Qui c’era l’Università: Copernico si laureò a Ferrara nel 1503.',
          lat: 44.83294,
          lon: 11.62163,
          walk: 3,
          recheck: 'Il 6 gennaio è festa: probabilmente si vede solo da fuori.',
        },
        {
          title: 'Piazza Trento e Trieste',
          text: 'La piazza del mercato, lungo il fianco della cattedrale. Il campanile, mai finito, è attribuito a Leon Battista Alberti. A Natale ci sono i mercatini.',
          lat: 44.83495,
          lon: 11.62084,
          walk: 4,
        },
        {
          title: 'Castello Estense',
          text: 'Fossato, torri e prigioni: le storie di Ugo e Parisina e di don Giulio sono qui.',
          lat: 44.83754,
          lon: 11.61963,
          walk: 6,
        },
        {
          title: 'Piazza del Municipio',
          text: 'Il cortile del primo palazzo degli Este, con lo scalone del 1481. All’ingresso, le statue di Niccolò III e Borso: quelle vere finirono fuse per farne cannoni nel 1796, queste sono copie del 1927.',
          lat: 44.83609,
          lon: 11.61865,
          walk: 4,
        },
        {
          title: 'Rotonda Foschini',
          text: 'Il cortile ovale del Teatro Comunale, aperto verso il cielo. Con il buio c’è il videomapping “Mirabilia, La Rotonda Infinita”, gratuito.',
          lat: 44.83751,
          lon: 11.62074,
          walk: 4,
          recheck: 'Fino al 6 gennaio 2027, 17:00-24:00.',
        },
        {
          title: 'Via Garibaldi',
          text: 'Le luci di Natale, sulla strada per la stazione.',
          lat: 44.83632,
          lon: 11.61827,
          walk: 4,
        },
      ],
      extras: [
        {
          title: 'Palazzo Schifanoia',
          text: 'Il nome viene da “schivar la noia”. Nel Salone dei Mesi, affreschi del Quattrocento: in alto i trionfi degli dei, in mezzo lo zodiaco, in basso le giornate di Borso d’Este. Nel Settecento diventò una manifattura e gli affreschi finirono sotto l’intonaco.',
          lat: 44.830448,
          lon: 11.629073,
          recheck: '10-19, ultimo ingresso 18.',
        },
        {
          title: 'Palazzina Marfisa d’Este',
          text: 'La casa di Marfisa, che restò a Ferrara anche quando gli Este dovettero andarsene a Modena. Soffitti a grottesche e una loggia sul giardino.',
          lat: 44.833232,
          lon: 11.629824,
          recheck: '9:30-13 e 15-18, da confermare.',
        },
        {
          title: 'La Vegana',
          text: 'Tutto vegano: l’alternativa per il pranzo.',
          lat: 44.840908,
          lon: 11.615964,
          recheck: 'Telefonare: 0532 193 3606.',
        },
        {
          title: 'Il Caffettiere, via Garibaldi 181',
          text: 'Torrefazione artigianale con il banco: caffè da tutto il mondo, tostati lì. È sulla strada per la stazione.',
          lat: 44.838526,
          lon: 11.613377,
          recheck: 'Mercoledì 7-18, domenica chiuso. Il 6 gennaio è festa: telefonare, 349 283 6259.',
        },
        {
          title: 'L’Emporio della Piazza, piazza della Repubblica 27',
          text: 'Una ex torrefazione accanto al Castello, oggi caffetteria: buon espresso e pacchetti di caffè da portare a casa.',
          lat: 44.837178,
          lon: 11.617817,
          recheck: 'Mercoledì 8-18, domenica chiuso. Il 6 gennaio è festa: telefonare, 0532 248641.',
        },
      ],
      map: FERRARA_MAP,
    },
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
          title: 'Monet, Campo di papaveri (1881)',
          text: 'Macchie di rosso al posto dei fiori: da vicino si sciolgono, da lontano tornano campo.',
          artist: {
            name: 'Claude Monet',
            life: '1840-1926',
            story:
              'Cresce a Le Havre, dove Boudin gli insegna a dipingere all’aperto. In quegli anni vive a Vétheuil, sulla Senna: a un giornalista che chiede dell’atelier indica il fiume e il cielo.',
          },
        },
        {
          title: 'Mesdag, Ritorno della scialuppa di salvataggio (1876)',
          text: 'Il mare del Nord, grigio e vero: la scuola dell’Aia.',
          artist: {
            name: 'Hendrik Willem Mesdag',
            life: '1831-1915',
            story:
              'Lavora in banca, poi un’eredità gli permette di fare solo il pittore. All’Aia dipinge un panorama marino a 360 gradi, lungo 120 metri; quando la società fallisce, lo ricompra lui.',
          },
        },
        {
          title: 'Morisot, Peonie (1885)',
          text: 'Fiori fatti di pennellate veloci, lasciate in vista.',
          artist: {
            name: 'Berthe Morisot',
            life: '1841-1895',
            story:
              'L’unica donna alla prima mostra impressionista, nel 1874. Sposa il fratello di Manet. Sul certificato di morte scrivono “senza professione”.',
          },
        },
        {
          title: 'Sisley, Il mulino Provencher a Moret (1883)',
          text: 'Acqua, cielo e un paese qualunque: il paesaggio basta a sé stesso.',
          artist: {
            name: 'Alfred Sisley',
            life: '1839-1899',
            story:
              'Inglese nato a Parigi. Dal 1880 vive a Moret o lì vicino e non smette di dipingerla. A una sua grande mostra, nell’ultimo decennio, non si vende una tela.',
          },
        },
        {
          title: 'Van Gogh, Natura morta con patate (1886)',
          text: 'Un soggetto povero, ancora olandese, dipinto quando è già a Parigi e i colori stanno per accendersi.',
          artist: {
            name: 'Vincent van Gogh',
            life: '1853-1890',
            story:
              'Prima commesso in una galleria, poi predicatore tra i minatori: comincia a dipingere verso i 28 anni. Un anno prima di questo quadro aveva finito I mangiatori di patate.',
          },
        },
        {
          title: 'Degas, Giovane ballerina di quattordici anni (1880-81)',
          text: 'Bronzo fuso nel 1922, con una gonna di stoffa vera. L’originale era di cera.',
          artist: {
            name: 'Edgar Degas',
            life: '1834-1917',
            story:
              'Nel 1881 la statua fa scandalo: un critico la paragona a una scimmia. La modella, Marie van Goethem, era un’allieva dell’Opéra, figlia di immigrati belgi; poi fu esclusa dalla scuola.',
          },
        },
        {
          title: 'Signac, Veduta del porto, Saint-Briac (1885)',
          text: 'Ancora impressionista, ma con i colori complementari già accostati.',
          artist: {
            name: 'Paul Signac',
            life: '1863-1935',
            story:
              'Decide di dipingere a 16 anni, davanti ai quadri di Monet. Nel 1884 incontra Seurat e con lui arriva al puntinismo. Anarchico, numerava i quadri come opere musicali.',
          },
        },
        {
          title: 'Grubicy, Sensazioni gioiose',
          text: 'La luce fatta di una trama di segni.',
          artist: {
            name: 'Vittore Grubicy de Dragon',
            life: '1851-1920',
            story:
              'Prima mercante d’arte: è lui a lanciare Segantini e il divisionismo in Italia. Comincia a dipingere solo a 33 anni, da autodidatta.',
          },
        },
        {
          title: 'Segantini, Testa di vacca',
          text: 'C’è della foglia d’oro.',
          artist: {
            name: 'Giovanni Segantini',
            life: '1858-1899',
            story:
              'Nasce ad Arco, in Trentino, allora Austria. Resta solo da bambino, finisce in riformatorio a Milano, e muore in montagna sopra Pontresina, mentre lavora a un quadro.',
          },
        },
        {
          title: 'Pellizza da Volpedo, Nubi di sera sul Curone',
          text: 'Il Curone è il torrente del suo paese.',
          artist: {
            name: 'Giuseppe Pellizza da Volpedo',
            life: '1868-1907',
            story:
              'È l’autore del Quarto Stato, dieci anni di lavoro e poco successo da vivo. Muore suicida a 38 anni, poco dopo la moglie.',
          },
        },
        {
          title: 'Boccioni, Officine a Porta Romana (1910)',
          text: 'Ciminiere e cantieri, la città che cresce: è ancora divisionista, il futurismo è a un passo.',
          artist: {
            name: 'Umberto Boccioni',
            life: '1882-1916',
            story:
              'Nel 1910 firma il manifesto dei pittori futuristi. Parte volontario per la guerra e muore a 33 anni, per una caduta da cavallo.',
          },
        },
        {
          title: 'Kandinsky, Lirico (1911)',
          text: 'Cerca il cavallo e il cavaliere: si vedono ancora. Nella sala c’è la musica di Schönberg.',
          artist: {
            name: 'Vasilij Kandinskij',
            life: '1866-1944',
            story:
              'Laureato in legge, a 30 anni rifiuta una cattedra per studiare pittura a Monaco. Nel gennaio 1911 sente un concerto di Schönberg, lo dipinge e comincia a scrivergli.',
          },
        },
        {
          title: 'Marc, La pecora',
          text: 'Animale e paesaggio diventano una cosa sola.',
          artist: {
            name: 'Franz Marc',
            life: '1880-1916',
            story:
              'Fonda il Cavaliere Azzurro con Kandinskij. Per lui il blu è lo spirito e il giallo la gioia. Muore a Verdun, quando era già stato deciso di esentarlo dal fronte perché artista.',
          },
        },
        {
          title: 'Mondrian, Composizione N. II (1929)',
          text: 'La fine del percorso: la natura non c’è più.',
          artist: {
            name: 'Piet Mondrian',
            life: '1872-1944',
            story:
              'Comincia con mulini e alberi olandesi, e li semplifica fino a linee e colori primari. Arrivato a Parigi toglie una “a” dal cognome, che era Mondriaan.',
          },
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
      { label: 'Il Caffettiere', url: 'https://wanderlog.com/place/details/1558799/il-caffettiere' },
      {
        label: 'Videomapping e Natale',
        url: 'https://www.ferrara24ore.it/notizie/eventi/2026/12/07/natale-e-capodanno-a-ferrara-e-comacchio-2/',
      },
      {
        label: 'Musei aperti nelle feste',
        url: 'https://www.museiferrara.it/mostre-ed-eventi/musei-aperti-per-le-festivita/',
      },
      { label: 'Luoghi e artisti, da Wikipedia', url: 'https://it.wikipedia.org/wiki/Ferrara' },
      { label: 'Gli Este', url: 'https://www.studenti.it/ferrara-este-storia-caratteristiche-protagonisti.html' },
      { label: 'Castello', url: 'https://it.wikipedia.org/wiki/Castello_Estense' },
      { label: 'Palazzo dei Diamanti', url: 'https://it.wikipedia.org/wiki/Palazzo_dei_Diamanti' },
    ],
  },
]
