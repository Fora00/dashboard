// Glossario: cereali e farine (CU4 part A): farine, pasta, riso, pane, lieviti, cereali in chicco.
//
// Sources: no web lookup was done for this file. Content is general Italian kitchen knowledge;
// nutrition numbers are from memory of the CREA (ex INRAN) Tabelle di composizione degli alimenti,
// per 100 g of edible part, DRY / raw (farine, pasta secca, riso crudo, cereali in chicco crudi),
// rounded; bread is the ready product, yeasts and lievito madre are approximations. Not verified
// online. Other references: Barilla and Molino Dallagiovanna technical sheets (W strength, uses of
// flours), Slow Food and Visit Trentino (farina di mais Storo, orzo, grano saraceno, farina di
// castagne), Ministero della Salute (storage). Times are practical averages (see package labels).
// Allergens: glutine for wheat, barley, spelt, rye and oats; uova for egg pasta.
import type { Food } from '../foods'

export const CEREALI: readonly Food[] = [
  {
    id: 'farina',
    name: 'Farina di grano tenero',
    emoji: '🌾',
    category: 'cereali',
    description:
      'La base di pane, pizza, torte e pasta fresca. Si sceglie per la forza (W) e per la raffinazione: la scelta giusta cambia la riuscita.',
    varieties: [
      { name: 'Tipo 00', use: 'bianca e finissima: dolci, pasta fresca, besciamella, pizza (W 180-260 a seconda)' },
      { name: 'Tipo 0', use: 'un po’ più rustica e proteica: pane, pizza, focacce' },
      { name: 'Tipo 1 e tipo 2', use: 'più crusca e sapore: pane casalingo, torte rustiche' },
      {
        name: 'Integrale',
        use: 'con tutta la crusca: pane, biscotti, miscelata a farina bianca (50%) per non appesantire',
      },
      { name: 'Manitoba (W 350-400)', use: 'molto forte: lievitati lunghi, panettone, pasta sfoglia, da miscelare' },
      { name: 'Debole (W 120-160)', use: 'frolle, biscotti, torte che non devono gonfiare troppo' },
      {
        name: 'W (forza)',
        use: 'misura quanto la farina regge la lievitazione: W basso = poco, W alto = tanta; non dice la “bontà”',
      },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Per pane e pizza: tipo 0 o 00 forte (W 260-320), proteine almeno 12%.',
        'Per dolci: tipo 00 debole o media. Per frolla: W 150-200.',
        'Controlla sul sacchetto tipo e W; molte farine da supermercato non lo indicano, meglio i mulini.',
      ],
      check: ['Odore di rancido o di muffa, grumi duri, insetti: scartala. Integrale rancida in pochi mesi.'],
    },
    cucina: {
      methods: [
        { name: 'Impasto di pane e pizza (idratazione 60-75%)', time: 'lievitazione 2-24 ore' },
        { name: 'Pasta fresca: 100 g farina per 1 uovo (con semola)', time: 'riposo 30 min' },
        { name: 'Besciamella e roux: 1 parte farina, 1 burro, 10 latte', time: '10 min' },
        { name: 'Torte e frolle: setacciata, lavorata poco', time: 'secondo la ricetta' },
      ],
      dosePerPerson: 'Pizza 120-150 g; pasta fresca 100 g; pane 50-70 g di farina',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Nel suo sacchetto chiuso o in barattolo ermetico, lontano dal calore',
          lasts: '6-12 mesi (integrale 3-4 mesi)',
        },
        { where: 'freezer', how: 'Per uccidere eventuali uova di tarme, 48 ore prima di riporla', lasts: 'indefinita' },
      ],
      spoiled: 'Odore di rancido, di muffa o di vecchio; grumi umidi; tarme o farfalline.',
    },
    idee: {
      pairsWith: ['lievito', 'uova', 'burro', 'latte', 'olio', 'acqua'],
      dishes: ['Pizza e focaccia', 'Pane casalingo', 'Pasta fresca all’uovo', 'Besciamella', 'Torta di mele', 'Frolla'],
      substitutes: [
        { use: '00 al posto di 0 nei dolci', ratio: '1 a 1' },
        { use: 'integrale metà e metà', ratio: '1 a 1, aggiungi un po’ d’acqua' },
        { use: 'Manitoba più 00', ratio: '1 parte Manitoba per 2-3 di 00 per aumentare la forza' },
      ],
    },
    nutrition: {
      kcal: 340,
      protein: 11.0,
      carbs: 77.0,
      fat: 0.7,
      fiber: 2.9,
      portion: '100 g (una pizza media), 70 g (per pane)',
      source: 'CREA (farina di grano tenero tipo 00), da memoria',
    },
    lessons: ['pane', 'pizza', 'pasta-fresca-all-uovo', 'pasta-frolla', 'roux-e-besciamella'],
  },
  {
    id: 'semola',
    name: 'Semola di grano duro',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Farina di grano duro, gialla e granulosa: la base della pasta secca e di molta pasta fresca del Sud, di pane e pizza croccanti.',
    varieties: [
      { name: 'Semola', use: 'a grana media: pasta secca, orecchiette, malloreddus' },
      { name: 'Semola rimacinata', use: 'più fine: pane di Altamura, pizza e focacce croccanti, pasta fresca' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Colore giallo ambra e granulosa al tatto.',
        'Rimacinata per impasti, semola normale per spolverare e pasta.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Pasta fresca senz’uova: 2 parti semola, 1 acqua', time: 'riposo 30 min' },
        { name: 'Pane e pizza (spesso miscelata a farina 0)', time: 'lievitazione lunga' },
        { name: 'Gnocchi alla romana (cotta nel latte)', time: '10 min + forno' },
        { name: 'Per spolverare il piano e non far attaccare la pasta', time: 'subito' },
      ],
      dosePerPerson: '100 g per la pasta fresca',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, lontano dal calore e dall’umidità', lasts: '6-12 mesi' },
      ],
      spoiled: 'Odore di rancido o muffa, grumi, farfalline nel sacchetto.',
    },
    idee: {
      pairsWith: ['acqua', 'olio extravergine', 'farina 00', 'sale', 'lievito', 'uova'],
      dishes: ['Orecchiette', 'Pane di semola', 'Pizza croccante', 'Gnocchi alla romana', 'Cavatelli'],
      substitutes: [{ use: 'farina 0 forte', ratio: '1 a 1 (meno croccante)' }],
    },
    nutrition: {
      kcal: 355,
      protein: 11.5,
      carbs: 77.0,
      fat: 1.0,
      fiber: 3.0,
      portion: '100 g',
      source: 'CREA (semola di grano duro), da memoria',
    },
    lessons: ['pasta-fresca-all-uovo', 'pane', 'pizza'],
  },
  {
    id: 'pasta',
    name: 'Pasta',
    emoji: '🍝',
    category: 'cereali',
    description:
      'Il cibo base della cucina italiana: di grano duro secca o fresca, in centinaia di formati. Il formato giusto è quello che tiene la salsa.',
    varieties: [
      { name: 'Spaghetti', use: 'sughi leggeri e olio: aglio olio peperoncino, vongole, pomodoro, carbonara' },
      { name: 'Linguine, bavette', use: 'pesto, pesce, vongole, sughi lisci' },
      { name: 'Tagliatelle (all’uovo)', use: 'ragù di carne alla bolognese, sughi di funghi' },
      { name: 'Penne, rigatoni, paccheri', use: 'sughi corposi che entrano nel foro: arrabbiata, ragù, al forno' },
      { name: 'Fusilli, farfalle, conchiglie', use: 'pesto, sughi di verdure, insalate di pasta' },
      { name: 'Orecchiette', use: 'cime di rapa, sugo di pomodoro e ricotta forte' },
      { name: 'Pasta piccola (ditalini, stelline)', use: 'minestre, pasta e fagioli, in brodo' },
      { name: 'Pasta all’uovo secca', use: 'lasagne, tagliatelle, ripieni, in brodo' },
      { name: 'Integrale', use: 'più fibra e sapore di grano: sughi decisi di verdure o legumi' },
      { name: 'Ripiena (ravioli, tortellini)', use: 'burro e salvia, in brodo, o ragù leggero' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Pasta di semola di grano duro, ruvida (trafilata al bronzo) e giallo ambra: tiene il sugo e la cottura.',
        'Il tempo di cottura è sulla confezione: scegli con l’ingrediente solo semola e acqua.',
      ],
      check: ['Pasta liscia e molto lucida, spesso a pezzetti rotti nel sacchetto: non è la migliore.'],
    },
    cucina: {
      methods: [
        { name: 'Bollita: 1 litro d’acqua e 10 g di sale per 100 g di pasta', time: 'secondo il formato (8-12 min)' },
        { name: 'Risottata: cotta nel sugo con poca acqua per cremosità', time: 'come la bollitura' },
        { name: 'Al forno: pasta cotta per metà, poi gratinata', time: '20-25 min a 200 °C' },
        { name: 'Mantecata in padella con acqua di cottura', time: '1-2 min' },
      ],
      dosePerPerson: '80 g di pasta secca (100 g se è l’unico piatto); fresca 100-120 g; ripiena 120-150 g',
      rawToCooked: '100 g di pasta secca diventano circa 220-250 g cotti',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Secca: nella confezione chiusa o in barattolo, asciutta',
          lasts: '2 anni (guarda la scadenza)',
        },
        {
          where: 'frigo',
          how: 'Fresca: nella confezione, o cotta in un contenitore chiuso con un filo d’olio',
          lasts: 'fresca 2-3 giorni, cotta 3-4 giorni',
        },
        {
          where: 'freezer',
          how: 'Fresca all’uovo o ripiena: in vassoio, poi in sacchetto, cotta senza scongelare',
          lasts: '3 mesi',
        },
      ],
      spoiled: 'Secca: farfalline, odore di rancido. Fresca e cotta: odore acido, macchie, superficie viscida.',
    },
    idee: {
      pairsWith: ['pomodoro', 'aglio', 'olio extravergine', 'parmigiano', 'basilico', 'pecorino', 'guanciale', 'uova'],
      dishes: [
        'Spaghetti alla carbonara',
        'Pasta al pomodoro',
        'Aglio olio e peperoncino',
        'Pasta e fagioli',
        'Lasagne',
        'Pasta alla Norma',
      ],
      substitutes: [
        { use: 'pasta integrale al posto di bianca', ratio: '1 a 1' },
        { use: 'riso al posto di pasta in minestra', ratio: '1 a 1 (peso)' },
      ],
    },
    nutrition: {
      kcal: 353,
      protein: 10.9,
      carbs: 79.1,
      fat: 1.4,
      fiber: 2.7,
      portion: '80 g di pasta secca (circa 280 kcal)',
      source: 'CREA (pasta di semola secca), da memoria',
    },
    lessons: ['lessare-e-bollire', 'il-sale', 'mantecare', 'amido-e-gelatinizzazione', 'pasta-fresca-all-uovo'],
  },
  {
    id: 'riso',
    name: 'Riso',
    emoji: '🍚',
    category: 'cereali',
    description:
      'Il cereale delle risaie del Nord (Vercellese, Novarese, Pavese, Mantovano). Il chicco e il tipo di amido decidono se fa un risotto cremoso, un riso sgranato o un sushi.',
    varieties: [
      { name: 'Carnaroli', use: 'il re dei risotti: chicco grande, tiene la cottura, molto amido, cremoso' },
      { name: 'Arborio', use: 'chicco grosso e perlato: risotti, ma si scuoce più facilmente' },
      { name: 'Vialone Nano', use: 'chicco medio che assorbe bene i condimenti: risotti veneti, risi e bisi' },
      { name: 'Baldo, Roma', use: 'amido abbondante: risotti, arancini, timballi' },
      { name: 'Basmati', use: 'lungo e profumato, resta sgranato: pilaf, curry, insalate di riso' },
      { name: 'Jasmine (thai)', use: 'lungo e profumato, leggermente appiccicoso: cucina thailandese' },
      { name: 'Parboiled', use: 'trattato a vapore, sempre sgranato: riso in insalata, contorni' },
      { name: 'Integrale', use: 'ancora con la crusca, più fibra e cottura lunga (35-45 min): contorni, insalate' },
      { name: 'Venere (nero)', use: 'integrale e nero, aromatico: insalate, pesce, contorni' },
      { name: 'Originario (Ribe)', use: 'chicco piccolo e tondo, per minestre e dolci' },
      { name: 'Per sushi', use: 'corto e appiccicoso (tipo giapponese): sushi, onigiri' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Per risotto: Carnaroli o Vialone Nano, chicchi interi e perlati.',
        'Per riso bianco al vapore o insalata: basmati, parboiled o originario.',
        'Controlla che i chicchi siano uniformi e non spezzati.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Risotto: tostatura, sfumatura, brodo caldo poco alla volta, mantecatura', time: '16-18 min' },
        { name: 'Bollito in tanta acqua (come la pasta) e scolato', time: '12-15 min' },
        { name: 'Pilaf o a assorbimento: 1 parte riso, 1,5-2 d’acqua, coperto', time: '15-18 min + 5 di riposo' },
        { name: 'Basmati: lavato più volte, poi assorbimento', time: '12 min + riposo' },
      ],
      dosePerPerson: '70-80 g di riso crudo per un primo (risotto: 80 g)',
      rawToCooked: '100 g crudi diventano circa 250-300 g cotti',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Crudo nel pacchetto chiuso o in barattolo, lontano dall’umidità (il riso integrale rancisce prima)',
          lasts: '2 anni (integrale 6-8 mesi)',
        },
        { where: 'frigo', how: 'Cotto, in un contenitore chiuso, entro 1 ora dalla cottura', lasts: '1-2 giorni' },
        { where: 'freezer', how: 'Cotto, in porzioni piatte', lasts: '1-2 mesi' },
      ],
      spoiled:
        'Crudo: farfalline, odore rancido. Cotto: lasciato fuori frigo oltre 2 ore può dare avvelenamento (Bacillus cereus); odore acido o viscido.',
    },
    idee: {
      pairsWith: ['brodo', 'parmigiano', 'burro', 'zafferano', 'funghi', 'verdure', 'pesce'],
      dishes: [
        'Risotto alla milanese',
        'Risotto ai funghi',
        'Risi e bisi',
        'Riso in bianco',
        'Insalata di riso',
        'Arancini',
        'Pilaf',
      ],
      substitutes: [
        { use: 'farro o orzo perlato nei risotti', ratio: '1 a 1 (cottura più lunga)' },
        { use: 'Carnaroli al posto di Arborio', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 332,
      protein: 6.7,
      carbs: 80.4,
      fat: 0.4,
      fiber: 1.0,
      portion: '80 g di riso crudo (circa 265 kcal)',
      source: 'CREA (riso brillato, crudo), da memoria',
    },
    lessons: ['mantecare', 'brodi-e-fondi', 'amido-e-gelatinizzazione', 'lessare-e-bollire'],
  },
  {
    id: 'pane',
    name: 'Pane',
    emoji: '🍞',
    category: 'cereali',
    description:
      'Il cibo di ogni giorno: farina, acqua, lievito e sale. In Trentino è anche pane di segale scuro (Schüttelbrot, pane di segale della Val di Non) e pane di grano saraceno.',
    varieties: [
      { name: 'Pane comune (tipo 0 e 00)', use: 'quotidiano: panini, tramezzini, toast, pangrattato' },
      { name: 'Pane integrale', use: 'più fibra e sapore: zuppe, formaggi e salumi' },
      { name: 'Pane di segale', use: 'scuro e acidulo: speck, formaggi, affumicati, tipico del Trentino-Alto Adige' },
      {
        name: 'Pane di semola (tipo Altamura)',
        use: 'crosta spessa e mollica gialla, a lunga conservazione: bruschette, panzanella',
      },
      {
        name: 'Ciabatta e pane toscano',
        use: 'mollica alveolata o senza sale: panini, bruschette, ribollita (toscano)',
      },
      { name: 'Pane in cassetta (da toast)', use: 'tramezzini, toast, French toast (contiene grassi e zuccheri)' },
      { name: 'Pangrattato', use: 'panature, gratinature, polpette, ripieni' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Crosta ben cotta, dorata e fragrante, che “canta” se stringi; mollica elastica che torna su.',
        'Chiedi il pane del giorno o appena sfornato. Pane con pochi ingredienti: farina, acqua, lievito, sale.',
      ],
      check: [
        'Il pane in sacchetto di plastica ammuffisce in pochi giorni.',
        'Pane confezionato con lunghe liste di ingredienti non è la miglior scelta.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Tostato o abbrustolito (bruschetta, crostini)', time: '5-10 min' },
        { name: 'Pane raffermo in panzanella, ribollita, canederli', time: 'ammollo 10 min' },
        { name: 'Pangrattato in padella con olio (muddica)', time: '5 min' },
        { name: 'Impastato in casa', time: '3-24 ore di lievitazione' },
      ],
      dosePerPerson: '50-100 g al giorno; 80 g come base di zuppa',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'In un sacchetto di carta o di stoffa, o nella madia, mai in frigo (invecchia prima)',
          lasts: '2-3 giorni (3-5 per il pane di segale)',
        },
        { where: 'freezer', how: 'Già a fette, in un sacchetto: si scongela in tostapane', lasts: '3 mesi' },
      ],
      spoiled: 'Muffa verde, bianca o nera: butta tutto il pane (la muffa si estende invisibile). Cattivo odore.',
    },
    idee: {
      pairsWith: ['olio extravergine', 'pomodoro', 'formaggi', 'salumi', 'burro', 'marmellata'],
      dishes: ['Bruschetta', 'Panzanella', 'Ribollita', 'Canederli', 'Pappa al pomodoro', 'Pangrattato per gratinare'],
      substitutes: [{ use: 'pane di segale al posto del comune', ratio: '1 a 1 (più denso)' }],
    },
    nutrition: {
      kcal: 275,
      protein: 8.1,
      carbs: 63.0,
      fat: 0.5,
      fiber: 3.5,
      portion: '1 fetta o panino, 50 g (circa 140 kcal)',
      source: 'CREA (pane comune), da memoria',
    },
    lessons: ['pane'],
  },
  {
    id: 'lievito-di-birra',
    name: 'Lievito di birra',
    emoji: '🫧',
    category: 'cereali',
    description:
      'Il fungo (Saccharomyces cerevisiae) che fa lievitare pane e pizza. Fresco in panetti o secco in bustine, con tempi di lievitazione diversi.',
    varieties: [
      {
        name: 'Fresco (a panetti)',
        use: 'si scioglie in acqua tiepida; per pane e pizza: 1-3 g per kg di farina a lunga lievitazione, 10-25 g a lievitazione di poche ore',
      },
      { name: 'Secco attivo', use: 'granuli da attivare in acqua tiepida 10 min; usa circa 1/3 del fresco' },
      { name: 'Secco istantaneo', use: 'va mescolato direttamente alla farina; 1/3 del fresco' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Fresco: panetto chiaro, compatto e friabile, odore di lievito.', 'Controlla la scadenza: dura poco.'],
      check: ['Fresco grigio o brunastro, molle o viscido: ha perso forza.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto in acqua tiepida (30 °C) con un pizzico di zucchero', time: '5-10 min' },
        {
          name: 'Poco lievito e tanta lievitazione (12-24 ore in frigo) per un impasto più digeribile',
          time: '12-24 ore',
        },
        { name: 'Lievitazione a temperatura ambiente', time: '1-3 ore' },
      ],
      dosePerPerson: 'Per 500 g di farina: 3-5 g di fresco in lievitazione lunga, 10-25 g in poche ore',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresco: nella sua carta, in un contenitore chiuso', lasts: '2-3 settimane' },
        { where: 'freezer', how: 'Fresco a cubetti da 5-10 g, in sacchetto', lasts: '3 mesi' },
        { where: 'dispensa', how: 'Secco: bustina chiusa; dopo l’apertura, in frigo', lasts: '12-18 mesi chiusa' },
      ],
      spoiled:
        'Fresco molle, scuro, con odore acido o di ammoniaca. Il secco che non fa schiuma in acqua tiepida con zucchero è morto.',
    },
    idee: {
      pairsWith: ['farina', 'acqua tiepida', 'zucchero', 'sale (mai a contatto diretto)', 'olio'],
      dishes: ['Pane', 'Pizza', 'Focaccia', 'Pizza in teglia', 'Brioche'],
      substitutes: [
        { use: 'lievito madre (rinfrescato)', ratio: '200-250 g per 500 g di farina' },
        { use: 'lievito secco al posto del fresco', ratio: '1 g di secco per 3 g di fresco' },
      ],
    },
    nutrition: {
      kcal: 108,
      protein: 16.0,
      carbs: 4.0,
      fat: 1.0,
      fiber: 8.0,
      portion: '7-25 g (circa 8-25 kcal)',
      source: 'approssimato (CREA, lievito di birra fresco), da memoria',
    },
    lessons: ['pane', 'pizza'],
  },
  {
    id: 'lievito-madre',
    name: 'Lievito madre',
    emoji: '🫙',
    category: 'cereali',
    description:
      'Pasta acida di farina e acqua con lieviti e batteri lattici selvatici, mantenuta viva con i rinfreschi. Dà sapore e conservabilità, ma vuole cura.',
    varieties: [
      { name: 'Lievito madre solido (pasta madre)', use: 'idratazione 50%: pane, pizza, focacce, dolci lievitati' },
      {
        name: 'Lievito madre liquido (licoli)',
        use: 'idratazione 100%: più semplice da rinfrescare, panini e focacce',
      },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Si fa in casa con farina e acqua in una settimana, o si riceve da un amico panettiere.',
        'In commercio è anche in versione essiccata o in barattolo.',
      ],
    },
    cucina: {
      methods: [
        {
          name: 'Rinfresco: farina e acqua nelle proporzioni del lievito, ogni 1-2 giorni a temperatura ambiente, settimanale in frigo',
          time: '2-4 ore a 26 °C prima dell’uso',
        },
        { name: 'Pane: 20-30% di lievito madre sul peso della farina', time: '4-8 ore + eventuale frigo' },
      ],
      dosePerPerson: 'Per 500 g di farina: 100-150 g di lievito madre',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un barattolo non chiuso a tenuta, rinfrescato ogni 7-10 giorni',
          lasts: 'a tempo indeterminato se rinfrescato',
        },
        { where: 'freezer', how: 'In panetti, scongelato e rinfrescato 2-3 volte prima dell’uso', lasts: '3 mesi' },
      ],
      spoiled:
        'Odore di solvente è fame, si rinfresca. Muffe colorate (rosa, arancio, verde) o odore marcio: da buttare.',
    },
    idee: {
      pairsWith: ['farina', 'acqua', 'sale', 'olio', 'miele'],
      dishes: ['Pane a lievito madre', 'Pizza', 'Panettone', 'Focaccia'],
      substitutes: [{ use: 'lievito di birra', ratio: '1-2 g per 100 g di lievito madre sostituito' }],
    },
    nutrition: {
      kcal: 180,
      protein: 5.5,
      carbs: 38.0,
      fat: 0.5,
      fiber: 1.5,
      portion: '20 g di lievito madre in 100 g di impasto (circa 36 kcal)',
      source: 'approssimato (stima da farina e acqua al 50%), da memoria',
    },
    lessons: ['pane', 'pizza'],
  },
  {
    id: 'polenta',
    name: 'Farina di mais (polenta)',
    emoji: '🌽',
    category: 'cereali',
    description:
      'Il piatto della montagna trentina e del Nord: farina di mais macinata e cotta in acqua. In Trentino c’è la farina di Storo (Giudicarie), gialla e saporita, e la polenta di Carne (Mais Spin). Senza glutine.',
    varieties: [
      { name: 'Bramata (grossa)', use: 'cottura lunga (45-60 min): polenta classica, rustica e granulosa' },
      { name: 'Fioretto (fine)', use: 'più liscia: polenta cremosa, torte, biscotti' },
      { name: 'Istantanea (precotta)', use: 'pronta in 5-10 min: per la fretta' },
      {
        name: 'Di Storo (Trentino)',
        use: 'farina gialla e profumata, da mais locale: polenta, polenta con formaggio e salsiccia',
      },
      { name: 'Taragna', use: 'mais e grano saraceno con burro e formaggio: Lombardia e Valtellina' },
      { name: 'Bianca (Veneto)', use: 'mais bianco, più delicato: pesce, baccalà, formaggi' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Bramata o di Storo per la polenta tradizionale; istantanea per la velocità.',
        'Colore giallo vivo e profumo di mais.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Bramata: 1 parte farina, 4-5 d’acqua e sale, mescolando', time: '45-60 min' },
        { name: 'Istantanea', time: '5-10 min' },
        { name: 'Fredda, a fette, alla griglia o fritta', time: '5 min per lato' },
        { name: 'Concia: mantecata con burro e formaggio', time: 'ultimi 5 min' },
      ],
      dosePerPerson: '70-80 g di farina (circa 250 g di polenta)',
      rawToCooked: '100 g di farina diventano circa 450 g di polenta',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'La farina in barattolo chiuso, al buio', lasts: '6-12 mesi' },
        { where: 'frigo', how: 'La polenta avanzata, in un contenitore coperto', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'Polenta a fette, in sacchetto', lasts: '3 mesi' },
      ],
      spoiled: 'Farina: odore di rancido, muffa. Polenta: muffa, odore acido.',
    },
    idee: {
      pairsWith: ['formaggio', 'funghi', 'salsiccia', 'luganega', 'baccalà', 'gorgonzola', 'carne di brasato', 'speck'],
      dishes: [
        'Polenta e funghi',
        'Polenta concia',
        'Polenta con luganega',
        'Polenta fritta',
        'Polenta e brasato',
        'Polenta e baccalà',
      ],
      substitutes: [{ use: 'farina di mais fioretto al posto della bramata', ratio: '1 a 1 (cotta in metà tempo)' }],
    },
    nutrition: {
      kcal: 362,
      protein: 8.7,
      carbs: 80.8,
      fat: 2.7,
      fiber: 3.9,
      portion: '70 g di farina (polenta, circa 250 kcal)',
      source: 'CREA (farina di mais da polenta), da memoria',
    },
    lessons: ['amido-e-gelatinizzazione', 'lessare-e-bollire'],
  },
  {
    id: 'orzo',
    name: 'Orzo',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Cereale di montagna molto presente in Trentino-Alto Adige: la “Gerstensuppe” (minestra d’orzo) e i risotti d’orzo. Si trova perlato (più veloce) o decorticato (più fibra).',
    varieties: [
      { name: 'Perlato', use: 'senza lolla e raffinato, cuoce in 25-30 min: minestre, orzotti, insalate' },
      { name: 'Decorticato o mondo', use: 'integrale, più fibra, ammollo e 50-60 min: zuppe' },
      { name: 'Orzo tostato', use: 'macinato e infuso: caffè d’orzo' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Chicchi chiari, regolari e puliti. Orzo trentino o sudtirolese se riesci.',
        'Perlato per la fretta, decorticato per la fibra.',
      ],
    },
    cucina: {
      methods: [
        { name: 'In minestra con fagioli, speck e verdure', time: '45 min' },
        { name: 'Orzotto: tostato e cotto come il risotto', time: '25-30 min' },
        { name: 'Bollito e freddo in insalata', time: '25-30 min' },
      ],
      dosePerPerson: '60-80 g crudo',
      rawToCooked: '100 g crudi diventano circa 250-300 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio e all’asciutto', lasts: '1 anno' },
        { where: 'frigo', how: 'Cotto, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore rancido o di muffa, farfalline nel pacco.',
    },
    idee: {
      pairsWith: ['speck', 'fagioli', 'funghi', 'zucca', 'brodo', 'verdure'],
      dishes: ['Minestra d’orzo trentina', 'Orzotto ai funghi', 'Insalata d’orzo', 'Zuppa d’orzo e speck'],
      substitutes: [
        { use: 'farro perlato', ratio: '1 a 1' },
        { use: 'riso Carnaroli per l’orzotto', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 319,
      protein: 9.9,
      carbs: 74.0,
      fat: 1.1,
      fiber: 9.2,
      portion: '70 g crudo',
      source: 'CREA (orzo perlato, crudo), da memoria',
    },
    lessons: ['soffritto', 'mantecare'],
  },
  {
    id: 'farro',
    name: 'Farro',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Cereale antico (Triticum dicoccum e spelta), nutriente e saporito, con il glutine: zuppe, insalate e risotti. In commercio è perlato, decorticato o in farina.',
    varieties: [
      { name: 'Perlato', use: 'cuoce in 15-20 min: insalate, risotti, zuppe' },
      { name: 'Decorticato (integrale)', use: 'più fibra, ammollo 8 ore, 40-50 min: zuppe e contorni' },
      { name: 'Farina di farro', use: 'pane, pasta fresca, dolci rustici, miscelata alla farina di grano' },
    ],
    allergens: ['glutine'],
    priceBand: 2,
    spesa: {
      choose: [
        'Chicchi interi, color nocciola chiaro, confezione recente.',
        'Il farro perlato è il più comodo da usare.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Perlato bollito in acqua salata o brodo', time: '15-20 min' },
        { name: 'Decorticato dopo ammollo', time: '8 ore + 40-50 min' },
        { name: 'Come risotto (farrotto)', time: '25 min' },
      ],
      dosePerPerson: '70-80 g crudo',
      rawToCooked: '100 g crudi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '1 anno' },
        { where: 'frigo', how: 'Cotto, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore rancido o di muffa, tarme.',
    },
    idee: {
      pairsWith: ['pomodorini', 'zucchine', 'funghi', 'legumi', 'feta', 'basilico'],
      dishes: ['Insalata di farro', 'Zuppa di farro e legumi', 'Farrotto ai funghi', 'Farro con verdure'],
      substitutes: [{ use: 'orzo perlato', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 338,
      protein: 15.1,
      carbs: 67.0,
      fat: 2.5,
      fiber: 6.8,
      portion: '70 g crudo',
      source: 'CREA (farro decorticato), da memoria',
    },
    lessons: ['lessare-e-bollire'],
  },
  {
    id: 'grano-saraceno',
    name: 'Grano saraceno',
    emoji: '🌾',
    category: 'cereali',
    description:
      'In realtà un seme (non è un cereale né contiene glutine): in Valtellina, Trentino e Friuli fa i pizzoccheri, la polenta taragna e i “tortei de patate”.',
    varieties: [
      { name: 'Farina di grano saraceno (nera)', use: 'pizzoccheri, polenta taragna, crêpe, biscotti (senza glutine)' },
      { name: 'Chicchi (groats)', use: 'bolliti in zuppe, insalate, pilaf; tostati si chiamano kasha' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Farina grigio-bruna con puntini scuri: è così.',
        'Chicchi interi e puliti. Può essere contaminato da glutine in lavorazione: leggi l’etichetta “senza glutine” se celiaco.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Chicchi bolliti in acqua salata', time: '15-20 min' },
        { name: 'Pizzoccheri: farina di grano saraceno e farina bianca', time: '20 min + cottura 12 min' },
        { name: 'Polenta taragna con burro e formaggio', time: '45 min' },
      ],
      dosePerPerson: '60-70 g crudo',
      rawToCooked: '100 g di chicchi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In barattolo chiuso (la farina rancisce prima)',
          lasts: 'chicchi 1 anno, farina 3-4 mesi',
        },
        { where: 'frigo', how: 'La farina, per tenerla più a lungo', lasts: '6 mesi' },
      ],
      spoiled: 'Odore rancido o amaro.',
    },
    idee: {
      pairsWith: ['burro', 'formaggio', 'verza', 'patate', 'salvia', 'mele'],
      dishes: [
        'Pizzoccheri',
        'Polenta taragna',
        'Tortei di grano saraceno',
        'Insalata di grano saraceno',
        'Crêpe salate',
      ],
      substitutes: [{ use: 'quinoa o miglio (per i chicchi)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 343,
      protein: 13.3,
      carbs: 71.5,
      fat: 3.4,
      fiber: 10.0,
      portion: '60 g crudo',
      source: 'approssimato (CREA, grano saraceno), da memoria',
    },
  },
  {
    id: 'avena',
    name: 'Avena',
    emoji: '🥣',
    category: 'cereali',
    description:
      'Cereale dei fiocchi della colazione e del porridge. Ricca di fibre solubili (beta-glucani). Contiene avenina: può dare problemi ai celiaci anche se senza glutine puro.',
    varieties: [
      { name: 'Fiocchi d’avena (rolled)', use: 'porridge, muesli, biscotti, crumble' },
      { name: 'Fiocchi istantanei (sottili)', use: 'porridge veloce' },
      { name: 'Farina d’avena', use: 'pancake, biscotti, pane' },
      { name: 'Chicchi (groats)', use: 'cuocere come il riso, in zuppe' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: ['Fiocchi interi e integri, senza zuccheri aggiunti.', 'Per i celiaci: avena certificata senza glutine.'],
    },
    cucina: {
      methods: [
        { name: 'Porridge: 1 parte fiocchi, 2 di latte o acqua', time: '5-8 min' },
        { name: 'Overnight oats in frigo con latte e yogurt', time: '8-12 ore' },
        { name: 'Nei biscotti e nel crumble', time: '12-15 min a 180 °C' },
      ],
      dosePerPerson: '40-50 g di fiocchi a colazione',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '6-12 mesi' }],
      spoiled: 'Odore rancido (molto grasso), tarme, muffa.',
    },
    idee: {
      pairsWith: ['latte', 'yogurt', 'frutta', 'miele', 'cannella', 'frutta secca'],
      dishes: ['Porridge', 'Overnight oats', 'Biscotti all’avena', 'Muesli', 'Pancake d’avena'],
      substitutes: [{ use: 'fiocchi di farro o di orzo', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 372,
      protein: 13.0,
      carbs: 66.0,
      fat: 7.0,
      fiber: 10.0,
      portion: '40 g di fiocchi (circa 150 kcal)',
      source: 'approssimato (CREA, fiocchi d’avena), da memoria',
    },
  },
  {
    id: 'miglio',
    name: 'Miglio',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Piccoli chicchi gialli, senza glutine, leggeri e delicati: cuociono in 20 minuti. Usati in zuppe, polpette e come alternativa al riso.',
    priceBand: 2,
    spesa: {
      choose: ['Chicchi gialli e puliti, non polverosi. Meglio decorticato e sciacquato prima di cuocere.'],
    },
    cucina: {
      methods: [
        { name: 'Tostato e bollito con 2 parti d’acqua', time: '20 min' },
        { name: 'In polpette e burger vegetali', time: '20 min + forno' },
      ],
      dosePerPerson: '60-70 g crudo',
      rawToCooked: '100 g crudi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '6-12 mesi' },
        { where: 'frigo', how: 'Cotto, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore rancido o amaro.',
    },
    idee: {
      pairsWith: ['verdure', 'zucca', 'zenzero', 'curry', 'legumi'],
      dishes: ['Miglio con verdure', 'Polpette di miglio', 'Zuppa di miglio e zucca', 'Insalata di miglio'],
      substitutes: [{ use: 'quinoa o couscous', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 354,
      protein: 11.0,
      carbs: 72.9,
      fat: 4.2,
      fiber: 3.8,
      portion: '60 g crudo',
      source: 'approssimato (CREA, miglio decorticato), da memoria',
    },
  },
  {
    id: 'quinoa',
    name: 'Quinoa',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Pseudo-cereale andino, senza glutine, con proteine complete. Cuoce in 15 minuti e va sciacquata per togliere le saponine amare.',
    priceBand: 3,
    spesa: {
      choose: [
        'Bianca, rossa o nera: la bianca è più delicata, la rossa e la nera tengono meglio in insalata.',
        'Sciacquata a lungo prima di cuocere.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Sciacquata, poi bollita con 2 parti d’acqua', time: '15 min + 5 di riposo' },
        { name: 'Tostata in padella prima di cuocere per più aroma', time: '2 min' },
      ],
      dosePerPerson: '60-70 g crudo',
      rawToCooked: '100 g crudi diventano circa 300 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotta, in contenitore chiuso', lasts: '4-5 giorni' },
      ],
      spoiled: 'Odore rancido, muffa; amaro persistente per mancato risciacquo.',
    },
    idee: {
      pairsWith: ['avocado', 'ceci', 'verdure arrostite', 'limone', 'feta', 'erbe aromatiche'],
      dishes: ['Insalata di quinoa', 'Bowl con verdure', 'Burger di quinoa', 'Quinoa con legumi'],
      substitutes: [{ use: 'miglio o couscous', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 368,
      protein: 14.1,
      carbs: 57.0,
      fat: 6.1,
      fiber: 7.0,
      portion: '60 g crudo',
      source: 'approssimato (USDA/CREA), da memoria',
    },
  },
  {
    id: 'couscous',
    name: 'Couscous',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Granelli di semola di grano duro: si cucina in 5 minuti con acqua calda. Nella versione trapanese e maghrebina si cuoce a vapore sopra uno stufato.',
    varieties: [
      { name: 'Precotto (istantaneo)', use: 'basta acqua bollente: insalate, contorni, stufati' },
      { name: 'Integrale', use: 'più fibra: contorni e insalate' },
      { name: 'Perlato (israeliano)', use: 'palline più grandi: zuppe, insalate' },
    ],
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: ['Granelli regolari e chiari. Il precotto è il più usato.'],
    },
    cucina: {
      methods: [
        {
          name: 'Precotto: stesso volume di acqua o brodo bollente, coperto, sgranato con la forchetta',
          time: '5 min',
        },
        { name: 'A vapore (tradizionale) sopra lo stufato', time: '30-40 min' },
      ],
      dosePerPerson: '60-80 g crudo',
      rawToCooked: '100 g crudi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotto, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore rancido o di muffa, farfalline.',
    },
    idee: {
      pairsWith: ['agnello', 'ceci', 'verdure', 'pesce', 'menta', 'uvetta', 'harissa'],
      dishes: ['Couscous di verdure', 'Couscous di pesce', 'Insalata di couscous', 'Couscous con agnello'],
      substitutes: [{ use: 'bulgur o quinoa', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 356,
      protein: 12.0,
      carbs: 72.5,
      fat: 0.6,
      fiber: 3.5,
      portion: '70 g crudo',
      source: 'approssimato (CREA, couscous), da memoria',
    },
  },
  {
    id: 'bulgur',
    name: 'Bulgur',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Grano duro spezzato e precotto: si reidrata in acqua calda in pochi minuti. Base del tabbouleh e di molti piatti mediorientali.',
    allergens: ['glutine'],
    priceBand: 2,
    spesa: {
      choose: ['Fine per il tabbouleh e le polpette (kibbe), grosso per i pilaf.'],
    },
    cucina: {
      methods: [
        { name: 'Fine: ammollo in acqua calda', time: '10-15 min' },
        { name: 'Grosso: bollito come il riso', time: '12-15 min' },
      ],
      dosePerPerson: '60-70 g crudo',
      rawToCooked: '100 g crudi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1 anno' },
        { where: 'frigo', how: 'Cotto, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore rancido, farfalline, muffa.',
    },
    idee: {
      pairsWith: ['prezzemolo', 'menta', 'pomodori', 'limone', 'cetrioli', 'ceci'],
      dishes: ['Tabbouleh', 'Pilaf di bulgur', 'Kibbe', 'Insalata di bulgur'],
      substitutes: [{ use: 'couscous o farro perlato', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 342,
      protein: 12.3,
      carbs: 63.0,
      fat: 1.3,
      fiber: 12.5,
      portion: '60 g crudo',
      source: 'approssimato (USDA/CREA), da memoria',
    },
  },
  {
    id: 'farina-di-segale',
    name: 'Farina di segale',
    emoji: '🌾',
    category: 'cereali',
    description:
      'Farina scura e acidula della montagna alpina: il pane di segale trentino-altoatesino, lo Schüttelbrot e i canederli di segale. Povera di glutine, poco elastica.',
    allergens: ['glutine'],
    priceBand: 2,
    spesa: {
      choose: ['Integrale o semintegrale per il pane scuro; si miscela con farina di grano per far lievitare.'],
    },
    cucina: {
      methods: [
        { name: 'Pane di segale (30-70% mista a farina di grano)', time: 'lievitazione 3-12 ore' },
        { name: 'Con lievito madre per un sapore acidulo', time: 'lievitazione lunga' },
      ],
      dosePerPerson: '50-60 g di farina nel pane',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '3-6 mesi' },
        { where: 'frigo', how: 'Per tenerla più a lungo', lasts: '9 mesi' },
      ],
      spoiled: 'Odore rancido o di muffa, tarme.',
    },
    idee: {
      pairsWith: ['semi di cumino', 'finocchio', 'burro', 'speck', 'formaggi'],
      dishes: ['Pane di segale', 'Schüttelbrot', 'Canederli di pane di segale', 'Crostini di segale'],
      substitutes: [{ use: 'farina integrale di grano tenero', ratio: '1 a 1 (più elastica)' }],
    },
    nutrition: {
      kcal: 335,
      protein: 9.5,
      carbs: 61.0,
      fat: 1.7,
      fiber: 13.0,
      portion: '60 g',
      source: 'approssimato (CREA, farina di segale integrale), da memoria',
    },
    lessons: ['pane'],
  },
  {
    id: 'farina-di-castagne',
    name: 'Farina di castagne',
    emoji: '🌰',
    category: 'cereali',
    description:
      'Castagne secche macinate: dolce naturale e senza glutine, usata per castagnaccio, necci, dolci e pasta. Ricorda la cucina povera dell’Appennino e dell’arco alpino.',
    priceBand: 3,
    spesa: {
      choose: [
        'Profumo di castagna, colore nocciola chiaro.',
        'Scegli un produttore locale con castagne essiccate a legna.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Castagnaccio: farina, acqua, olio, pinoli e rosmarino', time: '35-40 min a 180 °C' },
        { name: 'Necci: crêpe di farina di castagne', time: '3 min per lato' },
        { name: 'In miscela con farina di grano per pane e dolci', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '50-70 g di farina',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio e al fresco', lasts: '6 mesi' },
        { where: 'frigo', how: 'Per tenerla più a lungo', lasts: '9 mesi' },
      ],
      spoiled: 'Odore rancido o di muffa, tarme (frequenti).',
    },
    idee: {
      pairsWith: ['pinoli', 'uvetta', 'rosmarino', 'ricotta', 'miele', 'cioccolato'],
      dishes: ['Castagnaccio', 'Necci', 'Tagliatelle di castagne', 'Dolci di castagne'],
      substitutes: [{ use: 'farina di mais o grano saraceno', ratio: '1 a 1 (sapore diverso)' }],
    },
    nutrition: {
      kcal: 369,
      protein: 5.8,
      carbs: 76.0,
      fat: 3.7,
      fiber: 10.0,
      portion: '60 g',
      source: 'approssimato (CREA, farina di castagne), da memoria',
    },
  },
  {
    id: 'pasta-all-uovo',
    name: 'Pasta all’uovo',
    emoji: '🍝',
    category: 'cereali',
    description:
      'Pasta di farina e uova: tagliatelle, lasagne, tortellini. Fresca è più morbida e assorbe il condimento; secca regge più a lungo ed è comoda da tenere in dispensa.',
    varieties: [
      {
        name: 'Fresca (tagliatelle, pappardelle, lasagne)',
        use: 'ragù, sughi di funghi, burro e salvia: cuoce in 2-4 min',
      },
      { name: 'Secca (nidi di tagliatelle)', use: 'ragù, in brodo, lasagne: cuoce in 6-8 min' },
      { name: 'Ripiena (tortellini, ravioli, agnolotti)', use: 'in brodo o con burro e salvia' },
    ],
    allergens: ['glutine', 'uova'],
    priceBand: 2,
    spesa: {
      choose: [
        'Fresca: ingredienti solo farina e uova (almeno 4 uova per kg), data di scadenza breve.',
        'Secca: lista corta di ingredienti, colore giallo carico.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Fresca: acqua salata a bollore, cotta e scolata subito', time: '2-4 min' },
        { name: 'Secca', time: '6-8 min' },
        { name: 'Al forno: lasagne con ragù e besciamella', time: '35-40 min a 180 °C' },
      ],
      dosePerPerson: '100-120 g fresca; 80 g secca',
      rawToCooked: '100 g secca diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresca: nella confezione chiusa o nel cartoccio', lasts: '2-3 giorni' },
        {
          where: 'freezer',
          how: 'Fresca: a nidi su un vassoio, poi in sacchetto, cotta senza scongelare',
          lasts: '3 mesi',
        },
        { where: 'dispensa', how: 'Secca: in confezione chiusa', lasts: '12-18 mesi' },
      ],
      spoiled: 'Fresca: macchie scure o verdi, odore acido, viscida.',
    },
    idee: {
      pairsWith: ['ragù', 'burro', 'salvia', 'funghi', 'parmigiano', 'prosciutto', 'piselli'],
      dishes: ['Tagliatelle al ragù', 'Lasagne', 'Tortellini in brodo', 'Pappardelle al cinghiale'],
      substitutes: [{ use: 'pasta di semola con un uovo', ratio: '100 g per 1 uovo' }],
    },
    nutrition: {
      kcal: 371,
      protein: 13.0,
      carbs: 75.0,
      fat: 2.5,
      fiber: 3.0,
      portion: '80 g secca (circa 300 kcal)',
      source: 'approssimato (CREA, pasta all’uovo secca), da memoria',
    },
    lessons: ['pasta-fresca-all-uovo', 'lessare-e-bollire', 'roux-e-besciamella'],
  },
  {
    id: 'pan-bauletto',
    name: 'Pan bauletto',
    emoji: '🍞',
    category: 'cereali',
    description:
      'Pane morbido in cassetta, già a fette, con un po’ di olio e zucchero: dura molto più del pane fresco. Bianco, integrale o ai cereali.',
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: ['Integrale con farina integrale al primo posto, poco zucchero.'],
      check: ['Allergeni: può contenere soia, latte o sesamo, leggi l’etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Tostato', time: '2-3 min' },
        { name: 'Toast in padella o sulla piastra', time: '3 min per lato' },
        { name: 'Ammollato in uovo e latte, per il French toast', time: '3 min per lato' },
      ],
      dosePerPerson: '2 fette, 50-60 g',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Nel suo sacchetto ben chiuso', lasts: '5-7 giorni da aperto' },
        { where: 'freezer', how: 'A fette: si tostano da congelate', lasts: '2-3 mesi' },
      ],
      spoiled: 'Muffa, anche su una fetta sola: butta tutto il pacco.',
    },
    idee: {
      pairsWith: ['prosciutto cotto', 'fontina', 'hummus', 'crema di nocciole', 'burro', 'uova'],
      dishes: ['Toast', 'French toast', 'Tramezzini', 'Avocado toast'],
      substitutes: [{ use: 'pane comune a fette', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 270,
      protein: 8,
      carbs: 48,
      fat: 4.5,
      fiber: 3.5,
      portion: '2 fette, 50 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
]
