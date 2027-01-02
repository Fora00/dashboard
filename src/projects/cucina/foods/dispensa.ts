// Glossario: dispensa (CU4, part B). Olives, noci, nocciole and castagne are already in frutta.ts.
//
// Sources: no web lookup was done for this file. Written from memory of:
// - CREA (ex INRAN), Tabelle di composizione degli alimenti (alimentinutrizione.it): per 100 g of
//   edible part, rounded. Where CREA is not precise or the product varies a lot by brand (lievito
//   chimico, cacao, dado, concentrato di pomodoro, salsa di soia) the values are typical label
//   averages and the source says so;
// - vinegars (aceto, aceto balsamico) and wines have energy from acetic acid or alcohol (7 kcal/g),
//   which the 4/4/9 formula does not count: their kcal are CREA and are not checked against it;
// - Ministero della Salute, "Conservazione degli alimenti in casa" for opened and closed storage
//   (cans: once opened, never in the can, move to glass in the fridge);
// - Il Cucchiaio d'Argento and Giallozafferano pages for use.
// Allergens: only the EU 14. Fresh, dried and tinned fish: pesce; wines and some dried fruit and
// vinegars: solfiti; pangrattato and some dadi: glutine; dado and mustard: sedano / senape.
import type { Food } from '../foods'

export const DISPENSA: readonly Food[] = [
  {
    id: 'olio-extravergine',
    name: 'Olio extravergine d’oliva',
    emoji: '🫒',
    category: 'dispensa',
    description:
      'Succo di olive spremute a freddo, senza raffinazione: il grasso di base della cucina italiana. Si usa a crudo per il sapore e per cuocere a fuoco medio.',
    varieties: [
      { name: 'Extravergine (EVO)', use: 'a crudo, nei soffritti, negli arrosti e nelle fritture leggere' },
      { name: 'Olio di oliva (raffinato + vergine)', use: 'più neutro e meno costoso: fritture, dolci' },
      { name: 'Olio di sansa', use: 'estratto dalle vinacce: solo per fritture, sapore neutro' },
      {
        name: 'Trentino (Garda Trentino DOP)',
        use: 'delicato e dolce, dalle olive del lago di Garda: pesce e verdure',
      },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Bottiglia scura o latta, con data di raccolta e di scadenza.',
        'Prezzo non troppo basso: sotto i 7-8 € al litro è improbabile che sia davvero EVO.',
        'Provenienza chiara (olive raccolte in Italia, DOP o IGP se vuoi garanzia).',
      ],
      check: [
        'Evita le bottiglie chiare o esposte al sole sugli scaffali.',
        'Il colore verde o giallo non dice nulla sulla qualità.',
      ],
    },
    cucina: {
      methods: [
        { name: 'A crudo su insalate, zuppe, pesce e carne' },
        { name: 'Nei soffritti e nelle cotture a 150-180 °C', time: '1-2 min' },
        { name: 'Frittura (regge fino a circa 190 °C)', time: 'a olio abbondante' },
      ],
      dosePerPerson: '10 g a persona (1 cucchiaio) a pasto',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Chiuso bene, in bottiglia scura, lontano da luce, calore e fornelli',
          lasts: '18 mesi dalla raccolta, 2-3 mesi dopo l’apertura per il gusto migliore',
        },
      ],
      spoiled:
        'Odore di rancido (colla, noci vecchie, vernice), sapore amaro e sgradevole. Non nuoce, ma va usato in fretta.',
    },
    idee: {
      pairsWith: ['pane', 'pomodori', 'aglio', 'limone', 'legumi', 'pesce', 'erbe aromatiche'],
      dishes: ['Bruschetta', 'Aglio, olio e peperoncino', 'Pinzimonio', 'Olio al rosmarino', 'Maionese fatta in casa'],
      substitutes: [
        { use: 'Olio di semi di girasole (per friggere)', ratio: '1 a 1' },
        { use: 'Burro (in dolci e soffritti)', ratio: '100 g di burro = 80 g di olio' },
      ],
    },
    nutrition: {
      kcal: 900,
      protein: 0,
      carbs: 0,
      fat: 100,
      fiber: 0,
      portion: '1 cucchiaio, 10 g',
      source: 'CREA (olio extravergine d’oliva)',
    },
    lessons: ['punto-di-fumo', 'frittura', 'soffritto', 'acidi-ed-emulsioni', 'maionese-e-vinaigrette'],
  },
  {
    id: 'olio-di-semi',
    name: 'Olio di semi',
    emoji: '🌻',
    category: 'dispensa',
    description:
      'Olio ricavato da semi (girasole, arachide, mais, soia): neutro di sapore e con punto di fumo alto. È l’olio da frittura per eccellenza.',
    varieties: [
      { name: 'Girasole alto oleico', use: 'frittura: regge bene le alte temperature' },
      { name: 'Arachide', use: 'frittura e cucina asiatica: punto di fumo molto alto; allergene arachidi' },
      { name: 'Mais, soia, vinacciolo', use: 'uso generico, maionese' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Olio di girasole “alto oleico” per friggere.',
        'Se sei allergico: controlla che non sia di arachide o soia.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Frittura a 170-180 °C', time: 'secondo l’alimento' },
        { name: 'Maionese, dolci e impasti dove non serve il sapore' },
      ],
      dosePerPerson: '10 g a crudo; per friggere almeno 1 litro per una padella media',
      waste:
        'Quello di frittura si filtra e si riusa una o due volte, poi si butta nel contenitore dell’olio esausto, mai nello scarico',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In bottiglia ben chiusa, lontano da luce e calore',
          lasts: '12 mesi chiuso, 3-4 mesi aperto',
        },
      ],
      spoiled: 'Odore di rancido o di vernice, sapore amaro.',
    },
    idee: {
      pairsWith: ['patate', 'pesce', 'verdure in pastella', 'uova', 'senape'],
      dishes: ['Patatine fritte', 'Frittura di pesce', 'Tempura', 'Maionese', 'Cotolette'],
      substitutes: [
        { use: 'Olio di oliva (per friggere)', ratio: '1 a 1' },
        { use: 'Strutto o burro chiarificato', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 900,
      protein: 0,
      carbs: 0,
      fat: 100,
      fiber: 0,
      portion: '1 cucchiaio, 10 g',
      source: 'CREA (olio di semi di girasole)',
    },
    lessons: ['frittura', 'punto-di-fumo'],
  },
  {
    id: 'aceto',
    name: 'Aceto',
    emoji: '🍷',
    category: 'dispensa',
    description:
      'Vino o altre bevande fermentate e acidificate. L’acidità (circa 6%) dà freschezza, sbianca, scioglie i sapori e conserva.',
    varieties: [
      { name: 'Di vino bianco', use: 'il più delicato: insalate, salse, conserve' },
      { name: 'Di vino rosso', use: 'più deciso: marinate, brasati' },
      { name: 'Di mele', use: 'fruttato: insalate, dolci, bevande' },
      { name: 'Di riso', use: 'dolce e leggero: sushi, cucina asiatica' },
      { name: 'Alcolico (distillato)', use: 'solo per pulire e per sottaceti decisi' },
    ],
    allergens: ['solfiti'],
    priceBand: 1,
    spesa: {
      choose: ['Aceto di vino con almeno 6% di acidità.', 'Per le insalate: di vino o di mele, non quello alcolico.'],
    },
    cucina: {
      methods: [
        { name: 'In vinaigrette (1 parte aceto, 3 di olio)' },
        { name: 'Sfumare e deglassare la padella', time: '1 min' },
        { name: 'Nelle marinate e nei sottaceti' },
      ],
      dosePerPerson: '1 cucchiaio (15 ml) per insalata',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In bottiglia chiusa, al buio',
          lasts: '2 anni o più; con la “madre” (velo gelatinoso) è innocua',
        },
      ],
      spoiled: 'Si conserva quasi indefinitamente: perde solo aroma e acidità.',
    },
    idee: {
      pairsWith: ['olio', 'cipolle', 'zucchero', 'senape', 'legumi', 'carne'],
      dishes: ['Vinaigrette', 'Sottaceti', 'Cipolle in agrodolce', 'Salsa verde', 'Pesce marinato'],
      substitutes: [
        { use: 'Succo di limone', ratio: '1 a 1' },
        { use: 'Vino bianco secco + una punta di zucchero', ratio: '2 a 1' },
      ],
    },
    nutrition: {
      kcal: 20,
      protein: 0.1,
      carbs: 0.6,
      fat: 0,
      fiber: 0,
      portion: '1 cucchiaio, 15 g',
      source: 'CREA (aceto di vino); l’energia viene dall’acido acetico',
    },
    lessons: ['acidi-ed-emulsioni', 'maionese-e-vinaigrette', 'deglassare-e-sfumare'],
  },
  {
    id: 'aceto-balsamico',
    name: 'Aceto balsamico',
    emoji: '🍇',
    category: 'dispensa',
    description:
      'Aceto scuro, denso e dolce, da mosto d’uva cotto. Quello di Modena IGP è il comune; quello tradizionale DOP, invecchiato 12-25 anni, è un condimento prezioso.',
    varieties: [
      { name: 'Balsamico di Modena IGP', use: 'condimento quotidiano: insalate, riduzioni, verdure' },
      { name: 'Tradizionale di Modena DOP', use: 'a gocce su formaggi, fragole, carne: non si cuoce' },
      { name: 'Crema di balsamico', use: 'decorazione e glassa: è più dolce e denso' },
    ],
    allergens: ['solfiti'],
    priceBand: 2,
    spesa: {
      choose: ['Con la dicitura IGP “Aceto Balsamico di Modena”.', 'Per l’uso a gocce: DOP con bottiglia sigillata.'],
      check: ['Evita il “condimento” poco costoso con caramello e addensanti.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo su formaggi, fragole e insalate' },
        { name: 'Ridotto in padella a sciroppo', time: '5-10 min a fuoco dolce' },
        { name: 'In marinate e in salse agrodolci' },
      ],
      dosePerPerson: '1 cucchiaino (5 ml)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In bottiglia chiusa, al buio', lasts: '5 anni o più' }],
      spoiled: 'Quasi non si guasta; perde aroma e può formare cristalli (innocui).',
    },
    idee: {
      pairsWith: ['parmigiano', 'fragole', 'rucola', 'fichi', 'carne alla griglia', 'melone'],
      dishes: [
        'Fragole e balsamico',
        'Insalata con scaglie di parmigiano',
        'Riduzione di balsamico',
        'Cipolle caramellate',
        'Tagliata',
      ],
      substitutes: [{ use: 'Aceto di vino + una punta di miele', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 88,
      protein: 0.5,
      carbs: 17,
      fat: 0,
      fiber: 0,
      portion: '1 cucchiaino, 5 g',
      source: 'CREA (aceto balsamico)',
    },
    lessons: ['acidi-ed-emulsioni'],
  },
  {
    id: 'sale',
    name: 'Sale',
    emoji: '🧂',
    category: 'dispensa',
    description:
      'Cloruro di sodio: il condimento più antico. Esalta i sapori, fa perdere acqua agli alimenti e li conserva. Il tipo conta per il momento in cui lo si usa.',
    varieties: [
      { name: 'Grosso marino', use: 'nell’acqua della pasta e dei lessi' },
      { name: 'Fino', use: 'in cucina e negli impasti, per dosare con precisione' },
      { name: 'Iodato', use: 'sale fino o grosso con iodio: per la salute della tiroide, da preferire' },
      { name: 'In fiocchi (Maldon)', use: 'a crudo sul piatto finito: croccante, non si scioglie subito' },
      { name: 'Rosa dell’Himalaya e altri', use: 'a crudo, per colore e gusto; non sono molto diversi' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Sale marino iodato, fino e grosso.', 'Per i fiocchi e i sali speciali: solo se li userai a crudo.'],
    },
    cucina: {
      methods: [
        { name: 'Nell’acqua di cottura (10 g per litro)', time: 'quando bolle' },
        { name: 'Nei soffritti e negli impasti (circa 2% sul peso della farina)' },
        { name: 'A crudo sul piatto finito' },
      ],
      dosePerPerson: 'circa 1 g (un pizzico) per porzione; il limite è 5 g al giorno in totale',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In un barattolo chiuso, al riparo dall’umidità',
          lasts: 'illimitata (il sale iodato perde iodio dopo 2 anni)',
        },
      ],
      spoiled: 'Non scade mai. Se fa grumi è solo umidità: si rimette al sole o si usa con qualche chicco di riso.',
    },
    idee: {
      pairsWith: ['pasta', 'pane', 'verdure', 'carne', 'uova', 'pesce'],
      dishes: ['Pasta in acqua salata', 'Pesce al sale', 'Cetrioli sotto sale', 'Sale aromatico alle erbe', 'Pane'],
      substitutes: [
        { use: 'Salsa di soia (poco)', ratio: '1 cucchiaino per 1/2 di sale' },
        { use: 'Sale meno sodico o erbe aromatiche', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      portion: '1 pizzico, 1 g (circa 400 mg di sodio)',
      source: 'CREA (sale da cucina)',
    },
    lessons: ['il-sale', 'lessare-e-bollire'],
  },
  {
    id: 'zucchero',
    name: 'Zucchero',
    emoji: '🍬',
    category: 'dispensa',
    description:
      'Saccarosio da barbabietola o canna. Dolcifica, ma serve anche a caramellare, conservare e fermentare gli impasti.',
    varieties: [
      { name: 'Semolato', use: 'quello comune per tutto' },
      { name: 'A velo', use: 'glasse e decorazioni, con amido aggiunto' },
      { name: 'Di canna grezzo', use: 'sapore di melassa: dolci rustici e caffè' },
      { name: 'Di canna muscovado', use: 'molto umido e scuro: dolci speziati, pan di zenzero' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Semolato: sacchi da 1 kg.', 'Di canna: solo se vuoi il sapore, non la salute: ha le stesse calorie.'],
    },
    cucina: {
      methods: [
        { name: 'Nei dolci, sciolto o montato con le uova' },
        { name: 'Caramellato (160-180 °C), senza mescolare', time: '5-8 min' },
        { name: 'Nelle marinate e nelle salse agrodolci' },
      ],
      dosePerPerson: '10-15 g a porzione di dolce; massimo 25 g al giorno di zuccheri aggiunti',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In barattolo chiuso, al riparo dall’umidità', lasts: 'illimitata' }],
      spoiled: 'Non scade; se fa grumi si setaccia. Muffe solo nel caso di zucchero a velo umido.',
    },
    idee: {
      pairsWith: ['uova', 'burro', 'farina', 'limone', 'cacao', 'frutta'],
      dishes: ['Crema pasticciera', 'Caramello', 'Frolla', 'Confettura', 'Zabaione'],
      substitutes: [
        { use: 'Miele', ratio: '3/4 della quantità, meno liquido' },
        { use: 'Zucchero di canna', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 392,
      protein: 0,
      carbs: 99.8,
      fat: 0,
      fiber: 0,
      portion: '1 cucchiaino, 5 g',
      source: 'CREA (zucchero)',
    },
    lessons: ['pasta-frolla'],
  },
  {
    id: 'miele',
    name: 'Miele',
    emoji: '🍯',
    category: 'dispensa',
    description:
      'Nettare lavorato dalle api: dolcifica più dello zucchero, ha aroma e si usa a crudo o nei dolci. Il Trentino ha ottimi mieli di montagna (rododendro, tarassaco, abete).',
    varieties: [
      { name: 'Millefiori', use: 'tutto: tè, yogurt, dolci' },
      { name: 'Acacia', use: 'liquido e delicato: tè, yogurt, dolci' },
      { name: 'Castagno', use: 'scuro e amarognolo: formaggi stagionati' },
      { name: 'Di montagna (rododendro, abete)', use: 'tipici trentini: da tavola e formaggi' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Con l’origine in etichetta: “Italia”, “UE” o “non UE”.',
        'Da un apicoltore se puoi: costa di più ma è vero.',
      ],
      check: ['La cristallizzazione non è un difetto, anzi: è un segno di miele non scaldato.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo su yogurt, pane, formaggi' },
        { name: 'Nei dolci e nelle marinate (carni glassate)', time: 'ultimi minuti' },
        { name: 'Scaldato dolcemente a bagnomaria per renderlo liquido' },
      ],
      dosePerPerson: '1 cucchiaino (7 g); non dare ai bambini sotto 1 anno',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In vaso di vetro chiuso, al riparo da luce e caldo',
          lasts: '2 anni e oltre (indefinita)',
        },
      ],
      spoiled: 'Non si guasta. Se fermenta (schiuma, odore di alcol) ha troppa umidità: buttalo.',
    },
    idee: {
      pairsWith: ['formaggi', 'yogurt', 'noci', 'limone', 'senape', 'carni'],
      dishes: [
        'Formaggio e miele',
        'Pollo glassato al miele',
        'Vinaigrette al miele',
        'Tisana con miele',
        'Torte e biscotti',
      ],
      substitutes: [
        { use: 'Sciroppo d’acero', ratio: '1 a 1' },
        { use: 'Zucchero', ratio: '3/4 della quantità' },
      ],
    },
    nutrition: {
      kcal: 304,
      protein: 0.6,
      carbs: 80.3,
      fat: 0,
      fiber: 0,
      portion: '1 cucchiaino, 7 g',
      source: 'CREA: Miele',
    },
  },
  {
    id: 'lievito-chimico',
    name: 'Lievito chimico',
    emoji: '🥄',
    category: 'dispensa',
    description:
      'Polvere lievitante (bicarbonato e un acido) per torte, biscotti e pancake: fa gonfiare l’impasto con l’umidità e il calore, in pochi minuti.',
    varieties: [
      { name: 'Vanigliato per dolci', use: 'torte e biscotti: con un po’ di vaniglia' },
      { name: 'Per torte salate', use: 'senza vaniglia, per impasti salati' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Bustine sigillate con data di scadenza lontana.'],
      check: ['Se è umido o grumoso, non va: ha già reagito.'],
    },
    cucina: {
      methods: [{ name: 'Setacciato con la farina e mescolato all’impasto', time: 'subito prima di infornare' }],
      dosePerPerson: '1 bustina (16 g) ogni 500 g di farina',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Nelle bustine o in barattolo ben chiuso, lontano dall’umidità',
          lasts: 'fino alla scadenza (1 anno); aperto 6 mesi',
        },
      ],
      spoiled: 'Ha perso forza: prova 1 cucchiaino in acqua calda, deve frizzare.',
    },
    idee: {
      pairsWith: ['farina', 'latte', 'uova', 'zucchero', 'limone'],
      dishes: ['Ciambellone', 'Muffin', 'Pancake', 'Torta margherita', 'Biscotti'],
      substitutes: [
        {
          use: 'Bicarbonato + succo di limone o yogurt',
          ratio: '1/4 di cucchiaino di bicarbonato ogni 100 g di farina',
        },
        { use: 'Lievito di birra (cambia consistenza)', ratio: 'per i pani, non per le torte' },
      ],
    },
    nutrition: {
      kcal: 105,
      protein: 0.1,
      carbs: 26,
      fat: 0,
      fiber: 0,
      portion: '1 bustina, 16 g',
      source: 'Valori medi di etichetta (non nella tabella CREA, varia per marca)',
    },
  },
  {
    id: 'amido-di-mais',
    name: 'Amido di mais',
    emoji: '🌽',
    category: 'dispensa',
    description:
      'Fecola ricavata dal mais (maizena): una polvere bianca che addensa a caldo. Senza glutine, rende le creme lucide e le frolle friabili.',
    priceBand: 1,
    spesa: {
      choose: ['Per celiaci: controlla la dicitura “senza glutine” in etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto in liquido freddo e poi scaldato per addensare', time: 'bolle 1 min' },
        { name: 'Nelle frolle e nei biscotti' },
        { name: 'Per la panatura croccante (pollo fritto)' },
      ],
      dosePerPerson: '1 cucchiaio ogni 250 ml di liquido per una crema media',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo chiuso, lontano dall’umidità', lasts: '2 anni' }],
      spoiled: 'Muffe o odore di chiuso se umido.',
    },
    idee: {
      pairsWith: ['latte', 'uova', 'zucchero', 'cacao', 'brodo', 'soia'],
      dishes: [
        'Budino',
        'Crema pasticciera',
        'Salse cinesi addensate',
        'Frolla senza glutine',
        'Pollo fritto croccante',
      ],
      substitutes: [
        { use: 'Fecola di patate', ratio: '1 a 1' },
        { use: 'Farina bianca', ratio: '2 a 1, cuoce più a lungo' },
      ],
    },
    nutrition: {
      kcal: 343,
      protein: 0.3,
      carbs: 85,
      fat: 0.1,
      fiber: 0.1,
      portion: '1 cucchiaio, 10 g',
      source: 'CREA (amido di mais)',
    },
    lessons: ['amido-e-gelatinizzazione'],
  },
  {
    id: 'pangrattato',
    name: 'Pangrattato',
    emoji: '🍞',
    category: 'dispensa',
    description:
      'Pane secco grattugiato fine: serve a impanare, a gratinare e a legare ripieni e polpette. Si può fare in casa con il pane raffermo.',
    allergens: ['glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'In busta, senza conservanti, con data lontana.',
        'Per celiaci: solo prodotto senza glutine certificato.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Impanatura di cotolette e verdure', time: 'poi frittura o forno' },
        { name: 'Tostato in padella con olio e aglio (“mollica”, il “parmigiano dei poveri”)', time: '3-5 min' },
        { name: 'Nei ripieni, nelle polpette e per gratinare', time: '10-15 min a 200 °C' },
      ],
      dosePerPerson: '30 g per una cotoletta',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al riparo dall’umidità', lasts: '6-12 mesi' },
        { where: 'freezer', how: 'Se fatto in casa, a porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Odore di rancido, umidità o muffa.',
    },
    idee: {
      pairsWith: ['uova', 'parmigiano', 'prezzemolo', 'limone', 'aglio', 'pasta'],
      dishes: [
        'Cotoletta alla milanese',
        'Pasta con la mollica',
        'Verdure gratinate',
        'Polpette',
        'Impanatura di pesce',
      ],
      substitutes: [
        { use: 'Pane secco frullato', ratio: '1 a 1' },
        { use: 'Farina di mais fine (senza glutine)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 359,
      protein: 11.2,
      carbs: 76,
      fat: 2,
      fiber: 3.5,
      portion: '30 g',
      source: 'CREA (pangrattato)',
    },
    lessons: ['frittura'],
  },
  {
    id: 'passata-di-pomodoro',
    name: 'Passata e pelati',
    emoji: '🍅',
    category: 'dispensa',
    description:
      'Pomodoro in conserva: la passata (frullato e setacciato), i pelati (interi o a pezzi in succo) e i pomodorini. La base di sughi e ragù tutto l’anno.',
    varieties: [
      { name: 'Passata', use: 'sughi lisci e veloci: pasta, pizza' },
      { name: 'Pelati interi', use: 'sughi rustici, ragù: li spezzi a mano' },
      { name: 'Polpa a cubetti', use: 'sughi corposi e brasati' },
      { name: 'Pomodorini in scatola', use: 'sughi dolci e veloci' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Solo pomodoro (e al massimo sale e basilico) in etichetta.', 'Preferisci vetro o scatola senza BPA.'],
      check: ['Scatole bombate o molto ammaccate: lasciale.'],
    },
    cucina: {
      methods: [
        { name: 'Sugo semplice con olio e aglio', time: '15-20 min' },
        { name: 'Ragù e brasati', time: '2-3 ore' },
        { name: 'Sulla pizza (crudo, poi in forno)' },
      ],
      dosePerPerson: '100-150 g di passata a porzione di pasta',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiuso, in luogo fresco e asciutto', lasts: '2 anni (vetro e scatola)' },
        {
          where: 'frigo',
          how: 'Aperto, in vasetto di vetro e coperto da un velo d’olio, mai nella scatola',
          lasts: '3-5 giorni',
        },
        { where: 'freezer', how: 'A porzioni in sacchetti o vaschette', lasts: '6 mesi' },
      ],
      spoiled: 'Coperchio gonfio o che non “schiocca”, muffa in superficie, odore acido: buttalo senza assaggiare.',
    },
    idee: {
      pairsWith: ['basilico', 'aglio', 'cipolla', 'olio', 'origano', 'peperoncino', 'mozzarella'],
      dishes: ['Pasta al pomodoro', 'Pizza', 'Sugo alla norma', 'Shakshuka', 'Ragù'],
      substitutes: [
        { use: 'Pomodori freschi maturi, cotti', ratio: '1,5 kg per 1 kg di passata' },
        { use: 'Pelati frullati', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 25,
      protein: 1.3,
      carbs: 4.5,
      fat: 0.1,
      fiber: 1.5,
      portion: '100 g',
      source: 'CREA (passata di pomodoro; pelati: 21 kcal)',
    },
    lessons: ['soffritto'],
  },
  {
    id: 'concentrato-di-pomodoro',
    name: 'Concentrato di pomodoro',
    emoji: '🍅',
    category: 'dispensa',
    description:
      'Pomodoro ridotto a una pasta densissima (doppio o triplo concentrato): dà colore e corpo ai sughi, ai ragù e agli stufati, anche in piccole quantità.',
    priceBand: 1,
    spesa: {
      choose: ['Triplo concentrato in tubetto o vasetto: dura di più.', 'Solo pomodoro e sale.'],
    },
    cucina: {
      methods: [
        { name: 'Rosolato un minuto nel soffritto, per togliere l’acidità', time: '1-2 min' },
        { name: 'Sciolto nel brodo o nel vino in ragù e stufati' },
      ],
      dosePerPerson: '1 cucchiaino (5 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiuso', lasts: '2 anni' },
        {
          where: 'frigo',
          how: 'Il tubetto aperto con il tappo ben chiuso; il vasetto con un velo d’olio sopra',
          lasts: '2 settimane',
        },
        { where: 'freezer', how: 'A cucchiaiate in vaschette per cubetti', lasts: '6 mesi' },
      ],
      spoiled:
        'Muffa in superficie (se c’è solo in superficie, si toglie con il velo d’olio sotto); odore di fermentato.',
    },
    idee: {
      pairsWith: ['cipolla', 'carote', 'sedano', 'vino rosso', 'carne', 'peperoncino'],
      dishes: ['Ragù', 'Spezzatino', 'Zuppe di legumi', 'Salsa per pizza', 'Shakshuka'],
      substitutes: [{ use: 'Passata ridotta a metà', ratio: '3 cucchiai per 1 di concentrato' }],
    },
    nutrition: {
      kcal: 80,
      protein: 4.8,
      carbs: 12.5,
      fat: 0.5,
      fiber: 4,
      portion: '1 cucchiaino, 5 g',
      source: 'Valori medi di etichetta (non nella tabella CREA, varia per concentrazione)',
    },
    lessons: ['soffritto'],
  },
  {
    id: 'capperi',
    name: 'Capperi',
    emoji: '🟢',
    category: 'dispensa',
    description:
      'Boccioli di un arbusto mediterraneo (Pantelleria e Salina i più pregiati), sotto sale o in aceto. Piccoli, salati e aromatici.',
    varieties: [
      { name: 'Sotto sale', use: 'i migliori: si sciacquano e si usano in salse e pesce' },
      { name: 'Sott’aceto', use: 'più comuni e acidi: da tavola, insalate' },
      { name: 'Cucunci (frutti)', use: 'più grossi, da tagliere' },
    ],
    allergens: ['solfiti'],
    priceBand: 2,
    spesa: {
      choose: ['Sotto sale di Pantelleria IGP, piccoli e compatti.', 'Quelli sott’aceto in vasetto di vetro.'],
    },
    cucina: {
      methods: [
        { name: 'Sciacquati e dissalati in acqua 10 min, poi usati a crudo' },
        { name: 'Nella puttanesca e nelle salse per pesce', time: 'ultimi 5 min' },
        { name: 'Fritti, diventano croccanti', time: '1-2 min' },
      ],
      dosePerPerson: '1 cucchiaino (5 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Sotto sale: in un barattolo chiuso', lasts: '1 anno' },
        { where: 'frigo', how: 'Sott’aceto aperti: coperti dal liquido, in vetro', lasts: '2-3 mesi' },
      ],
      spoiled: 'Muffa in superficie, liquido torbido o odore sgradevole.',
    },
    idee: {
      pairsWith: ['pomodori', 'acciughe', 'olive', 'limone', 'pesce', 'melanzane'],
      dishes: [
        'Pasta alla puttanesca',
        'Salsa tonnata',
        'Vitello tonnato',
        'Insalata di pantelleria',
        'Pesce alla siciliana',
      ],
      substitutes: [
        { use: 'Olive taggiasche tritate', ratio: '1 a 1' },
        { use: 'Cetriolini sott’aceto', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 28,
      protein: 2.4,
      carbs: 1.7,
      fat: 0.9,
      fiber: 3.2,
      portion: '1 cucchiaino, 5 g',
      source: 'CREA (capperi sotto sale, sgocciolati)',
    },
  },
  {
    id: 'acciughe-sott-olio',
    name: 'Acciughe sott’olio',
    emoji: '🐟',
    category: 'dispensa',
    description:
      'Filetti di acciuga stagionati in sale e conservati in olio. Piccoli e molto sapidi: si sciolgono nel soffritto e danno umami a salse e sughi.',
    varieties: [
      { name: 'Sott’olio', use: 'pratiche: nei soffritti, sulla pizza' },
      { name: 'Sotto sale (intere)', use: 'più saporite: da dissalare e pulire' },
      { name: 'Alici (Cantabrico)', use: 'più grosse e carnose: da tavola' },
    ],
    allergens: ['pesce'],
    priceBand: 2,
    spesa: {
      choose: ['In vetro, filetti interi e compatti, coperti d’olio.', 'Lista ingredienti: acciughe, olio e sale.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolte nell’olio caldo con l’aglio', time: '1-2 min' },
        { name: 'Intere a crudo sul pane e burro' },
        { name: 'Nel bagna cauda e nelle salse verdi' },
      ],
      dosePerPerson: '2 filetti (10 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Vasetto chiuso', lasts: '1-2 anni' },
        {
          where: 'frigo',
          how: 'Aperto: i filetti sempre coperti d’olio, nel vetro con coperchio, mai nella scatola',
          lasts: '2-3 settimane',
        },
      ],
      spoiled: 'Odore sgradevole, filetti molli e scoloriti, muffa sull’olio.',
    },
    idee: {
      pairsWith: ['aglio', 'peperoncino', 'burro', 'pomodori', 'cime di rapa', 'capperi', 'pane'],
      dishes: [
        'Spaghetti con aglio, olio e acciughe',
        'Bagna cauda',
        'Pizza napoletana',
        'Burro e acciughe',
        'Salsa verde',
      ],
      substitutes: [
        { use: 'Pasta di acciughe in tubetto', ratio: '1/2 cucchiaino per filetto' },
        { use: 'Capperi + un po’ di sale', ratio: '1 cucchiaino per 2 filetti' },
      ],
    },
    nutrition: {
      kcal: 206,
      protein: 25.2,
      carbs: 0,
      fat: 11,
      fiber: 0,
      portion: '2 filetti, 10 g',
      source: 'CREA (acciughe sott’olio, sgocciolate)',
    },
  },
  {
    id: 'tonno-in-scatola',
    name: 'Tonno in scatola',
    emoji: '🐟',
    category: 'dispensa',
    description:
      'Tonno cotto e conservato in olio (o al naturale) in scatola o vasetto. Quello all’olio di oliva è più saporito e morbido.',
    varieties: [
      { name: 'All’olio d’oliva', use: 'più saporito: insalate, sughi, tramezzini' },
      { name: 'Al naturale', use: 'più leggero e asciutto: dieta, insalate' },
      { name: 'In vetro, ventresca', use: 'il più pregiato: da mangiare così' },
    ],
    allergens: ['pesce'],
    priceBand: 2,
    spesa: {
      choose: [
        'Tonno “a pinne gialle” o “tonno rosso” pescato con canna o a ridotto impatto.',
        'In vetro o barattolo senza BPA.',
      ],
      check: ['Latta gonfia, rotta o arrugginita: lascia.'],
    },
    cucina: {
      methods: [
        { name: 'Sgocciolato e sbriciolato in insalata, pasta e panini' },
        { name: 'Nel sugo, a fine cottura', time: '2 min' },
        { name: 'Nelle polpette e nelle torte salate' },
      ],
      dosePerPerson: '60-80 g sgocciolato',
      waste: 'L’olio di governo si può usare o gettare',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiuso, fresco e asciutto', lasts: '3-5 anni (la data è indicativa)' },
        {
          where: 'frigo',
          how: 'Aperto: svuotato in un vasetto di vetro, coperto d’olio, mai nella scatola',
          lasts: '2-3 giorni',
        },
      ],
      spoiled: 'Scatola gonfia, odore forte e sgradevole, sapore metallico o liquido torbido.',
    },
    idee: {
      pairsWith: ['pomodori', 'cipolla', 'fagioli', 'capperi', 'olive', 'riso', 'maionese'],
      dishes: ['Insalata di riso', 'Pasta tonno e pomodoro', 'Tonno e fagioli', 'Salsa tonnata', 'Panino al tonno'],
      substitutes: [
        { use: 'Sgombro in scatola', ratio: '1 a 1' },
        { use: 'Salmone in scatola', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 192,
      protein: 25.2,
      carbs: 0,
      fat: 10.1,
      fiber: 0,
      portion: '1 scatoletta sgocciolata, 80 g',
      source: 'CREA (tonno sott’olio, sgocciolato)',
    },
  },
  {
    id: 'dado-da-brodo',
    name: 'Dado da brodo',
    emoji: '🧊',
    category: 'dispensa',
    description:
      'Brodo concentrato in cubetto o granulare (carne, vegetale): pratico ma molto salato. Va dosato con cautela e il sale si corregge poi.',
    varieties: [
      { name: 'Granulare vegetale', use: 'più facile da dosare nelle zuppe e nei risotti' },
      { name: 'Cubo di carne', use: 'sapore più intenso, ma più salato' },
      { name: 'Senza glutammato', use: 'più delicato, usa meno sale' },
    ],
    allergens: ['sedano', 'glutine'],
    priceBand: 1,
    spesa: {
      choose: ['Senza glutammato aggiunto e con una lista ingredienti breve.', 'Per celiaci: “senza glutine”.'],
      check: ['Molti contengono sedano, glutine o soia: leggi sempre l’etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto in acqua bollente per brodo istantaneo' },
        { name: 'Aggiunto a risotti, zuppe e sughi', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '1/2 cubetto (5 g) ogni 250 ml d’acqua; poco sale nel piatto',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiuso, in luogo asciutto', lasts: '1-2 anni; aperto 6 mesi, la polvere indurisce' },
      ],
      spoiled: 'Umidità e grumi duri, odore sgradevole.',
    },
    idee: {
      pairsWith: ['riso', 'verdure', 'patate', 'pasta', 'legumi'],
      dishes: ['Risotto', 'Minestrone', 'Zuppa di legumi', 'Brodo veloce', 'Stufati'],
      substitutes: [
        { use: 'Brodo fatto in casa', ratio: '1 a 1' },
        { use: 'Acqua e un pizzico di sale', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 230,
      protein: 6,
      carbs: 22,
      fat: 13,
      fiber: 1,
      portion: '1 cubetto, 10 g',
      source: 'Valori medi di etichetta (non nella tabella CREA, varia per marca)',
    },
    lessons: ['brodi-e-fondi'],
  },
  {
    id: 'vino-bianco',
    name: 'Vino bianco',
    emoji: '🥂',
    category: 'dispensa',
    description:
      'Vino secco da cucina: per sfumare, per bagnare risotti e per cuocere pesce e carni bianche. Il Trentino ne produce di ottimi (Nosiola, Müller Thurgau, Trento DOC): usali per cucinare solo se sono buoni da bere.',
    varieties: [
      { name: 'Secco, fresco', use: 'pesce, risotto, brodo, sfumare: il più usato' },
      { name: 'Aromatico (Gewürztraminer, Moscato)', use: 'salse per dolci e frutta, non per sfumare' },
      { name: 'Frizzante', use: 'frittelle, pastelle leggere, risotto' },
    ],
    allergens: ['solfiti'],
    priceBand: 2,
    spesa: {
      choose: [
        'Un vino che berresti, non il “vino da cucina”: basta che sia secco e senza legno.',
        'Una bottiglia da 6-8 € va bene.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Sfumare un soffritto e lasciar evaporare l’alcol', time: '1-2 min' },
        { name: 'Nel risotto, dopo la tostatura del riso', time: '1 min' },
        { name: 'Cuocere pesce e molluschi (cozze al vino)', time: '5-8 min' },
      ],
      dosePerPerson: '50 ml per un risotto o un soffritto',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'cantina', how: 'Bottiglie chiuse, sdraiate, al buio e al fresco', lasts: '1-3 anni' },
        { where: 'frigo', how: 'Aperto, con il tappo o un tappo salva-vino', lasts: '3-5 giorni' },
      ],
      spoiled:
        'Odore di aceto, di mela marcia o di cartone bagnato: va in cucina solo se ancora dolce, altrimenti buttalo.',
    },
    idee: {
      pairsWith: ['pesce', 'pollo', 'aglio', 'burro', 'prezzemolo', 'limone', 'cozze'],
      dishes: [
        'Risotto ai frutti di mare',
        'Cozze al vino',
        'Pollo al vino bianco',
        'Salsa al burro e vino',
        'Sfumata nel soffritto',
      ],
      substitutes: [
        { use: 'Brodo con un goccio di aceto o limone', ratio: '1 a 1' },
        { use: 'Vermouth secco', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 70,
      protein: 0.1,
      carbs: 2.6,
      fat: 0,
      fiber: 0,
      portion: '1 bicchiere da cucina, 100 ml',
      source: 'CREA (vino bianco, circa 11% vol): l’energia comprende l’alcol a 7 kcal/g',
    },
    lessons: ['deglassare-e-sfumare'],
  },
  {
    id: 'vino-rosso',
    name: 'Vino rosso',
    emoji: '🍷',
    category: 'dispensa',
    description:
      'Vino rosso secco per brasati, stufati e ragù: sciolto a lungo ammorbidisce le carni e dà corpo alla salsa. Il Trentino ha ottimi rossi (Teroldego, Marzemino, Lagrein).',
    varieties: [
      { name: 'Corposo (Teroldego, Barolo)', use: 'brasati e stufati lunghi' },
      { name: 'Leggero (Schiava, Lagrein)', use: 'ragù e sfumature più rapide' },
      { name: 'Aromatico', use: 'marinate e vin brulé' },
    ],
    allergens: ['solfiti'],
    priceBand: 2,
    spesa: {
      choose: ['Un rosso giovane e secco, senza legno: per cuocere basta una bottiglia da 6-8 €.'],
    },
    cucina: {
      methods: [
        { name: 'Nel brasato dopo la rosolatura', time: '2-3 ore' },
        { name: 'Nel ragù e negli stufati', time: '2 ore' },
        { name: 'Nelle marinate di carne', time: '12-24 ore' },
      ],
      dosePerPerson: '100 ml per un brasato',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'cantina', how: 'Bottiglie chiuse sdraiate al buio e al fresco', lasts: '2-5 anni' },
        {
          where: 'frigo',
          how: 'Aperto con il tappo, o in un vasetto di vetro pieno fino al bordo',
          lasts: '3-5 giorni',
        },
      ],
      spoiled: 'Odore di aceto o di mela cotta, sapore aspro: in cucina va ancora ma non in cotture brevi.',
    },
    idee: {
      pairsWith: ['manzo', 'cipolle', 'carote', 'rosmarino', 'funghi', 'cioccolato', 'peperoncino'],
      dishes: ['Brasato al Barolo', 'Ragù', 'Cinghiale in umido', 'Vin brulé', 'Peperoni stufati'],
      substitutes: [
        { use: 'Brodo + un cucchiaio d’aceto balsamico', ratio: '1 a 1' },
        { use: 'Succo d’uva non zuccherato + un goccio d’aceto', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 75,
      protein: 0.1,
      carbs: 2.3,
      fat: 0,
      fiber: 0,
      portion: '1 bicchiere da cucina, 100 ml',
      source: 'CREA (vino rosso, circa 12% vol): l’energia comprende l’alcol a 7 kcal/g',
    },
    lessons: ['brasare', 'deglassare-e-sfumare'],
  },
  {
    id: 'cacao-amaro',
    name: 'Cacao amaro in polvere',
    emoji: '🍫',
    category: 'dispensa',
    description:
      'Polvere scura di fave di cacao sgrassate e macinate, senza zucchero: amara e intensa. Per torte, creme e bevande; si può anche spolverare sul tiramisù.',
    varieties: [
      { name: 'Olandese (alcalinizzato)', use: 'più scuro e meno acido: torte e bevande' },
      { name: 'Naturale', use: 'più acido e fruttato: biscotti e brownies' },
    ],
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: [
        '“Cacao amaro in polvere”, senza zucchero aggiunto.',
        'Non confondere con la polvere per cioccolata calda, già zuccherata.',
      ],
      check: ['Può contenere tracce di latte, soia o frutta a guscio: leggi l’etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Setacciato con la farina negli impasti' },
        { name: 'Sciolto nel latte caldo con zucchero', time: '3-4 min' },
        { name: 'Spolverato sui dolci a freddo' },
      ],
      dosePerPerson: '1 cucchiaio (5 g) per una tazza di cioccolata',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo chiuso, al buio, lontano dall’umidità', lasts: '1-2 anni' }],
      spoiled: 'Grumi duri (umidità), odore di rancido o di muffa.',
    },
    idee: {
      pairsWith: ['zucchero', 'latte', 'caffè', 'farina', 'nocciole', 'peperoncino', 'vaniglia'],
      dishes: ['Torta al cioccolato', 'Brownies', 'Tiramisù', 'Cioccolata calda', 'Mousse'],
      substitutes: [
        { use: 'Cioccolato fondente fuso', ratio: '1 cucchiaio di cacao = 15 g di fondente' },
        { use: 'Carruba', ratio: '1 a 1, più dolce' },
      ],
    },
    nutrition: {
      kcal: 300,
      protein: 20,
      carbs: 11,
      fat: 12,
      fiber: 30,
      portion: '1 cucchiaio, 5 g',
      source: 'Valori medi di etichetta (cacao magro, non nella tabella CREA; varia per marca)',
    },
  },
  {
    id: 'cioccolato-fondente',
    name: 'Cioccolato fondente',
    emoji: '🍫',
    category: 'dispensa',
    description:
      'Pasta di cacao, burro di cacao e zucchero, con almeno 50% di cacao (quello da dolce 55-72%, da gustare oltre 70%). Fonde bene, ha un gusto intenso e amarognolo.',
    varieties: [
      { name: '50-60%', use: 'dolci, ganache: più dolce e fluido' },
      { name: '70-75%', use: 'torte, mousse, da mangiare' },
      { name: 'Oltre 85%', use: 'da assaggio, molto amaro' },
    ],
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: [
        'Con la percentuale di cacao in etichetta; il cacao è il primo ingrediente.',
        'Per i dolci: in tavolette o gocce da cucina.',
      ],
      check: ['Può contenere tracce di latte, nocciole: leggi l’etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto a bagnomaria, sotto i 50 °C', time: '5-8 min' },
        { name: 'Nelle torte, nelle creme e nelle ganache' },
        { name: 'Temperato per i rivestimenti' },
      ],
      dosePerPerson: '20-30 g a porzione di dolce; 100 g per una ganache per 4',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Al fresco (15-18 °C), in carta e al buio, lontano da odori', lasts: '12-18 mesi' },
      ],
      spoiled: 'Una patina bianca (bloom) è solo burro di cacao affiorato: è sicura. Se sa di rancido è vecchio.',
    },
    idee: {
      pairsWith: ['panna', 'nocciole', 'arance', 'peperoncino', 'caffè', 'lamponi', 'sale'],
      dishes: ['Torta al cioccolato', 'Ganache', 'Mousse', 'Fonduta di cioccolato', 'Brownies'],
      substitutes: [
        { use: 'Cacao amaro + burro e zucchero', ratio: '30 g di cacao + 20 g di burro per 50 g di cioccolato' },
      ],
    },
    nutrition: {
      kcal: 545,
      protein: 7.8,
      carbs: 33,
      fat: 41,
      fiber: 11,
      portion: '2 quadretti, 20 g',
      source: 'CREA (cioccolato fondente)',
    },
  },
  {
    id: 'mandorle',
    name: 'Mandorle',
    emoji: '🌰',
    category: 'dispensa',
    description:
      'Semi dolci dell’albero del mandorlo, sgusciati: croccanti, ricchi di grassi buoni. Con la buccia o pelate, intere, a lamelle o in farina.',
    varieties: [
      { name: 'Con la pelle', use: 'spuntino, tostate: più fibra e sapore' },
      { name: 'Pelate', use: 'dolci, frangipane, ripieni' },
      { name: 'A lamelle o farina', use: 'guarnizioni e impasti senza glutine' },
    ],
    allergens: ['frutta-a-guscio'],
    priceBand: 2,
    spesa: {
      choose: ['In busta sigillata con data lontana.', 'Preferisci le intere e tostale tu: restano più fresche.'],
      check: ['Evita mandorle che sanno di rancido o di muffa.'],
    },
    cucina: {
      methods: [
        { name: 'Tostate in padella asciutta o in forno', time: '8-10 min a 170 °C' },
        { name: 'Tritate o macinate nei dolci' },
        { name: 'In salse e nei piatti salati' },
      ],
      dosePerPerson: '30 g (una manciata)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, fresco e al buio', lasts: '6 mesi' },
        { where: 'freezer', how: 'In sacchetto ermetico, per tenerle più a lungo', lasts: '1 anno' },
      ],
      spoiled: 'Odore di rancido o di vernice, sapore amaro; muffe.',
    },
    idee: {
      pairsWith: ['miele', 'cioccolato', 'frutta', 'burro', 'spinaci', 'pesce'],
      dishes: [
        'Torta di mandorle',
        'Biscotti ai canditi',
        'Pesce alle mandorle',
        'Pesto di mandorle',
        'Latte di mandorla',
      ],
      substitutes: [
        { use: 'Nocciole', ratio: '1 a 1' },
        { use: 'Pistacchi', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 628,
      protein: 22,
      carbs: 4.6,
      fat: 55.3,
      fiber: 12.7,
      portion: 'una manciata, 30 g',
      source: 'CREA: Mandorle dolci, secche',
    },
  },
  {
    id: 'pinoli',
    name: 'Pinoli',
    emoji: '🌰',
    category: 'dispensa',
    description: 'Semi del pino domestico, piccoli, bianchi e burrosi. Nel pesto, nei ripieni e nei dolci.',
    allergens: ['frutta-a-guscio'],
    priceBand: 3,
    spesa: {
      choose: [
        'In busta sigillata, color avorio e puliti.',
        'Quelli molto economici sono spesso cinesi e possono lasciare un sapore amaro (“sindrome del pino”).',
      ],
    },
    cucina: {
      methods: [
        { name: 'Tostati in padella asciutta', time: '2-3 min' },
        { name: 'Nel pesto e nelle salse' },
        { name: 'Nei dolci e nei ripieni' },
      ],
      dosePerPerson: '10-15 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso al buio', lasts: '3 mesi' },
        { where: 'freezer', how: 'In sacchetto ermetico', lasts: '1 anno' },
      ],
      spoiled: 'Odore di rancido o di vernice, sapore amaro: buttali.',
    },
    idee: {
      pairsWith: ['basilico', 'uvetta', 'spinaci', 'parmigiano', 'pesce', 'pasta'],
      dishes: ['Pesto genovese', 'Torta della nonna', 'Spinaci con uvetta e pinoli', 'Polpette', 'Pasta con le sarde'],
      substitutes: [
        { use: 'Mandorle o anacardi', ratio: '1 a 1' },
        { use: 'Noci', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 675,
      protein: 14,
      carbs: 4,
      fat: 68,
      fiber: 3.7,
      portion: '10 g (1 cucchiaio)',
      source: 'CREA (pinoli)',
    },
  },
  {
    id: 'pistacchi',
    name: 'Pistacchi',
    emoji: '🥜',
    category: 'dispensa',
    description:
      'Semi verdi di un albero mediterraneo (Bronte DOP, Sicilia, i più pregiati): dolci e profumati. Per paste, dolci e gelati.',
    allergens: ['frutta-a-guscio'],
    priceBand: 3,
    spesa: {
      choose: ['Sgusciati, di colore verde vivo (Bronte DOP) e non salati.', 'In busta sigillata con data lontana.'],
      check: ['Verde spento e secco: vecchi.'],
    },
    cucina: {
      methods: [
        { name: 'Tostati leggermente, poi tritati', time: '3-4 min' },
        { name: 'In pesto e nelle creme' },
        { name: 'Come crosta su carne e pesce' },
      ],
      dosePerPerson: '20-30 g',
      waste: 'Nessuno, se sgusciati',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso al buio', lasts: '3-4 mesi' },
        { where: 'freezer', how: 'In sacchetto ermetico', lasts: '1 anno' },
      ],
      spoiled: 'Odore di rancido, muffe, sapore amaro.',
    },
    idee: {
      pairsWith: ['mortadella', 'ricotta', 'cioccolato', 'pesce', 'burrata', 'pasta'],
      dishes: [
        'Pesto di pistacchi',
        'Pasta con mortadella e pistacchi',
        'Gelato al pistacchio',
        'Crosta di pistacchio',
        'Cannoli',
      ],
      substitutes: [
        { use: 'Mandorle e un po’ di spinaci per il colore', ratio: '1 a 1' },
        { use: 'Nocciole', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 629,
      protein: 18.1,
      carbs: 8.1,
      fat: 56.1,
      fiber: 10.6,
      portion: 'una manciata, 30 g',
      source: 'CREA: Pistacchi',
    },
  },
  {
    id: 'uvetta',
    name: 'Uvetta',
    emoji: '🍇',
    category: 'dispensa',
    description:
      'Uva essiccata (uva passa): dolce, concentrata e appiccicosa. Si ammolla prima di usarla nei dolci, nei ripieni e nei piatti agrodolci.',
    allergens: ['solfiti'],
    priceBand: 1,
    spesa: {
      choose: [
        'Morbida e senza zuccheri aggiunti né oli.',
        'Quella al naturale, non solfitata, se sei sensibile ai solfiti.',
      ],
      check: ['Dura e secca come sassi: vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'Ammollata in acqua tiepida, vino o rum', time: '15-30 min' },
        { name: 'Nelle torte, nei pani e nei ripieni' },
        { name: 'Nei piatti agrodolci (carne, verdure)' },
      ],
      dosePerPerson: '20 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In barattolo chiuso', lasts: '6-12 mesi' }],
      spoiled: 'Muffe, odore di fermentato o cristalli di zucchero duri (si riscaldano e tornano morbidi).',
    },
    idee: {
      pairsWith: ['pinoli', 'spinaci', 'rum', 'mele', 'cannella', 'pane'],
      dishes: ['Strudel', 'Panettone', 'Spinaci con uvetta e pinoli', 'Pasta con le sarde', 'Plumcake'],
      substitutes: [
        { use: 'Mirtilli rossi secchi', ratio: '1 a 1' },
        { use: 'Datteri a pezzetti', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 283,
      protein: 2.5,
      carbs: 66,
      fat: 0.5,
      fiber: 4,
      portion: '1 cucchiaio, 15 g',
      source: 'CREA (uva passa)',
    },
  },
  {
    id: 'senape',
    name: 'Senape',
    emoji: '🟡',
    category: 'dispensa',
    description:
      'Salsa di semi di senape macinati con aceto, vino e spezie. La Dijon è forte e vinosa, l’americana dolce e gialla, quella in grani rustica.',
    varieties: [
      { name: 'Di Digione', use: 'vinaigrette, salse, carni' },
      { name: 'In grani', use: 'rustica: salumi, formaggi' },
      { name: 'Dolce (bavarese, americana)', use: 'wurstel, panini' },
    ],
    allergens: ['senape'],
    priceBand: 1,
    spesa: {
      choose: ['Ingredienti: semi di senape, aceto, acqua, sale.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo, come condimento' },
        { name: 'Emulsionante nella vinaigrette e nella maionese' },
        { name: 'Spalmata sulla carne prima di cuocerla' },
      ],
      dosePerPerson: '1 cucchiaino (5 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiusa', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Aperta, con il coperchio ben chiuso', lasts: '6-12 mesi' },
      ],
      spoiled: 'Muffe in superficie, odore di fermentato o separazione di liquido (si rimescola se è solo acqua).',
    },
    idee: {
      pairsWith: ['carni', 'salumi', 'miele', 'olio', 'aceto', 'patate', 'maionese'],
      dishes: ['Vinaigrette alla senape', 'Pollo alla senape', 'Maionese', 'Wurstel', 'Panini'],
      substitutes: [
        { use: 'Rafano in salsa', ratio: '1 a 1' },
        { use: 'Wasabi (più forte)', ratio: '1 a 3' },
      ],
    },
    nutrition: {
      kcal: 66,
      protein: 4,
      carbs: 3.5,
      fat: 3.8,
      fiber: 3,
      portion: '1 cucchiaino, 5 g',
      source: 'Valori medi di etichetta (non nella tabella CREA)',
    },
    lessons: ['maionese-e-vinaigrette'],
  },
  {
    id: 'salsa-di-soia',
    name: 'Salsa di soia',
    emoji: '🥢',
    category: 'dispensa',
    description:
      'Salsa nera e salata di soia fermentata (spesso con grano): sapore umami e sapido. Base della cucina cinese e giapponese.',
    varieties: [
      { name: 'Chiara (usukuchi, light)', use: 'condimento e cottura, salata e leggera' },
      { name: 'Scura (dark)', use: 'colore e dolcezza: brasati, noodles' },
      { name: 'Tamari', use: 'senza (o con poco) grano: più adatta a chi è sensibile al glutine' },
    ],
    allergens: ['soia', 'glutine'],
    priceBand: 1,
    spesa: {
      choose: [
        'Fermentata naturalmente, non “chimica” (lista ingredienti: soia, grano, sale, acqua).',
        'Per celiaci: tamari senza glutine certificato.',
      ],
    },
    cucina: {
      methods: [
        { name: 'A crudo su riso, sushi e verdure' },
        { name: 'Nelle marinate e nei salti in padella', time: 'ultimi minuti' },
        { name: 'Al posto del sale in alcune salse' },
      ],
      dosePerPerson: '1 cucchiaino (5 ml), poco sale altrove',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiusa, al buio', lasts: '2 anni' },
        { where: 'frigo', how: 'Aperta, per mantenere l’aroma più a lungo', lasts: '6-12 mesi' },
      ],
      spoiled: 'Muffa, odore sgradevole o sapore acido.',
    },
    idee: {
      pairsWith: ['riso', 'zenzero', 'aglio', 'sesamo', 'pollo', 'tofu', 'verdure saltate'],
      dishes: ['Riso saltato', 'Pollo alla teriyaki', 'Sushi', 'Noodles', 'Marinata per carne'],
      substitutes: [
        { use: 'Tamari', ratio: '1 a 1' },
        { use: 'Sale + un goccio di aceto di riso', ratio: '1 pizzico per 1 cucchiaino' },
      ],
    },
    nutrition: {
      kcal: 53,
      protein: 8.1,
      carbs: 4.9,
      fat: 0.1,
      fiber: 0.8,
      portion: '1 cucchiaino, 5 g',
      source: 'Valori medi di etichetta (non nella tabella CREA; molto sodio: 5-6 g di sale per 100 g)',
    },
  },
  {
    id: 'miso',
    name: 'Miso',
    emoji: '🍥',
    category: 'dispensa',
    description: 'Pasta giapponese di soia fermentata, molto saporita e salata.',
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: [
        'Chiaro (shiro) più dolce, scuro (aka) più forte.',
        'Lista corta: soia, riso o orzo, sale. Con l’orzo contiene glutine.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Sciolto in poco liquido, a crudo nei condimenti' },
        { name: 'Nelle zuppe, senza farlo bollire', time: 'a fuoco spento' },
      ],
      dosePerPerson: '1-2 cucchiaini',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Ben chiuso, superficie liscia', lasts: '6-12 mesi' }],
      spoiled: 'Muffa o odore sgradevole; se scurisce un po’ è normale.',
    },
    idee: {
      pairsWith: ['limone', 'insalata', 'salmone', 'zenzero', 'tofu'],
      dishes: ['Condimento miso e limone', 'Zuppa di miso', 'Salmone al miso'],
      substitutes: [{ use: 'salsa di soia, meno densa e più salata' }],
    },
    nutrition: {
      kcal: 199,
      protein: 12.8,
      carbs: 25.4,
      fat: 6,
      fiber: 5.4,
      portion: '1 cucchiaio, 17 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'nori',
    name: 'Alga nori',
    emoji: '🍙',
    category: 'dispensa',
    description: 'Fogli di alga tostata, croccanti e sapidi: tengono insieme sushi e onigiri.',
    priceBand: 2,
    spesa: {
      choose: ['Fogli scuri, lucidi e senza buchi.', 'Confezione ben chiusa, con la bustina che assorbe l’umidità.'],
    },
    cucina: {
      methods: [
        { name: 'Così com’è, attorno al riso', time: 'all’ultimo' },
        { name: 'A striscioline su riso e zuppe' },
      ],
      dosePerPerson: '1 foglio (3 g)',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiusa ermetica, lontano dall’umidità', lasts: '6 mesi' }],
      spoiled: 'Molle e gommosa: ha preso umidità, si ripassa un attimo in padella. Con muffa si butta.',
    },
    idee: {
      pairsWith: ['riso', 'tonno', 'salmone', 'salsa di soia'],
      dishes: ['Onigiri', 'Sushi', 'Riso con uovo e nori'],
      substitutes: [{ use: 'semi di sesamo tostati, per il sapore' }],
    },
    nutrition: {
      kcal: 300,
      protein: 41,
      carbs: 8,
      fat: 3.7,
      fiber: 36,
      portion: '1 foglio, 3 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'savoiardi',
    name: 'Savoiardi',
    emoji: '🍪',
    category: 'dispensa',
    description: 'Biscotti leggeri e spugnosi, fatti per assorbire: la base del tiramisù.',
    allergens: ['glutine', 'uova'],
    priceBand: 1,
    spesa: { choose: ['Interi e asciutti, non sbriciolati nella confezione.'] },
    cucina: {
      methods: [
        { name: 'Inzuppati nel caffè per il tiramisù', time: '1-2 secondi per lato' },
        { name: 'Come base di zuppa inglese e charlotte' },
      ],
      dosePerPerson: '4-5 biscotti',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiusi ermetici dopo l’apertura', lasts: '2-3 settimane' }],
      spoiled: 'Molli o con odore di rancido.',
    },
    idee: {
      pairsWith: ['mascarpone', 'caffè', 'cacao', 'pesche'],
      dishes: ['Tiramisù', 'Zuppa inglese', 'Charlotte'],
      substitutes: [{ use: 'pavesini o pan di Spagna' }],
    },
    nutrition: {
      kcal: 391,
      protein: 8.7,
      carbs: 82,
      fat: 4.6,
      fiber: 0.5,
      portion: '4 biscotti, 32 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'caffe',
    name: 'Caffè',
    emoji: '☕',
    category: 'dispensa',
    description: 'Semi tostati e macinati. Con la moka si beve e si usa nei dolci.',
    priceBand: 2,
    spesa: {
      choose: [
        'Macinatura per il metodo giusto: media per la moka.',
        'Data di tostatura recente, sacchetto con valvola.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Nella moka, acqua fino alla valvola e fuoco basso', time: '4-5 min' },
        { name: 'Freddo, per inzuppare i savoiardi' },
      ],
      dosePerPerson: '5-7 g a tazzina',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiuso ermetico, al buio', lasts: '2-3 settimane da aperto' }],
      spoiled: 'Perde il profumo o sa di rancido; muffa se ha preso umidità.',
    },
    idee: {
      pairsWith: ['cacao', 'mascarpone', 'cioccolato', 'latte'],
      dishes: ['Tiramisù', 'Affogato', 'Crema al caffè'],
      substitutes: [{ use: 'caffè decaffeinato o orzo' }],
    },
    nutrition: {
      kcal: 2,
      protein: 0.1,
      carbs: 0,
      fat: 0,
      fiber: 0,
      portion: '1 tazzina, 30 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'tahina',
    name: 'Tahina',
    emoji: '🥣',
    category: 'dispensa',
    description: 'Crema di semi di sesamo, dal gusto tostato e un po’ amaro: è l’anima dell’hummus.',
    allergens: ['sesamo'],
    priceBand: 2,
    spesa: { choose: ['Un solo ingrediente: sesamo.', 'L’olio che affiora è normale: si mescola.'] },
    cucina: {
      methods: [{ name: 'A crudo nell’hummus' }, { name: 'Diluita con limone e acqua, come salsa' }],
      dosePerPerson: '1 cucchiaio',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Ben chiusa, al fresco', lasts: '3-6 mesi da aperta' }],
      spoiled: 'Odore di rancido.',
    },
    idee: {
      pairsWith: ['ceci', 'limone', 'aglio', 'melanzane'],
      dishes: ['Hummus', 'Babaganoush', 'Salsa per falafel'],
      substitutes: [{ use: 'yogurt denso con olio di sesamo' }],
    },
    nutrition: {
      kcal: 610,
      protein: 18,
      carbs: 16,
      fat: 53,
      fiber: 9,
      portion: '1 cucchiaio, 10 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'grissini',
    name: 'Grissini',
    emoji: '🥖',
    category: 'dispensa',
    description: 'Bastoncini di pane croccante, da aperitivo.',
    allergens: ['glutine'],
    priceBand: 1,
    spesa: { choose: ['Lista corta: farina, olio, lievito, sale.'] },
    cucina: { methods: [{ name: 'Così come sono, con salse e affettati' }], dosePerPerson: '30-40 g' },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiusi ermetici', lasts: '2-3 settimane da aperti' }],
      spoiled: 'Molli o con odore di rancido.',
    },
    idee: {
      pairsWith: ['hummus', 'prosciutto crudo', 'formaggi'],
      dishes: ['Hummus e grissini', 'Grissini al prosciutto'],
      substitutes: [{ use: 'pane tostato' }],
    },
    nutrition: {
      kcal: 410,
      protein: 12,
      carbs: 70,
      fat: 9,
      fiber: 3.5,
      portion: '30 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'biscotti-secchi',
    name: 'Biscotti secchi',
    emoji: '🍪',
    category: 'dispensa',
    description: 'Biscotti semplici, poco grassi: da colazione e come base dei dolci freddi.',
    allergens: ['glutine', 'latte'],
    priceBand: 1,
    spesa: { choose: ['Pochi ingredienti e poco zucchero.'] },
    cucina: {
      methods: [
        { name: 'Spezzati nel salame di cioccolato' },
        { name: 'Tritati con il burro, per la base della cheesecake' },
      ],
      dosePerPerson: '4-5 biscotti, 30 g',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiusi ermetici', lasts: '3-4 settimane da aperti' }],
      spoiled: 'Molli o con odore di rancido.',
    },
    idee: {
      pairsWith: ['cioccolato', 'burro', 'latte', 'mascarpone'],
      dishes: ['Salame di cioccolato', 'Base per cheesecake'],
      substitutes: [{ use: 'savoiardi, più leggeri' }],
    },
    nutrition: {
      kcal: 430,
      protein: 7,
      carbs: 75,
      fat: 10,
      fiber: 3,
      portion: '30 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'pesto',
    name: 'Pesto alla genovese',
    emoji: '🌿',
    category: 'dispensa',
    description: 'Basilico, pinoli, formaggio, aglio e olio pestati a crudo.',
    allergens: ['latte', 'frutta-a-guscio'],
    priceBand: 2,
    spesa: {
      choose: ['Quello del banco frigo è più vicino al fresco.', 'Basilico e olio d’oliva tra i primi ingredienti.'],
    },
    cucina: {
      methods: [{ name: 'A crudo sulla pasta, con acqua di cottura: non si scalda' }],
      dosePerPerson: '2 cucchiai (30 g)',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Coperto da un velo d’olio', lasts: '4-5 giorni da aperto' }],
      spoiled: 'Muffa o odore acido; se scurisce un po’ è solo ossidato.',
    },
    idee: {
      pairsWith: ['pasta', 'patate', 'fagiolini', 'pomodorini'],
      dishes: ['Pasta al pesto', 'Gnocchi al pesto', 'Crostini'],
      substitutes: [{ use: 'basilico, olio e parmigiano frullati' }],
    },
    nutrition: {
      kcal: 480,
      protein: 5,
      carbs: 6,
      fat: 48,
      fiber: 2,
      portion: '2 cucchiai, 30 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'maionese',
    name: 'Maionese',
    emoji: '🥚',
    category: 'dispensa',
    description: 'Salsa di uova e olio montati, con limone o aceto.',
    allergens: ['uova', 'senape'],
    priceBand: 1,
    spesa: { choose: ['Vasetto integro, uova da galline all’aperto se puoi.'] },
    cucina: { methods: [{ name: 'A crudo, in panini e ripieni' }], dosePerPerson: '1 cucchiaio' },
    conserva: {
      places: [
        { where: 'frigo', how: 'Chiusa, sempre in frigo da aperta', lasts: '1-2 mesi (fatta in casa: 1-2 giorni)' },
      ],
      spoiled: 'Odore acido, colore cambiato o muffa.',
    },
    idee: {
      pairsWith: ['tonno', 'uova', 'patate', 'pollo'],
      dishes: ['Onigiri tonno e maionese', 'Insalata russa'],
      substitutes: [{ use: 'yogurt greco con un filo d’olio' }],
    },
    nutrition: {
      kcal: 690,
      protein: 1.5,
      carbs: 2,
      fat: 75,
      fiber: 0,
      portion: '1 cucchiaio, 15 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'pomodori-secchi',
    name: 'Pomodori secchi',
    emoji: '🍅',
    category: 'dispensa',
    description:
      'Pomodori essiccati al sole o in forno, dal sapore concentrato e salato. Si trovano asciutti o sott’olio.',
    allergens: [],
    priceBand: 2,
    spesa: { choose: ['Morbidi e rosso scuro, non neri.', 'Asciutti: più leggeri di quelli sott’olio.'] },
    cucina: {
      methods: [
        { name: 'Ammollati in acqua tiepida, poi tritati', time: '10 min' },
        { name: 'In sughi, pesti e pane' },
      ],
      dosePerPerson: '3-4 pezzi, 15 g',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Asciutti, chiusi ermetici', lasts: '6-12 mesi' }],
      spoiled: 'Muffa, odore acido.',
    },
    idee: {
      pairsWith: ['noci', 'funghi', 'basilico', 'olive'],
      dishes: ['Ragù di funghi e noci', 'Pesto rosso'],
      substitutes: [{ use: 'concentrato di pomodoro, meno quantità' }],
    },
    nutrition: {
      kcal: 258,
      protein: 14,
      carbs: 44,
      fat: 3,
      fiber: 12,
      portion: '3 pezzi, 15 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'crema-di-nocciole',
    name: 'Crema di nocciole',
    emoji: '🌰',
    category: 'dispensa',
    description:
      'Crema spalmabile di nocciole e cacao (la Nutella è la più nota): molto dolce, quindi nei dolci si toglie zucchero.',
    allergens: ['frutta-a-guscio', 'latte', 'soia'],
    priceBand: 2,
    spesa: { choose: ['Più nocciole e meno zucchero in etichetta.'] },
    cucina: {
      methods: [{ name: 'A cucchiaiate nelle creme, appena scaldata' }],
      dosePerPerson: '1 cucchiaio, 15-20 g',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Chiusa, mai in frigo: indurisce', lasts: '2-3 mesi da aperta' }],
      spoiled: 'Odore di rancido.',
    },
    idee: {
      pairsWith: ['mascarpone', 'savoiardi', 'banane', 'pane'],
      dishes: ['Tiramisù alla Nutella', 'Crêpes'],
      substitutes: [{ use: 'cioccolato fuso con nocciole tritate' }],
    },
    nutrition: {
      kcal: 539,
      protein: 6.3,
      carbs: 57.5,
      fat: 30.9,
      fiber: 3.4,
      portion: '1 cucchiaio, 15 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'bevanda-vegetale',
    name: 'Bevanda vegetale',
    emoji: '🥛',
    category: 'dispensa',
    description:
      'Di avena, soia, mandorla o riso: sostituisce il latte ed è senza lattosio. Avena e soia sono le più adatte alle creme.',
    allergens: ['glutine', 'soia', 'frutta-a-guscio'],
    priceBand: 1,
    spesa: { choose: ['Senza zuccheri aggiunti.', 'Gli allergeni cambiano con il tipo: leggi l’etichetta.'] },
    cucina: {
      methods: [{ name: 'Al posto del latte in creme, besciamella e dolci' }],
      dosePerPerson: '1 bicchiere, 200 ml',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Chiusa, dopo l’apertura', lasts: '3-5 giorni' }],
      spoiled: 'Odore acido, grumi.',
    },
    idee: {
      pairsWith: ['caffè', 'cacao', 'avena'],
      dishes: ['Tiramisù al caffè senza lattosio', 'Porridge'],
      substitutes: [{ use: 'latte senza lattosio, se il sapore di latte piace' }],
    },
    nutrition: {
      kcal: 45,
      protein: 1.5,
      carbs: 6,
      fat: 1.6,
      fiber: 0.7,
      portion: '1 bicchiere, 200 ml',
      source: 'Valori medi (stima, da memoria)',
    },
  },
]
