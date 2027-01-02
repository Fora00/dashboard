// Glossario: frutta (CU3). One entry per fruit product of seasonal.ts (`seasonalName`).
//
// Sources: no web lookup was done for this file. The content is general Italian kitchen knowledge,
// written from what these references say and cross-checked against them from memory:
// - CREA (ex INRAN), "Linee guida per una sana alimentazione" and Tabelle di composizione degli
//   alimenti (waste/edible part, storage notes);
// - Il Cucchiaio d'Argento and Giallozafferano "come conservare" / "come scegliere" pages;
// - Slow Food and Visit Trentino pages for the local varieties (mele, noci, castagne, susine);
// - Ministero della Salute, "Conservazione degli alimenti in casa" (fridge 0-4 C, freezer -18 C).
// Times and doses are practical averages, not recipes. Re-check anything safety related
// (e.g. chestnut and fig storage) before trusting it for a large batch.
// Nutrition (CU5): per 100 g of raw edible part. NOT looked up line by line: the values were written
// from memory of the CREA tables (Tabelle di composizione degli alimenti) and USDA FoodData Central,
// rounded, and checked only for internal consistency (kcal vs macros, see foods.test.ts). Entries
// marked source 'stima (...)' are not in CREA or are less certain. Re-check against CREA before relying
// on a number for a diet.
import type { Food } from '../foods'

export const FRUTTA: readonly Food[] = [
  {
    id: 'mele',
    name: 'Mele',
    emoji: '🍎',
    category: 'frutta',
    seasonalName: 'Mele',
    description:
      'La frutta del Trentino per eccellenza: si conserva per mesi e si usa cruda, cotta e nei dolci. La varietà fa la differenza tra una torta soffice e una che si sfalda.',
    varieties: [
      { name: 'Golden Delicious', use: 'dolce e morbida: da mangiare cruda, frullati, torte soffici' },
      { name: 'Renetta', use: 'acidula e soda, tiene la cottura: strudel, torte, mele al forno' },
      { name: 'Fuji', use: 'molto dolce e croccante: da mangiare cruda, insalate' },
      { name: 'Gala', use: 'dolce e profumata, buccia sottile: da mangiare cruda, merende' },
      { name: 'Pink Lady', use: 'dolce-acidula e croccante: cruda, insalate, ottima anche al forno' },
      { name: 'Granny Smith', use: 'verde e molto acida: insalate, salse per carne, crostate' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 44,
      protein: 0.2,
      carbs: 10,
      fat: 0,
      fiber: 2.6,
      portion: '1 mela media, 150 g',
      source: 'CREA: Mele, fresche, con buccia',
    },
    lessons: ['spicchi'],
    spesa: {
      choose: [
        'Dure e pesanti per la loro dimensione, buccia tesa e lucida.',
        'Per cuocerle: renetta o Granny Smith; da crude: Fuji, Gala, Pink Lady.',
      ],
      check: ['Niente zone molli o macchie scure che affondano al tatto.', 'Picciolo ancora attaccato: dura di più.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda a spicchi o grattugiata', time: '5 min' },
        { name: 'Al forno intera, scavata del torsolo', time: '30-40 min a 180 °C' },
        { name: 'Compota a pezzi con poca acqua e limone', time: '15-20 min' },
        { name: 'Strudel o torta (a fettine sottili)', time: '35-45 min a 180 °C' },
      ],
      dosePerPerson: '1 mela (150-200 g); in torta 1 mela media a persona',
      rawToCooked: 'In compota perde un po’ di volume: 1 kg di mele crude danno circa 700-800 g di compota',
      waste: 'Circa 10-15% (torsolo e picciolo, più la buccia se la togli)',
    },
    conserva: {
      places: [
        {
          where: 'cantina',
          how: 'Cassetta in un solo strato, in luogo fresco e buio, senza toccarsi',
          lasts: '2-4 mesi (renette e Pink Lady di più)',
        },
        {
          where: 'frigo',
          how: 'Nel cassetto della frutta, separate dalle altre: producono etilene che fa maturare in fretta',
          lasts: '3-4 settimane',
        },
        {
          where: 'freezer',
          how: 'A fette, già sbucciate e con un po’ di limone, su un vassoio e poi in sacchetto',
          lasts: '8-10 mesi (per cottura, non da crude)',
        },
      ],
      spoiled: 'Buccia grinzosa, polpa farinosa o molle, macchie marroni umide, odore di fermentato.',
    },
    idee: {
      pairsWith: ['cannella', 'limone', 'noci', 'formaggi stagionati', 'sedano', 'yogurt', 'maiale'],
      dishes: [
        'Strudel',
        'Torta di mele',
        'Insalata mele, sedano e noci',
        'Mele al forno',
        'Salsa di mele per il maiale',
      ],
      substitutes: [{ use: 'pere sode nelle torte', ratio: '1 a 1' }],
    },
  },
  {
    id: 'pere',
    name: 'Pere',
    emoji: '🍐',
    category: 'frutta',
    seasonalName: 'Pere',
    description:
      'Dolci e succose, delicate: maturano dopo la raccolta e vanno mangiate al momento giusto. Le varietà sode reggono la cottura.',
    varieties: [
      { name: 'Abate Fetel', use: 'lunga, dolce e profumata: da mangiare cruda, con i formaggi' },
      { name: 'Williams', use: 'molto succosa e morbida: cruda, frullati, composte' },
      { name: 'Kaiser', use: 'buccia ruvida e polpa soda: cruda e cotta, conserva bene' },
      { name: 'Decana del Comizio', use: 'dolcissima e burrosa: cruda a fine pasto' },
      { name: 'Martin Sec', use: 'soda, tiene la cottura: pere al vino, al forno' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 43,
      protein: 0.3,
      carbs: 8.8,
      fat: 0.1,
      fiber: 3.8,
      portion: '1 pera media, 170 g',
      source: 'CREA: Pere, fresche, senza buccia',
    },
    spesa: {
      choose: [
        'Compra un po’ acerbe se non le mangi subito: maturano a casa in 2-4 giorni.',
        'Per cuocerle scegli varietà sode (Martin Sec, Kaiser).',
      ],
      check: ['Premi vicino al picciolo: se cede appena, è pronta.', 'Evita le ammaccature, dentro diventano marroni.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda a fette' },
        { name: 'Cotta nel vino rosso con spezie', time: '30-40 min' },
        { name: 'Al forno con miele', time: '25-30 min a 180 °C' },
        { name: 'Composta', time: '20 min' },
      ],
      dosePerPerson: '1 pera (150-200 g)',
      waste: 'Circa 10-15% (torsolo e picciolo)',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'A temperatura ambiente finché non sono mature (2-4 giorni)',
          lasts: 'fino a maturazione',
        },
        { where: 'frigo', how: 'Da mature, nel cassetto della frutta', lasts: '3-5 giorni (le sode: 2-3 settimane)' },
        { where: 'freezer', how: 'Cotte a pezzi o in purea', lasts: '6-8 mesi' },
      ],
      spoiled: 'Polpa scura e molle attorno al torsolo, buccia con macchie molli, odore alcolico.',
    },
    idee: {
      pairsWith: [
        'formaggi erborinati',
        'gorgonzola',
        'noci',
        'cioccolato fondente',
        'miele',
        'vino rosso',
        'cannella',
      ],
      dishes: ['Pere e gorgonzola', 'Pere al vino', 'Torta pere e cioccolato', 'Risotto pere e taleggio'],
      substitutes: [{ use: 'mele renette', ratio: '1 a 1' }],
    },
  },
  {
    id: 'uva',
    name: 'Uva',
    emoji: '🍇',
    category: 'frutta',
    seasonalName: 'Uva',
    description:
      'Da tavola, bianca o nera, a grappolo: si mangia cruda, ma è anche base di dolci, schiacciate e mostarde. L’uva da vino è un’altra cosa.',
    varieties: [
      { name: 'Italia (bianca)', use: 'chicchi grandi e croccanti, con semi: da tavola' },
      { name: 'Regina', use: 'dolce, con semi: da tavola, ottima da conservare' },
      { name: 'Black Magic / uva nera senza semi', use: 'merende, insalate, da congelare' },
      { name: 'Fragola (uva americana)', use: 'aroma intenso, buccia scivolosa: succo e marmellata' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 64,
      protein: 0.5,
      carbs: 15.6,
      fat: 0.1,
      fiber: 1.5,
      portion: '1 grappolino, 100 g',
      source: 'CREA: Uva, fresca',
    },
    spesa: {
      choose: ['Grappoli compatti con raspo verde e flessibile.', 'Chicchi ben attaccati: se cadono, è vecchia.'],
      check: [
        'Patina bianca (pruina) = fresca, non è un trattamento.',
        'Niente chicchi marci o raspo secco e marrone.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Cruda, lavata al momento' },
        { name: 'Schiacciata con l’uva', time: '30-40 min a 200 °C' },
        { name: 'Arrostita con carni o formaggi', time: '15 min a 200 °C' },
        { name: 'Congelata a chicchi come ghiacciolo' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 5-10% (raspo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Non lavata, nel sacchetto forato, nel cassetto della frutta', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Chicchi staccati su un vassoio e poi in sacchetto', lasts: '8-10 mesi' },
      ],
      spoiled: 'Chicchi molli, che colano, con muffa bianca; odore di aceto; raspo secco e nero.',
    },
    idee: {
      pairsWith: ['formaggi freschi', 'noci', 'rosmarino', 'focaccia', 'yogurt', 'maiale'],
      dishes: ['Schiacciata con l’uva', 'Insalata di pollo e uva', 'Mostarda d’uva', 'Uva e gorgonzola'],
    },
  },
  {
    id: 'ciliegie',
    name: 'Ciliegie',
    emoji: '🍒',
    category: 'frutta',
    seasonalName: 'Ciliegie',
    description:
      'Frutto d’inizio estate, delicato e di breve stagione: dolci (duroni) o acidule (amarene, marasche). Da mangiare presto.',
    varieties: [
      { name: 'Duroni (es. Kordia, Regina)', use: 'polpa soda e dolce: da mangiare crude' },
      { name: 'Tenere (es. Bigarreau)', use: 'più morbide e dolci: crude, gelati' },
      { name: 'Amarene e marasche', use: 'acide: confetture, torte, sciroppo, sotto spirito' },
    ],
    priceBand: 3,
    nutrition: {
      kcal: 48,
      protein: 0.8,
      carbs: 11,
      fat: 0.1,
      fiber: 1.3,
      portion: '10 ciliegie, 80 g',
      source: 'CREA: Ciliege, fresche',
    },
    spesa: {
      choose: ['Lucide, sode, con picciolo verde e attaccato.', 'Colore scuro uniforme per la varietà.'],
      check: ['Niente tagli o spaccature: marciscono in fretta.', 'Peduncolo secco o marrone = vecchie.'],
    },
    cucina: {
      methods: [
        { name: 'Crude' },
        { name: 'Clafoutis o torta, snocciolate', time: '35-40 min a 180 °C' },
        { name: 'Confettura', time: '30-40 min' },
        { name: 'Sciroppo o sotto spirito', time: 'barattolo, 1 mese di attesa' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 10-15% (nocciolo e picciolo)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Non lavate, in una ciotola coperta o nel sacchetto forato; lavale solo prima di mangiarle',
          lasts: '3-5 giorni',
        },
        { where: 'freezer', how: 'Snocciolate, su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Macchie molli e scure, buccia grinzosa, muffa vicino al picciolo, odore fermentato.',
    },
    idee: {
      pairsWith: ['cioccolato', 'vaniglia', 'mandorle', 'yogurt', 'ricotta', 'anatra'],
      dishes: ['Clafoutis', 'Crostata di ciliegie', 'Confettura', 'Gelato alla ciliegia'],
    },
  },
  {
    id: 'susine',
    name: 'Susine',
    emoji: '🟣',
    category: 'frutta',
    seasonalName: 'Susine',
    description:
      'Piccole prugne dolci e succose, gialle, rosse o nere. In Trentino la Susina di Dro è un prodotto tipico.',
    varieties: [
      { name: 'Susina di Dro', use: 'piccola, dolce e profumata: cruda, confettura' },
      { name: 'Regina Claudia (verde-giallo)', use: 'molto dolce: cruda, torte' },
      { name: 'Prugne nere / Stanley', use: 'polpa soda: forno, torte, marmellata; si essiccano (prugne secche)' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 42,
      protein: 0.5,
      carbs: 10.5,
      fat: 0.1,
      fiber: 1.6,
      portion: '3 susine, 150 g',
      source: 'CREA',
    },
    spesa: {
      choose: [
        'Sode ma che cedono appena alla pressione, con la pruina (patina cerosa).',
        'Colore uniforme e profumo dolce.',
      ],
      check: ['Evita quelle molli o con buccia spaccata e gocce di succo.'],
    },
    cucina: {
      methods: [
        { name: 'Crude' },
        { name: 'Al forno con zucchero e cannella', time: '20-25 min a 180 °C' },
        { name: 'Marmellata', time: '30-40 min' },
        { name: 'Torta (a spicchi, senza nocciolo)', time: '40 min a 180 °C' },
      ],
      dosePerPerson: '3-4 susine (150-200 g)',
      waste: 'Circa 5-8% (nocciolo)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Se ancora sode, lasciale maturare un paio di giorni', lasts: '2-3 giorni' },
        { where: 'frigo', how: 'Da mature, nel cassetto', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Snocciolate, a spicchi', lasts: '8-10 mesi' },
      ],
      spoiled: 'Polpa molle e scura, buccia che si stacca, muffa attorno al picciolo, odore fermentato.',
    },
    idee: {
      pairsWith: ['cannella', 'mandorle', 'yogurt', 'maiale', 'vaniglia'],
      dishes: ['Torta di susine', 'Crumble', 'Marmellata', 'Susine al forno con yogurt'],
      substitutes: [{ use: 'albicocche', ratio: '1 a 1' }],
    },
  },
  {
    id: 'albicocche',
    name: 'Albicocche',
    emoji: '🍑',
    category: 'frutta',
    seasonalName: 'Albicocche',
    description:
      'Frutto d’estate profumato e delicato: la qualità dipende dalla maturazione sull’albero. Quelle troppo sode e pallide sanno di poco.',
    priceBand: 2,
    nutrition: {
      kcal: 42,
      protein: 0.4,
      carbs: 9.8,
      fat: 0.1,
      fiber: 1.5,
      portion: '3 albicocche, 150 g',
      source: 'CREA: Albicocche, fresche',
    },
    spesa: {
      choose: [
        'Colore arancione intenso, anche con un po’ di rosso, profumo dolce.',
        'Leggermente morbide sulle punte.',
      ],
      check: ['Niente macchie verdi o buccia molto dura (acerba).', 'Niente zone scure o spaccate.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda' },
        { name: 'Al forno a metà con miele', time: '15-20 min a 180 °C' },
        { name: 'Marmellata', time: '30-40 min' },
        { name: 'Grigliata', time: '3 min per lato' },
      ],
      dosePerPerson: '3-4 albicocche (150-200 g)',
      waste: 'Circa 5-8% (nocciolo)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Acerbe: a temperatura ambiente per qualche giorno, non al sole', lasts: '2-3 giorni' },
        { where: 'frigo', how: 'Da mature, nel cassetto', lasts: '3-5 giorni' },
        { where: 'freezer', how: 'A metà, snocciolate; per cuocere', lasts: '8-10 mesi' },
      ],
      spoiled: 'Polpa molle e acquosa, muffa, odore acido o alcolico.',
    },
    idee: {
      pairsWith: ['mandorle', 'vaniglia', 'yogurt', 'ricotta', 'rosmarino', 'prosciutto'],
      dishes: ['Crostata di albicocche', 'Marmellata', 'Albicocche grigliate', 'Crumble'],
      substitutes: [{ use: 'pesche', ratio: '1 a 1' }],
    },
  },
  {
    id: 'pesche',
    name: 'Pesche',
    emoji: '🍑',
    category: 'frutta',
    seasonalName: 'Pesche',
    description:
      'Gialle o bianche, a polpa soda o morbida. Il profumo è il segno migliore: una pesca che profuma è matura.',
    varieties: [
      { name: 'Pesca gialla (polpa gialla)', use: 'soda, tiene la cottura: forno, torte, sciroppo' },
      { name: 'Pesca bianca', use: 'dolce e delicata: da mangiare cruda, nel vino, bellini' },
      { name: 'Pesca tabacchiera (platicarpa)', use: 'piatta, molto dolce: da mangiare cruda' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 30,
      protein: 0.8,
      carbs: 6.1,
      fat: 0.1,
      fiber: 1.6,
      portion: '1 pesca media, 150 g',
      source: 'CREA: Pesche, fresche, senza buccia',
    },
    spesa: {
      choose: [
        'Profumo evidente vicino al picciolo.',
        'Cede appena alla pressione del pollice (con delicatezza, senza ammaccare).',
      ],
      check: ['Evita pesche molto dure e senza profumo, restano insapori.', 'Niente macchie marroni o molli.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda a spicchi' },
        { name: 'Al forno ripiena (amaretti)', time: '25-30 min a 180 °C' },
        { name: 'Alla griglia', time: '3-4 min per lato' },
        { name: 'Pelata (30 s in acqua bollente) per marmellate e sciroppi' },
      ],
      dosePerPerson: '1 pesca grande (200 g)',
      waste: 'Circa 10% (nocciolo), 20% con la buccia',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Se dure, a temperatura ambiente finché profumano', lasts: '2-3 giorni' },
        { where: 'frigo', how: 'Da mature, nel cassetto, lontane da altri frutti', lasts: '3-5 giorni' },
        { where: 'freezer', how: 'A fette con un po’ di limone', lasts: '8-10 mesi' },
      ],
      spoiled: 'Polpa farinosa o molle, macchie scure, muffa, odore acido.',
    },
    idee: {
      pairsWith: ['vino bianco', 'amaretti', 'yogurt', 'basilico', 'prosciutto', 'mozzarella'],
      dishes: ['Pesche ripiene', 'Pesche e vino', 'Torta di pesche', 'Insalata con pesca e prosciutto'],
      substitutes: [{ use: 'nettarine', ratio: '1 a 1' }],
    },
  },
  {
    id: 'nettarine',
    name: 'Nettarine',
    emoji: '🍑',
    category: 'frutta',
    seasonalName: 'Nettarine',
    description:
      'Pesche con la buccia liscia: più sode, un po’ più acidule, senza la peluria da togliere. Si usano come le pesche.',
    priceBand: 2,
    nutrition: {
      kcal: 36,
      protein: 1.4,
      carbs: 7,
      fat: 0.1,
      fiber: 1.5,
      portion: '1 nettarina, 150 g',
      source: 'CREA: Peschenoci, fresche',
    },
    spesa: {
      choose: ['Profumo dolce e buccia lucida, senza peluria.', 'Cedono appena alla pressione.'],
      check: ['Evita le molto dure e senza profumo.', 'Niente macchie molli.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda, con la buccia' },
        { name: 'Alla griglia', time: '3-4 min per lato' },
        { name: 'Al forno', time: '20 min a 180 °C' },
        { name: 'Crumble o torta', time: '35-40 min a 180 °C' },
      ],
      dosePerPerson: '1 nettarina (180 g)',
      waste: 'Circa 8-10% (nocciolo)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Se dure, lasciale maturare qualche giorno', lasts: '2-3 giorni' },
        { where: 'frigo', how: 'Da mature, nel cassetto', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'A fette', lasts: '8-10 mesi' },
      ],
      spoiled: 'Polpa molle e scura, buccia grinzosa, muffa, odore di fermentato.',
    },
    idee: {
      pairsWith: ['mozzarella', 'basilico', 'yogurt', 'prosciutto crudo', 'mandorle'],
      dishes: ['Insalata di nettarine e mozzarella', 'Nettarine alla griglia', 'Crumble'],
      substitutes: [{ use: 'pesche', ratio: '1 a 1' }],
    },
  },
  {
    id: 'fragole',
    name: 'Fragole',
    emoji: '🍓',
    category: 'frutta',
    seasonalName: 'Fragole',
    description:
      'Delicate e profumate: si lavano all’ultimo e si mangiano presto. Quelle di stagione e di montagna sono molto più dolci.',
    priceBand: 2,
    nutrition: {
      kcal: 30,
      protein: 0.9,
      carbs: 5.3,
      fat: 0.4,
      fiber: 1.6,
      portion: '1 vaschetta piccola, 150 g',
      source: 'CREA: Fragole, fresche',
    },
    spesa: {
      choose: ['Rosse in modo uniforme fino al picciolo, profumate, calice verde e fresco.'],
      check: [
        'Guarda il fondo della vaschetta: niente succo o muffa.',
        'Fragole bianche vicino al calice = acerbe, non maturano più.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Crude, lavate un attimo prima' },
        { name: 'Marmellata', time: '20-30 min' },
        { name: 'Frullate o in coulis', time: '5 min' },
        { name: 'Macerate con zucchero e limone', time: '30 min' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 5-10% (calice)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Non lavate, in un contenitore sulla carta assorbente, aperto, senza strati sopra',
          lasts: '2-3 giorni',
        },
        {
          where: 'freezer',
          how: 'Intere o tagliate, su un vassoio e poi in sacchetto',
          lasts: '10-12 mesi (non tornano croccanti: per frullati e dolci)',
        },
      ],
      spoiled: 'Muffa grigia, polpa molle che cola, odore di fermentato.',
    },
    idee: {
      pairsWith: ['panna', 'limone', 'aceto balsamico', 'basilico', 'ricotta', 'yogurt'],
      dishes: ['Fragole e panna', 'Torta di fragole', 'Marmellata', 'Macedonia'],
      substitutes: [{ use: 'lamponi o frutti di bosco', ratio: '1 a 1' }],
    },
  },
  {
    id: 'lamponi',
    name: 'Lamponi',
    emoji: '🍇',
    category: 'frutta',
    seasonalName: 'Lamponi',
    description:
      'Piccoli frutti di bosco, dolci e acidi, molto delicati: si schiacciano da soli. Ottimi in dolci e salse.',
    priceBand: 3,
    nutrition: {
      kcal: 49,
      protein: 1,
      carbs: 6.5,
      fat: 0.6,
      fiber: 7.4,
      portion: 'una manciata, 100 g',
      source: 'CREA: Lamponi, freschi',
    },
    spesa: {
      choose: ['Rosso vivo, asciutti, con aspetto turgido.'],
      check: ['Fondo della vaschetta senza macchie o succo.', 'Niente muffa bianca o grigia.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi' },
        { name: 'Coulis (frullati e passati)', time: '5 min' },
        { name: 'Marmellata', time: '20 min' },
        { name: 'In torte e muffin', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '100-150 g',
      waste: 'Quasi nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore largo sulla carta assorbente, non lavati', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Interi su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Muffa, polpa molle o liquida, odore acido.',
    },
    idee: {
      pairsWith: ['cioccolato', 'yogurt', 'panna', 'vaniglia', 'mandorle', 'ricotta'],
      dishes: ['Coulis per gelati e dolci', 'Torta con lamponi e cioccolato', 'Cheesecake', 'Marmellata'],
      substitutes: [{ use: 'more o fragole', ratio: '1 a 1' }],
    },
  },
  {
    id: 'mirtilli',
    name: 'Mirtilli',
    emoji: '🫐',
    category: 'frutta',
    seasonalName: 'Mirtilli',
    description:
      'Piccoli frutti di bosco blu-neri, dolci e leggermente acidi. In Trentino ci sono quelli selvatici di montagna, più piccoli e intensi.',
    priceBand: 3,
    nutrition: {
      kcal: 49,
      protein: 0.9,
      carbs: 10.1,
      fat: 0.2,
      fiber: 3.1,
      portion: 'una manciata, 100 g',
      source: 'CREA: Mirtilli, freschi',
    },
    spesa: {
      choose: ['Sodi, blu scuro con la patina chiara (pruina), asciutti.'],
      check: ['Niente frutti avvizziti o pieni di succo sul fondo.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi' },
        { name: 'Marmellata o composta', time: '15-20 min' },
        { name: 'In muffin e torte (infarinati per non farli affondare)' },
        { name: 'Salsa calda per carni e pancake', time: '10 min' },
      ],
      dosePerPerson: '100-150 g',
      waste: 'Quasi nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Non lavati, in un contenitore ventilato', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Interi, su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Frutti molli, muffa grigia, odore fermentato.',
    },
    idee: {
      pairsWith: ['yogurt', 'ricotta', 'pancake', 'limone', 'cervo e selvaggina', 'vaniglia'],
      dishes: ['Muffin ai mirtilli', 'Pancake', 'Salsa ai mirtilli per la selvaggina', 'Crostata'],
      substitutes: [{ use: 'more', ratio: '1 a 1' }],
    },
  },
  {
    id: 'more',
    name: 'More',
    emoji: '🫐',
    category: 'frutta',
    seasonalName: 'More',
    description:
      'Frutti di bosco dolci e acidi, colorano le dita. Si raccolgono anche selvatiche, dai rovi, a fine estate.',
    priceBand: 3,
    nutrition: {
      kcal: 36,
      protein: 1,
      carbs: 5.1,
      fat: 0.4,
      fiber: 3.2,
      portion: 'una manciata, 100 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Nere, lucide e sode, senza parti rosse (acerbe).'],
      check: ['Evita vaschette bagnate o con frutti molli.'],
    },
    cucina: {
      methods: [
        { name: 'Crude' },
        { name: 'Marmellata', time: '25-30 min' },
        { name: 'Crumble', time: '30 min a 180 °C' },
        { name: 'Coulis', time: '5 min' },
      ],
      dosePerPerson: '100-150 g',
      waste: 'Quasi nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore largo, non lavate', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Intere, su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Muffa, polpa molle, odore acido.',
    },
    idee: {
      pairsWith: ['mele', 'yogurt', 'cioccolato', 'panna', 'vaniglia'],
      dishes: ['Crumble di more e mele', 'Marmellata', 'Torta', 'Gelato'],
      substitutes: [{ use: 'lamponi o mirtilli', ratio: '1 a 1' }],
    },
  },
  {
    id: 'ribes',
    name: 'Ribes',
    emoji: '🍒',
    category: 'frutta',
    seasonalName: 'Ribes',
    description:
      'Piccoli grappoli di frutti rossi, neri o bianchi: acidi, molto aromatici. Quasi sempre cotti, in gelatine e salse.',
    varieties: [
      { name: 'Ribes rosso', use: 'acido e brillante: gelatina, salse, decorazioni' },
      { name: 'Ribes nero', use: 'aroma forte, ricco di vitamina C: confettura, sciroppo, liquore' },
    ],
    priceBand: 3,
    nutrition: {
      kcal: 52,
      protein: 0.9,
      carbs: 9.7,
      fat: 0,
      fiber: 5.8,
      portion: 'una manciata, 100 g',
      source: 'CREA: Ribes, freschi',
    },
    spesa: {
      choose: ['Grappoli freschi, sodi e lucidi, di colore intenso.'],
      check: ['Niente frutti molli o con muffa.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo con zucchero o come decorazione' },
        { name: 'Gelatina o marmellata', time: '20-30 min' },
        { name: 'Salsa per carne e selvaggina', time: '10 min' },
        { name: 'Torta e crostata' },
      ],
      dosePerPerson: '50-100 g',
      waste: 'Circa 10-15% (raspo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Sul raspo, in un contenitore ventilato', lasts: '4-6 giorni' },
        { where: 'freezer', how: 'Staccati dal raspo (con una forchetta), su un vassoio', lasts: '10-12 mesi' },
      ],
      spoiled: 'Frutti molli e colanti, muffa, odore di fermentato.',
    },
    idee: {
      pairsWith: ['selvaggina', 'panna', 'meringa', 'yogurt', 'cioccolato bianco'],
      dishes: ['Gelatina di ribes', 'Salsa per l’arrosto', 'Crostata', 'Pavlova'],
      substitutes: [{ use: 'mirtilli rossi (cranberries)', ratio: '1 a 1' }],
    },
  },
  {
    id: 'uva-spina',
    name: 'Uva spina',
    emoji: '🍈',
    category: 'frutta',
    seasonalName: 'Uva spina',
    description:
      'Bacca verde-gialla leggermente pelosa, molto acida da acerba e dolce-aromatica da matura. Si cucina in marmellate e salse.',
    priceBand: 3,
    nutrition: {
      kcal: 41,
      protein: 0.9,
      carbs: 9,
      fat: 0.6,
      fiber: 4.3,
      portion: 'una manciata, 100 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Bacche sode e traslucide; da cuocere vanno bene anche quelle ancora acerbe.'],
      check: ['Niente muffa o bacche molli e scure.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda (se matura)' },
        { name: 'Marmellata o gelatina', time: '25-30 min' },
        { name: 'Salsa acida per pesce grasso e carni', time: '10-15 min' },
        { name: 'Crumble' },
      ],
      dosePerPerson: '100 g',
      waste: 'Circa 5% (si tolgono i residui del fiore e il picciolo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore ventilato', lasts: '1 settimana' },
        { where: 'freezer', how: 'Intera, su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Molle, con muffa, odore di fermentato.',
    },
    idee: {
      pairsWith: ['panna', 'sgombro', 'maiale', 'sambuco', 'zucchero di canna'],
      dishes: ['Marmellata', 'Salsa per pesce azzurro', 'Crumble', 'Fool (panna e frutta)'],
    },
  },
  {
    id: 'meloni',
    name: 'Meloni',
    emoji: '🍈',
    category: 'frutta',
    seasonalName: 'Meloni',
    description:
      'Cantalupo, retato o liscio: profumato e dolce, al massimo di maturazione si apprezza solo al momento giusto.',
    varieties: [
      { name: 'Cantalupo', use: 'polpa arancione dolcissima: da mangiare crudo, con il prosciutto' },
      { name: 'Retato', use: 'buccia a rete: dolce e profumato, crudo' },
      { name: 'Melone giallo (invernale)', use: 'più delicato, buccia liscia: crudo, sorbetti' },
    ],
    priceBand: 2,
    nutrition: { kcal: 33, protein: 0.9, carbs: 7.4, fat: 0.2, fiber: 0.9, portion: '1 fetta, 200 g', source: 'CREA' },
    spesa: {
      choose: [
        'Pesante per la dimensione, profumo dolce dal picciolo.',
        'Cede appena premendo la parte opposta al picciolo.',
      ],
      check: ['Niente macchie molli o buccia ammaccata.', 'Se non profuma, resta insapore.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo a spicchi' },
        { name: 'Frullato o sorbetto' },
        { name: 'Con il prosciutto crudo' },
        { name: 'Zuppa fredda', time: '5 min + frigo' },
      ],
      dosePerPerson: '250-300 g (con la buccia)',
      waste: 'Circa 40-50% (buccia e semi)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Intero e acerbo, a temperatura ambiente', lasts: '2-5 giorni' },
        {
          where: 'frigo',
          how: 'A fette in un contenitore chiuso (odore forte); intero, in frigo da maturo',
          lasts: '3-4 giorni a fette, 1 settimana intero',
        },
        { where: 'freezer', how: 'A cubetti, per frullati', lasts: '6 mesi' },
      ],
      spoiled: 'Buccia con macchie molli, polpa acquosa e fermentata, odore alcolico.',
    },
    idee: {
      pairsWith: ['prosciutto crudo', 'menta', 'mozzarella', 'basilico', 'lime'],
      dishes: ['Prosciutto e melone', 'Sorbetto di melone', 'Zuppa fredda di melone', 'Insalata con feta'],
      substitutes: [{ use: 'anguria nelle insalate', ratio: '1 a 1' }],
    },
  },
  {
    id: 'angurie',
    name: 'Angurie',
    emoji: '🍉',
    category: 'frutta',
    seasonalName: 'Angurie',
    description: 'Cocomero: acquosa e rinfrescante, in estate. Contiene molta acqua e pochi zuccheri per porzione.',
    priceBand: 1,
    nutrition: { kcal: 16, protein: 0.4, carbs: 3.7, fat: 0.1, fiber: 0.2, portion: '1 fetta, 300 g', source: 'CREA' },
    spesa: {
      choose: [
        'Pesante per la dimensione, suono sordo se la picchietti.',
        'Macchia gialla (appoggio a terra) di colore cremoso: maturata al sole.',
      ],
      check: ['Niente crepe o tagli profondi.', 'Meglio intera che già tagliata a fette di giorni.'],
    },
    cucina: {
      methods: [
        { name: 'A fette o a cubetti' },
        { name: 'Frullata o sorbetto', time: '5 min' },
        { name: 'Alla griglia (fette spesse)', time: '2-3 min per lato' },
        { name: 'Insalata con feta e menta' },
      ],
      dosePerPerson: '300-400 g (con la buccia)',
      waste: 'Circa 40-50% (buccia)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Intera, al fresco e all’ombra', lasts: '1-2 settimane' },
        { where: 'frigo', how: 'A fette, coperta con pellicola o in contenitore', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'A cubetti, per frullati', lasts: '6 mesi (diventa molle)' },
      ],
      spoiled: 'Polpa farinosa o viscida, odore acido o di fermentato.',
    },
    idee: {
      pairsWith: ['feta', 'menta', 'lime', 'basilico', 'peperoncino'],
      dishes: ['Insalata di anguria e feta', 'Granita', 'Succo fresco', 'Anguria alla griglia'],
    },
  },
  {
    id: 'fichi',
    name: 'Fichi',
    emoji: '🫐',
    category: 'frutta',
    seasonalName: 'Fichi',
    description:
      'Dolcissimi e delicatissimi, con polpa ricca di semini. Si mangiano maturi, e cadono in fretta: da consumare entro uno o due giorni.',
    varieties: [
      { name: 'Fichi neri / viola', use: 'molto dolci: crudi, con formaggi' },
      { name: 'Fichi verdi / bianchi', use: 'delicati e dolci: crudi, marmellata' },
      { name: 'Fichi secchi', use: 'dolci e da dispensa: torte, formaggi, colazioni' },
    ],
    priceBand: 3,
    nutrition: {
      kcal: 63,
      protein: 0.9,
      carbs: 14.2,
      fat: 0.2,
      fiber: 2,
      portion: '3 fichi, 150 g',
      source: 'CREA: Fichi, freschi',
    },
    spesa: {
      choose: ['Morbidi ma non molli, con goccia di zucchero all’apice (“lacrima”).', 'Profumo dolce.'],
      check: ['Niente crepe molto aperte o muffa.', 'Evita fichi duri: sono acerbi e non maturano.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi, interi o a metà' },
        { name: 'Al forno con miele', time: '10-15 min a 200 °C' },
        { name: 'Alla griglia', time: '2-3 min' },
        { name: 'Marmellata', time: '30-40 min' },
      ],
      dosePerPerson: '3-4 fichi (150-200 g)',
      waste: 'Circa 10% (picciolo, buccia se spessa)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un solo strato in un contenitore, non lavati', lasts: '1-2 giorni, massimo 3' },
        { where: 'freezer', how: 'Interi, su un vassoio', lasts: '6-8 mesi (per cottura)' },
      ],
      spoiled: 'Polpa molle e acquosa, muffa, odore acido o di aceto.',
    },
    idee: {
      pairsWith: ['prosciutto crudo', 'gorgonzola', 'ricotta', 'miele', 'noci', 'burrata'],
      dishes: ['Fichi e prosciutto', 'Fichi al forno con miele', 'Marmellata di fichi', 'Crostata'],
      substitutes: [{ use: 'pere mature', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cachi',
    name: 'Cachi',
    emoji: '🟠',
    category: 'frutta',
    seasonalName: 'Cachi',
    description:
      'Il cachi classico è astringente finché non è molto maturo e quasi gelatinoso; il cachi-mela si mangia sodo come una mela.',
    varieties: [
      { name: 'Cachi classico (Rojo Brillante / “di Napoli”)', use: 'da mangiare molto maturo, col cucchiaio' },
      { name: 'Cachi mela (Fuyu)', use: 'si mangia sodo, a fette, non astringente' },
    ],
    priceBand: 2,
    nutrition: { kcal: 65, protein: 0.5, carbs: 15.3, fat: 0.3, fiber: 2.5, portion: '1 cachi, 200 g', source: 'CREA' },
    spesa: {
      choose: [
        'Classico: morbido, buccia sottile e liscia, colore arancione intenso.',
        'Cachi mela: sodo, da mangiare subito.',
      ],
      check: ['Il classico acerbo è astringente (allappa la bocca).', 'Evita macchie nere estese o muffa.'],
    },
    cucina: {
      methods: [
        { name: 'Col cucchiaio, dopo aver tolto il calice' },
        { name: 'Frullato in mousse o gelato', time: '5 min' },
        { name: 'A fette (cachi mela)' },
        { name: 'In torte e budini', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '1 cachi (150-200 g)',
      waste: 'Circa 10-20% (calice, buccia se tolta)',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'Se acerbi, lasciali maturare vicino a una mela o in un sacchetto di carta',
          lasts: '3-7 giorni',
        },
        { where: 'frigo', how: 'Da maturi, interi', lasts: '3-5 giorni' },
        { where: 'freezer', how: 'La polpa passata, in vaschette', lasts: '6-8 mesi' },
      ],
      spoiled: 'Buccia con macchie nere molli, odore fermentato, polpa che cola.',
    },
    idee: {
      pairsWith: ['yogurt', 'ricotta', 'panna', 'noci', 'cannella', 'cioccolato'],
      dishes: ['Mousse di cachi', 'Gelato', 'Cachi e ricotta', 'Torta di cachi'],
    },
  },
  {
    id: 'castagne',
    name: 'Castagne',
    emoji: '🌰',
    category: 'frutta',
    seasonalName: 'Castagne',
    description:
      'Frutto autunnale della montagna: ricco di amido, si mangia cotto (caldarroste, lessate, in zuppe) o secco e trasformato in farina.',
    varieties: [
      { name: 'Marroni', use: 'grandi e dolci, si sbucciano bene: caldarroste, marron glacé, dolci' },
      { name: 'Castagne comuni', use: 'più piccole: caldarroste, lessate, puree' },
      { name: 'Castagne secche / farina di castagne', use: 'zuppe, castagnaccio, polenta, necci' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 174,
      protein: 2.9,
      carbs: 36.7,
      fat: 1.7,
      fiber: 4.7,
      portion: '8 castagne, 80 g',
      source: 'CREA: Castagne',
    },
    spesa: {
      choose: ['Lucide, pesanti, sode, senza fori.', 'Il guscio deve essere tutto intero.'],
      check: [
        'Una castagna leggera e che sbatte dentro il guscio è secca o vuota.',
        'Fori piccoli = larve (castagne bacate).',
      ],
    },
    cucina: {
      methods: [
        { name: 'Caldarroste: incisione e forno o padella con i fori', time: '20-25 min a 200 °C' },
        { name: 'Lessate con alloro o finocchio selvatico', time: '35-45 min' },
        { name: 'Puré e dolci (dopo la cottura)', time: 'secondo la ricetta' },
        { name: 'Farina di castagne: castagnaccio', time: '30-40 min a 190 °C' },
      ],
      dosePerPerson: '150-250 g con il guscio',
      rawToCooked: 'Perdono circa il 25-30% di peso con il guscio e la pelle',
      waste: 'Circa 20-25% (guscio e pellicola)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Crude in un sacchetto di carta o di rete, non chiuse', lasts: '1-2 settimane' },
        {
          where: 'cantina',
          how: 'Per qualche giorno in luogo fresco e ventilato; poi vanno in frigo o in freezer',
          lasts: '5-7 giorni',
        },
        { where: 'freezer', how: 'Già lessate e sbucciate, o crude intagliate', lasts: '8-10 mesi' },
      ],
      spoiled: 'Guscio molle, muffa, odore di fermentato, polpa nera o marrone scuro e asciutta.',
    },
    idee: {
      pairsWith: ['vino rosso', 'cioccolato', 'panna', 'cavolini di Bruxelles', 'selvaggina', 'rosmarino'],
      dishes: ['Caldarroste', 'Zuppa di castagne', 'Castagnaccio', 'Montebianco', 'Castagne come contorno'],
      substitutes: [{ use: 'farina di castagne con farina di mais nei dolci rustici', ratio: 'a occhio' }],
    },
  },
  {
    id: 'noci',
    name: 'Noci',
    emoji: '🌰',
    category: 'frutta',
    seasonalName: 'Noci',
    description:
      'Frutta secca da guscio, ricca di grassi buoni: da mangiare da sola o in cucina. In Trentino la Noce del Bleggio è un presidio Slow Food.',
    allergens: ['frutta-a-guscio'],
    priceBand: 2,
    nutrition: {
      kcal: 702,
      protein: 14.3,
      carbs: 5.1,
      fat: 68.1,
      fiber: 6.2,
      portion: '4 noci, 30 g',
      source: 'CREA: Noci, secche',
    },
    spesa: {
      choose: [
        'Con il guscio intero: pesanti per la dimensione, senza fori.',
        'Sgusciate: gherigli chiari e interi, non scuri o arricciati.',
      ],
      check: [
        'Evita gherigli rancidi (odore di vernice): sono vecchi.',
        'Preferisci confezioni sigillate e con data lontana.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Crude, da sole' },
        { name: 'Tostate in padella senza grassi', time: '3-5 min' },
        { name: 'In salse (pesto di noci), torte e insalate' },
        { name: 'Nei formaggi e in crema (salsa di noci)' },
      ],
      dosePerPerson: '20-30 g (3-4 noci) per spuntino',
      waste: 'Circa 55-60% se hanno il guscio',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Con il guscio, in un luogo fresco e asciutto', lasts: '6-12 mesi' },
        { where: 'frigo', how: 'Sgusciate, in un barattolo chiuso', lasts: '3-4 mesi' },
        { where: 'freezer', how: 'Sgusciate, in sacchetto', lasts: '1 anno' },
      ],
      spoiled: 'Odore rancido o di vernice, sapore amaro, gherigli scuri o con muffa.',
    },
    idee: {
      pairsWith: ['gorgonzola', 'pere', 'mele', 'miele', 'cavoli', 'pasta', 'formaggi freschi'],
      dishes: ['Salsa di noci per la pasta', 'Insalata con pere e noci', 'Torta di noci', 'Pesto di noci'],
      substitutes: [
        { use: 'nocciole', ratio: '1 a 1' },
        { use: 'mandorle', ratio: '1 a 1' },
      ],
    },
  },
  {
    id: 'nocciole',
    name: 'Nocciole',
    emoji: '🌰',
    category: 'frutta',
    seasonalName: 'Nocciole',
    description:
      'Piccolo frutto da guscio con sapore dolce e tostato. Si usa tostata per aromatizzare dolci, creme e salse.',
    allergens: ['frutta-a-guscio'],
    priceBand: 2,
    nutrition: {
      kcal: 671,
      protein: 13.8,
      carbs: 6.1,
      fat: 64.1,
      fiber: 8.1,
      portion: 'una manciata, 30 g',
      source: 'CREA: Nocciole, secche',
    },
    spesa: {
      choose: ['Con guscio: pesanti e senza fori.', 'Sgusciate: scegli quelle intere e chiare.'],
      check: ['Evita nocciole rancide (odore di sapone o vernice).', 'Preferisci la data di scadenza lontana.'],
    },
    cucina: {
      methods: [
        { name: 'Tostate in forno, poi pelate strofinandole in un canovaccio', time: '10-12 min a 180 °C' },
        { name: 'Tritate o in farina per torte' },
        { name: 'In crema (frullate) o pasta di nocciole' },
        { name: 'Pralinate (caramello)', time: '10 min' },
      ],
      dosePerPerson: '20-30 g',
      waste: 'Circa 50-55% se hanno il guscio',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Con guscio, in luogo fresco e asciutto', lasts: '8-12 mesi' },
        { where: 'frigo', how: 'Sgusciate o tostate, in barattolo chiuso', lasts: '3-4 mesi' },
        { where: 'freezer', how: 'Sgusciate, in sacchetto', lasts: '1 anno' },
      ],
      spoiled: 'Odore rancido, sapore amaro o di vernice, muffa.',
    },
    idee: {
      pairsWith: ['cioccolato', 'cacao', 'pere', 'caffè', 'formaggi freschi'],
      dishes: ['Torta alle nocciole', 'Crema alle nocciole', 'Pesto di nocciole', 'Pralinato'],
      substitutes: [
        { use: 'mandorle', ratio: '1 a 1' },
        { use: 'noci', ratio: '1 a 1' },
      ],
    },
  },
  {
    id: 'cotogne',
    name: 'Cotogne',
    emoji: '🍐',
    category: 'frutta',
    seasonalName: 'Cotogne',
    description:
      'Frutto autunnale duro e astringente, quasi immangiabile crudo: cotto diventa profumato e rosato. Per cotognata, gelatine e mostarde.',
    priceBand: 2,
    nutrition: {
      kcal: 38,
      protein: 0.3,
      carbs: 8.6,
      fat: 0.1,
      fiber: 5,
      portion: '1 cotogna media, 200 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Gialle, profumate, sode e senza macchie.', 'La peluria sulla buccia è normale e si toglie.'],
      check: ['Evita frutti con macchie molli.', 'Quelle verdi non hanno ancora il profumo e sono molto dure.'],
    },
    cucina: {
      methods: [
        { name: 'Cotognata (cotte e passate con zucchero)', time: '1 h + 1 h di concentrazione' },
        { name: 'Gelatina o marmellata', time: '40-60 min' },
        { name: 'Al forno intere o a spicchi', time: '40-50 min a 180 °C' },
        { name: 'Stufata con la carne (maiale, selvaggina)', time: '30-40 min' },
      ],
      dosePerPerson: '1/2 cotogna (150-200 g)',
      rawToCooked: 'Per la cotognata servono 1 kg di frutta e circa 700-800 g di zucchero',
      waste: 'Circa 25% (torsolo, semi, buccia)',
    },
    conserva: {
      places: [
        { where: 'cantina', how: 'In un solo strato, lontane da altri frutti (profumano troppo)', lasts: '2-3 mesi' },
        { where: 'frigo', how: 'Nel cassetto della frutta', lasts: '1 mese' },
        { where: 'freezer', how: 'Cotte a pezzi o in purea', lasts: '8-10 mesi' },
      ],
      spoiled: 'Polpa che marcisce dal centro, macchie nere molli, muffa.',
    },
    idee: {
      pairsWith: ['formaggi stagionati', 'maiale', 'arrosti', 'cannella', 'limone', 'mele'],
      dishes: ['Cotognata', 'Gelatina di cotogne', 'Mostarda', 'Cotogne al forno'],
      substitutes: [{ use: 'mele renette con un po’ di limone', ratio: '1 a 1, cotte' }],
    },
  },
  {
    id: 'olive',
    name: 'Olive',
    emoji: '🫒',
    category: 'frutta',
    seasonalName: 'Olive',
    description:
      'Frutto dell’olivo: crudo è amarissimo e va deamarizzato. Si usano da tavola, per l’olio, o in cucina. L’Alto Garda trentino ha olive da olio.',
    varieties: [
      { name: 'Casaliva', use: 'olive trentine da olio, intense e fruttate (Garda Trentino DOP)' },
      { name: 'Taggiasca (ligure)', use: 'piccola e dolce: da tavola, patè, pasta' },
      { name: 'Verdi grandi (es. Bella di Cerignola)', use: 'da tavola e aperitivo' },
      { name: 'Nere (es. Leccino, Gaeta)', use: 'cucina, pizza, sughi' },
    ],
    priceBand: 2,
    nutrition: { kcal: 145, protein: 1, carbs: 4, fat: 14, fiber: 3.3, portion: '10 olive, 40 g', source: 'CREA' },
    spesa: {
      choose: [
        'Sode, lucide, sott’olio o in salamoia con liquido limpido.',
        'Preferisci vasetti con ingredienti: olive, acqua, sale (e magari aceto).',
      ],
      check: ['Liquido torbido o schiumoso = non sicuro.', 'Il coperchio non deve essere gonfio.'],
    },
    cucina: {
      methods: [
        { name: 'Da tavola, come stuzzichino' },
        { name: 'Snocciolate nei sughi e nei secondi', time: 'ultimi 5 min di cottura' },
        { name: 'Patè (frullate con olio e capperi)' },
        { name: 'Nel pane e nella pizza' },
      ],
      dosePerPerson: '30-50 g (circa 8-10 olive)',
      waste: 'Circa 15-20% (nocciolo)',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Vasetto chiuso, in luogo fresco e buio',
          lasts: 'fino alla data in etichetta (spesso 1-2 anni)',
        },
        { where: 'frigo', how: 'Dopo l’apertura, coperte dal liquido, in barattolo chiuso', lasts: '2-3 settimane' },
      ],
      spoiled: 'Muffa, odore nauseante o di putrido, sapore acido, liquido torbido: butta tutto.',
    },
    idee: {
      pairsWith: ['pomodoro', 'capperi', 'acciughe', 'arancia', 'finocchio', 'agnello', 'pane'],
      dishes: ['Tapenade', 'Pasta alla puttanesca', 'Focaccia con olive', 'Olive all’ascolana'],
      substitutes: [{ use: 'capperi dissalati per il sapore salato', ratio: '1 cucchiaio ogni 8-10 olive' }],
    },
  },
  {
    id: 'melagrane',
    name: 'Melagrane',
    emoji: '🍎',
    category: 'frutta',
    seasonalName: 'Melagrane',
    description:
      'Frutto autunnale pieno di chicchi succosi, dolci e acidi. Si usa il succo, i chicchi come decorazione o in insalata.',
    priceBand: 3,
    nutrition: {
      kcal: 68,
      protein: 0.5,
      carbs: 15.9,
      fat: 0.2,
      fiber: 2.2,
      portion: 'mezza melagrana, 100 g di chicchi',
      source: 'CREA: Melagrane, fresche',
    },
    spesa: {
      choose: [
        'Pesante per la dimensione, buccia sottile, tesa e lucida.',
        'Colore uniforme, rosso scuro per le varietà rosse.',
      ],
      check: ['Niente crepe profonde o macchie molli.', 'Leggere e che suonano vuote = secche.'],
    },
    cucina: {
      methods: [
        { name: 'Sgranata: taglia a metà e batti con un cucchiaio sopra una ciotola' },
        { name: 'Succo spremuto o frullato' },
        { name: 'Come decorazione su insalate e dolci' },
        { name: 'Sciroppo (granatina) o riduzione', time: '15-20 min' },
      ],
      dosePerPerson: '1/2 melagrana (circa 100 g di chicchi)',
      waste: 'Circa 50-55% (buccia e membrane)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intera, nel cassetto', lasts: '3-4 settimane' },
        { where: 'fuori', how: 'In luogo fresco e asciutto', lasts: '1-2 settimane' },
        { where: 'freezer', how: 'Chicchi su un vassoio e poi in sacchetto', lasts: '10-12 mesi' },
      ],
      spoiled: 'Buccia molle e secca insieme, chicchi bruni o fermentati, muffa, odore acido.',
    },
    idee: {
      pairsWith: ['spinaci', 'arance', 'yogurt', 'feta', 'noci', 'finocchi', 'riso'],
      dishes: ['Insalata con melagrana', 'Risotto alla melagrana', 'Succo', 'Yogurt con chicchi'],
    },
  },
  {
    id: 'kiwi',
    name: 'Kiwi',
    emoji: '🥝',
    category: 'frutta',
    seasonalName: 'Kiwi',
    description:
      'Polpa verde acidula e ricca di vitamina C, con piccoli semi neri commestibili. Un frutto che si conserva a lungo.',
    varieties: [
      { name: 'Hayward (verde)', use: 'classico, acidulo: crudo, frullati, torte' },
      { name: 'Kiwi giallo (Gold / Zespri Sungold)', use: 'più dolce e meno acido: crudo' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 48,
      protein: 1.2,
      carbs: 9,
      fat: 0.6,
      fiber: 2.2,
      portion: '2 kiwi, 150 g',
      source: 'CREA: Kiwi, freschi',
    },
    spesa: {
      choose: ['Sodi con leggera pelosità; cedono appena se maturi.', 'Meglio un po’ duri e maturarli a casa.'],
      check: [
        'Niente macchie molli o buccia raggrinzita.',
        'Se è molto duro, tienilo a temperatura ambiente qualche giorno.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Crudo, a metà col cucchiaino' },
        { name: 'Frullato o centrifugato' },
        { name: 'In macedonia e dolci' },
        {
          name: 'Come tenerizzante: l’enzima ammorbidisce la carne ma impedisce a latticini e gelatine di rapprendersi',
        },
      ],
      dosePerPerson: '2 kiwi (150-200 g)',
      waste: 'Circa 15-20% (buccia)',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'Duri, a temperatura ambiente per qualche giorno (con una mela maturano più in fretta)',
          lasts: '3-5 giorni',
        },
        { where: 'frigo', how: 'Maturi, nel cassetto', lasts: '1-2 settimane (duri: fino a 1-2 mesi)' },
        { where: 'freezer', how: 'A fette, per frullati', lasts: '6-8 mesi' },
      ],
      spoiled: 'Buccia molle con macchie umide, polpa acquosa e fermentata, odore alcolico.',
    },
    idee: {
      pairsWith: ['yogurt', 'fragole', 'banana', 'menta', 'limone'],
      dishes: ['Macedonia', 'Smoothie', 'Pavlova con kiwi', 'Kiwi e yogurt'],
    },
  },
  {
    id: 'mandarini',
    name: 'Mandarini',
    emoji: '🍊',
    category: 'frutta',
    seasonalName: 'Mandarini',
    description:
      'Piccoli agrumi dolci e facili da sbucciare, di fine autunno e inverno. Cugini dei clementini e dei mandaranci.',
    varieties: [
      { name: 'Mandarino tardivo di Ciaculli', use: 'dolce e profumato: da mangiare crudo' },
      { name: 'Clementine', use: 'senza semi, facili da sbucciare: merende' },
      { name: 'Mandaranci (satsuma / tangerini)', use: 'dolci e succosi: crudi, spremute' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 42,
      protein: 0.8,
      carbs: 8.8,
      fat: 0.2,
      fiber: 2.3,
      portion: '2 mandarini, 150 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Pesanti per la dimensione, buccia lucida.', 'Foglie attaccate = fresche.'],
      check: ['Niente zone molli o muffa bianco-verde.', 'Evita quelli leggeri e rugosi: sono secchi dentro.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi, a spicchi' },
        { name: 'Succo' },
        { name: 'Buccia candita o in infusione (se non trattata)', time: '30 min' },
        { name: 'In macedonia e dolci' },
      ],
      dosePerPerson: '2-3 mandarini (200-300 g)',
      waste: 'Circa 20-25% (buccia)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'In un luogo fresco, in una ciotola aperta', lasts: '5-7 giorni' },
        { where: 'frigo', how: 'Nel cassetto della frutta', lasts: '2-3 settimane' },
      ],
      spoiled: 'Macchie molli, muffa bianca o verde-azzurra, buccia secca e dura, odore di fermentato.',
    },
    idee: {
      pairsWith: ['cioccolato', 'finocchi', 'cannella', 'spezie', 'yogurt', 'anatra'],
      dishes: ['Macedonia invernale', 'Torta di mandarini', 'Insalata di finocchi e agrumi', 'Marmellata'],
      substitutes: [{ use: 'arance per succhi e dolci', ratio: '1 a 1' }],
    },
  },
  {
    id: 'arance',
    name: 'Arance',
    emoji: '🍊',
    category: 'frutta',
    seasonalName: 'Arance',
    description: 'Succose e ricche di vitamina C, con tante varietà tra inverno e primavera. Da spremuta o da tavola.',
    varieties: [
      { name: 'Tarocco', use: 'dolce con poche semi e polpa rosata: da tavola, spremuta' },
      { name: 'Moro / Sanguinello', use: 'polpa rosso scuro, più acidula: spremuta, insalate' },
      { name: 'Navel', use: 'grande, senza semi, dolce: da tavola' },
      { name: 'Valencia / Ovale', use: 'molto succosa: spremute' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 37,
      protein: 0.7,
      carbs: 7.8,
      fat: 0.2,
      fiber: 1.6,
      portion: '1 arancia media, 200 g',
      source: 'CREA: Arance, fresche',
    },
    spesa: {
      choose: [
        'Pesanti per la dimensione, buccia sottile e liscia (più succo).',
        'Quelle rosse hanno colore più chiaro all’esterno: è normale.',
      ],
      check: ['Evita arance leggere, molli o con zone secche.', 'Per le scorze, scegli “non trattate”.'],
    },
    cucina: {
      methods: [
        { name: 'A spicchi o “a vivo”' },
        { name: 'Spremuta (si ossida in fretta)' },
        { name: 'Scorza grattugiata nei dolci (non trattate)' },
        { name: 'In insalata con finocchi, olive e cipolla' },
      ],
      dosePerPerson: '1-2 arance (200-300 g)',
      rawToCooked: '1 kg di arance dà circa 300-400 ml di spremuta',
      waste: 'Circa 25-30% (buccia)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'In una ciotola aperta, in luogo fresco', lasts: '5-7 giorni' },
        { where: 'frigo', how: 'Nel cassetto della frutta', lasts: '2-4 settimane' },
        { where: 'freezer', how: 'Succo in vaschette, scorza in sacchetto', lasts: '6-8 mesi' },
      ],
      spoiled: 'Buccia molle con macchie bianco-verdi, muffa, odore di fermentato, polpa secca.',
    },
    idee: {
      pairsWith: ['finocchi', 'olive', 'cioccolato', 'cannella', 'carni bianche', 'carote'],
      dishes: ['Insalata di arance e finocchi', 'Torta all’arancia', 'Spremuta', 'Anatra all’arancia'],
      substitutes: [{ use: 'mandarini', ratio: '2 mandarini per 1 arancia' }],
    },
  },
  {
    id: 'pompelmi',
    name: 'Pompelmi',
    emoji: '🍊',
    category: 'frutta',
    seasonalName: 'Pompelmi',
    description:
      'Grandi agrumi dal gusto amarognolo e dolce-acido. Interagiscono con alcuni farmaci: chiedi al medico se ne prendi.',
    varieties: [
      { name: 'Pompelmo rosa / rosso', use: 'più dolce e meno amaro: da tavola, spremuta' },
      { name: 'Pompelmo giallo', use: 'più acido: spremuta, insalate' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 26,
      protein: 0.6,
      carbs: 5.3,
      fat: 0.1,
      fiber: 1.6,
      portion: 'mezzo pompelmo, 150 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Pesanti per la dimensione, buccia sottile e liscia.'],
      check: ['Niente zone molli.', 'Se è leggero, è asciutto dentro.'],
    },
    cucina: {
      methods: [
        { name: 'A metà con il cucchiaino, o “a vivo”' },
        { name: 'Spremuta' },
        { name: 'Gratinato con zucchero di canna', time: '5 min sotto il grill' },
        { name: 'In insalata (con avocado, gamberi)' },
      ],
      dosePerPerson: '1/2 pompelmo (150-200 g)',
      waste: 'Circa 40-45% (buccia e membrane)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'In luogo fresco', lasts: '5-7 giorni' },
        { where: 'frigo', how: 'Nel cassetto della frutta', lasts: '2-3 settimane' },
      ],
      spoiled: 'Zone molli, muffa, buccia che marcisce, odore di fermentato.',
    },
    idee: {
      pairsWith: ['avocado', 'gamberi', 'finocchi', 'menta', 'zenzero', 'miele'],
      dishes: ['Insalata con pompelmo e gamberi', 'Pompelmo gratinato', 'Spremuta', 'Marmellata'],
      substitutes: [{ use: 'arance con qualche goccia di limone', ratio: '1 a 1' }],
    },
  },
  {
    id: 'limoni',
    name: 'Limoni',
    emoji: '🍋',
    category: 'frutta',
    description: 'Agrumi acidi e profumati: si usano succo e scorza. In Italia ci sono tutto l’anno.',
    varieties: [
      { name: 'Femminello', use: 'il più comune, succoso' },
      { name: 'Sfusato di Amalfi', use: 'scorza spessa e profumata: dolci, limoncello' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 16,
      protein: 0.6,
      carbs: 2.5,
      fat: 0,
      fiber: 1.9,
      portion: '1 cucchiaio di succo, 15 g',
      source: 'CREA: Limoni, freschi',
    },
    spesa: {
      choose: ['Pesanti e sodi, buccia lucida.', 'Non trattati se usi la scorza.'],
      check: ['Niente zone molli o muffa vicino al picciolo.'],
    },
    cucina: {
      methods: [
        { name: 'Succo a crudo: insalate, pesce, legumi', time: 'all’ultimo' },
        { name: 'Scorza grattugiata, solo la parte gialla' },
      ],
      dosePerPerson: '1 cucchiaio di succo',
      waste: 'Circa 35% (buccia e semi)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'In luogo fresco', lasts: '1 settimana' },
        { where: 'frigo', how: 'Nel cassetto della verdura', lasts: '3-4 settimane' },
      ],
      spoiled: 'Molli, con muffa verde o bianca, odore di fermentato.',
    },
    idee: {
      pairsWith: ['pesce', 'insalata', 'miso', 'ceci', 'pollo', 'zucchine'],
      dishes: ['Condimento per insalata', 'Pollo al limone', 'Crema al limone'],
      substitutes: [{ use: 'aceto di mele o di vino bianco', ratio: 'metà dose' }],
    },
  },
  {
    id: 'banane',
    name: 'Banane',
    emoji: '🍌',
    category: 'frutta',
    description:
      'Frutto tropicale dolce e saziante, in vendita tutto l’anno. Matura anche dopo la raccolta: più la buccia si macchia, più è dolce.',
    priceBand: 1,
    nutrition: {
      kcal: 76,
      protein: 1.2,
      carbs: 17.4,
      fat: 0.3,
      fiber: 1.8,
      portion: '1 banana media, 120 g',
      source: 'CREA: Banane, fresche',
    },
    spesa: {
      choose: ['Gialle con le punte ancora verdi, se devono durare; gialle e macchiate per i dolci.'],
      check: ['Evita quelle spaccate, molli o con la buccia grigiastra (hanno preso freddo).'],
    },
    cucina: {
      methods: [
        { name: 'A crudo, a rondelle nello yogurt o nel porridge' },
        { name: 'Schiacciata negli impasti di torte e pancake' },
        { name: 'Congelata a pezzi e frullata: un gelato' },
      ],
      dosePerPerson: '1 banana (120 g)',
      waste: 'Circa 35% (buccia)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Lontano dall’altra frutta, che fanno maturare in fretta', lasts: '3-6 giorni' },
        { where: 'frigo', how: 'Solo se già mature: la buccia annerisce, la polpa resta buona', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Sbucciate e a pezzi, in un sacchetto', lasts: '2-3 mesi' },
      ],
      spoiled: 'Polpa marrone e liquida, muffa sul picciolo, odore di alcol. La buccia nera da sola non basta.',
    },
    idee: {
      pairsWith: ['yogurt', 'avena', 'cioccolato', 'crema di nocciole', 'cannella', 'noci'],
      dishes: ['Banana bread', 'Pancake alla banana', 'Porridge con banana', 'Frullato di banana'],
      substitutes: [{ use: 'mele grattugiate o in purea, negli impasti', ratio: '1 a 1 in peso' }],
    },
  },
  {
    id: 'pomelo',
    name: 'Pomelo',
    emoji: '🍈',
    category: 'frutta',
    description:
      'Il più grande degli agrumi, con la buccia molto spessa. La polpa è soda, più dolce e meno amara di quella del pompelmo.',
    priceBand: 2,
    nutrition: {
      kcal: 38,
      protein: 0.8,
      carbs: 9.6,
      fat: 0,
      fiber: 1,
      portion: '3-4 spicchi, 150 g',
      source: 'Valori medi (stima, da memoria)',
    },
    spesa: {
      choose: ['Pesante per la dimensione, buccia soda e profumata.'],
      check: ['Evita quelli leggeri o con zone molli: dentro sono secchi.'],
    },
    cucina: {
      methods: [
        { name: 'A spicchi, tolta la pellicina che è amara' },
        { name: 'A pezzi in insalata, con gamberi o pollo' },
      ],
      dosePerPerson: '150-200 g di polpa',
      waste: 'Circa 45% (buccia e pellicine)',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'Intero, in luogo fresco', lasts: '1-2 settimane' },
        { where: 'frigo', how: 'Gli spicchi puliti, in un contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Zone molli o muffa sulla buccia, odore di fermentato.',
    },
    idee: {
      pairsWith: ['gamberi', 'pollo', 'menta', 'coriandolo', 'peperoncino', 'yogurt'],
      dishes: ['Insalata thai di pomelo', 'Insalata di pomelo e gamberi', 'Macedonia di agrumi'],
      substitutes: [{ use: 'pompelmi, più amari e succosi', ratio: '1 a 1 in polpa' }],
    },
  },
]
