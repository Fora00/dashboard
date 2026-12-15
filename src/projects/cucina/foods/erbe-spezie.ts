// Glossario: erbe e spezie (CU4, part B).
//
// Sources: no web lookup was done for this file. Written from memory of:
// - CREA (ex INRAN), Tabelle di composizione degli alimenti (alimentinutrizione.it) for the
//   common herbs, completed with the USDA FoodData Central values for spices CREA lists less
//   precisely; per 100 g of edible part, rounded. Carbs are the available ones (total minus
//   fiber), so that 4P + 4C + 9F + 2 fiber matches the kcal;
// - a portion of a dried spice is a pinch (about 1 g), of a fresh herb a small bunch (5-10 g):
//   the numbers per 100 g are for comparison only and say little about a real meal;
// - Il Cucchiaio d'Argento and Giallozafferano pages for use, doses and storage.
// Allergens: only the EU 14. None of these herbs is an allergen by itself; some spice blends
// (curry) may contain senape, sedano or glutine, so read the label.
import type { Food } from '../foods'

export const ERBE_SPEZIE: readonly Food[] = [
  {
    id: 'basilico',
    name: 'Basilico',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba aromatica estiva dal profumo dolce e pungente: il pesto, la caprese e il pomodoro non esistono senza. Si usa fresco e a crudo, il calore lo spegne.',
    varieties: [
      { name: 'Genovese', use: 'il classico a foglia larga: pesto, caprese, pomodoro' },
      { name: 'Greco (a palla)', use: 'foglie piccole, forte profumo: insalate e decorazione' },
      { name: 'Thai e limone', use: 'cucina asiatica e piatti freschi' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Foglie verdi, lucide e senza macchie, profumo intenso.',
        'In vaso con le radici dura di più che il mazzetto.',
      ],
      check: ['Foglie nere o molli: ha preso freddo o è vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Spezzato a mano o in chiffonade sul piatto finito' },
        { name: 'Pestato nel pesto', time: '10 min nel mortaio' },
        { name: 'A fine cottura nelle salse, mai bollito' },
      ],
      dosePerPerson: '5-8 foglie; per il pesto 50 g ogni 4 persone',
      waste: 'Gli steli grossi',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'In vaso al sole o a mazzetto in un bicchiere d’acqua, fuori frigo (il freddo lo annerisce)',
          lasts: '5-7 giorni',
        },
        { where: 'freezer', how: 'Pesto in vaschette; oppure foglie tritate con olio', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie nere, molli e viscide; odore di muffa.',
    },
    idee: {
      pairsWith: ['pomodori', 'mozzarella', 'olio', 'pinoli', 'aglio', 'zucchine', 'fragole'],
      dishes: [
        'Pesto genovese',
        'Insalata caprese',
        'Pizza margherita',
        'Pasta al pomodoro fresco',
        'Gelato al basilico',
      ],
      substitutes: [
        { use: 'Prezzemolo + un po’ di menta', ratio: '1 a 1' },
        { use: 'Origano (secco), poco', ratio: '1 cucchiaino per 6 foglie' },
      ],
    },
    nutrition: {
      kcal: 24,
      protein: 3.2,
      carbs: 1.1,
      fat: 0.6,
      fiber: 1.6,
      portion: 'una manciata, 5 g',
      source: 'CREA / USDA (foglie fresche)',
    },
    lessons: ['chiffonade', 'tritare-erbe-e-aglio'],
  },
  {
    id: 'prezzemolo',
    name: 'Prezzemolo',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'L’erba più usata della cucina italiana: fresco, pulito, leggermente amaro. Si mette nei soffritti, nelle salse, nei ripieni e a crudo sui piatti.',
    varieties: [
      { name: 'Comune (a foglia liscia)', use: 'il più aromatico: salse, soffritti, polpette' },
      { name: 'Riccio', use: 'più decorativo, meno profumato: guarnizioni' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Mazzetto verde brillante, foglie turgide e senza macchie gialle.'],
      check: ['Foglie ingiallite o viscide alla base: vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Tritato fine a crudo su pesce, carne, uova' },
        { name: 'Nel soffritto e nei ripieni', time: 'ultimi 2 min' },
        { name: 'Nella salsa verde e nel gremolata' },
      ],
      dosePerPerson: '1 cucchiaio tritato (5 g)',
      waste: 'I gambi duri si possono tritare nelle salse e nei brodi',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un bicchiere con un po’ d’acqua e un sacchetto sopra, o lavato e avvolto in carta',
          lasts: '1 settimana',
        },
        { where: 'freezer', how: 'Tritato in cubetti con acqua o olio', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie gialle, molli o scure; odore di muffa.',
    },
    idee: {
      pairsWith: ['aglio', 'limone', 'pesce', 'patate', 'uova', 'olio'],
      dishes: ['Salsa verde', 'Gremolata', 'Aglio e prezzemolo sul pesce', 'Tabbouleh', 'Polpette'],
      substitutes: [
        { use: 'Cerfoglio o coriandolo', ratio: '1 a 1' },
        { use: 'Basilico (cambia gusto)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 36,
      protein: 3.4,
      carbs: 2.6,
      fat: 0.8,
      fiber: 3.3,
      portion: '1 cucchiaio tritato, 5 g',
      source: 'CREA (prezzemolo fresco)',
    },
    lessons: ['tritare-erbe-e-aglio'],
  },
  {
    id: 'rosmarino',
    name: 'Rosmarino',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Arbusto mediterraneo dagli aghi resinosi: forte e canforato, regge la lunga cottura. Il gusto degli arrosti, delle patate al forno e delle focacce.',
    priceBand: 1,
    spesa: {
      choose: ['Rametti verdi, aghi rigidi e profumati.', 'Meglio una piantina in vaso, dura per anni.'],
      check: ['Aghi che cadono o rametti secchi e bruni: vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'In rametti negli arrosti, da togliere a fine cottura', time: 'tutta la cottura' },
        { name: 'Tritato fine nelle focacce e negli impasti' },
        { name: 'Infuso nell’olio o nel burro', time: '5 min a fuoco basso' },
      ],
      dosePerPerson: '1 rametto per persona; tritato 1 cucchiaino',
      waste: 'I rametti legnosi si tolgono',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta umida nel cassetto', lasts: '1-2 settimane' },
        { where: 'dispensa', how: 'Essiccato in un barattolo di vetro, al buio', lasts: '1 anno' },
        { where: 'freezer', how: 'A rametti in un sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Aghi marroni e friabili senza profumo, muffa.',
    },
    idee: {
      pairsWith: ['patate', 'agnello', 'pollo', 'aglio', 'limone', 'focaccia', 'fagioli'],
      dishes: ['Patate al forno al rosmarino', 'Arrosto di maiale', 'Focaccia', 'Agnello al forno', 'Sale aromatico'],
      substitutes: [
        { use: 'Timo o salvia', ratio: '1 a 1' },
        { use: 'Rosmarino secco', ratio: '1 cucchiaino per un rametto' },
      ],
    },
    nutrition: {
      kcal: 125,
      protein: 3.3,
      carbs: 6.6,
      fat: 5.9,
      fiber: 14.1,
      portion: '1 rametto, 3 g',
      source: 'CREA / USDA (rosmarino fresco, valori approssimati)',
    },
    lessons: ['al-forno-e-arrosto', 'tritare-erbe-e-aglio'],
  },
  {
    id: 'salvia',
    name: 'Salvia',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba mediterranea dalle foglie grigio-verdi e vellutate, aromatica e leggermente amara: burro e salvia, saltimbocca, arrosti.',
    priceBand: 1,
    spesa: {
      choose: ['Foglie grigio-verdi, vellutate e senza macchie gialle.'],
      check: ['Foglie nere o secche e polverose: vecchie.'],
    },
    cucina: {
      methods: [
        { name: 'Soffritta in burro per i primi', time: '2 min' },
        { name: 'Nei saltimbocca e negli arrosti' },
        { name: 'In pastella e fritta', time: '1 min' },
      ],
      dosePerPerson: '3-4 foglie',
      waste: 'Il gambo',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta umida in un contenitore', lasts: '1 settimana' },
        { where: 'dispensa', how: 'Essiccata in un barattolo', lasts: '1 anno' },
        { where: 'freezer', how: 'Foglie in un sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie nere, molli e viscide.',
    },
    idee: {
      pairsWith: ['burro', 'vitello', 'prosciutto', 'zucca', 'fagioli', 'gnocchi'],
      dishes: ['Burro e salvia', 'Saltimbocca alla romana', 'Gnocchi alla salvia', 'Salvia fritta'],
      substitutes: [
        { use: 'Rosmarino (meno)', ratio: '1 rametto per 4 foglie' },
        { use: 'Maggiorana', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 78,
      protein: 3.7,
      carbs: 3,
      fat: 3.5,
      fiber: 8,
      portion: '3 foglie, 2 g',
      source: 'CREA / USDA (salvia fresca, valori approssimati)',
    },
  },
  {
    id: 'timo',
    name: 'Timo',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Piccola erba dai rametti sottili e dalle foglioline minuscole: profumo caldo e un po’ pungente, regge la cottura. Ottimo con pollo, funghi e verdure.',
    priceBand: 1,
    spesa: {
      choose: ['Rametti verdi con foglioline piccole e profumate.'],
      check: ['Rametti secchi o scuri: vecchi.'],
    },
    cucina: {
      methods: [
        { name: 'In rametti negli arrosti e nelle zuppe', time: 'tutta la cottura' },
        { name: 'Le foglie sgranate sulle verdure e sui funghi' },
        { name: 'Nei fondi e nei brodi (mazzetto aromatico)' },
      ],
      dosePerPerson: '1-2 rametti',
      waste: 'I rametti legnosi si tolgono',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta umida in un sacchetto', lasts: '1-2 settimane' },
        { where: 'dispensa', how: 'Essiccato in barattolo', lasts: '1 anno' },
        { where: 'freezer', how: 'A rametti in sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Foglioline nere o molli, odore di muffa.',
    },
    idee: {
      pairsWith: ['pollo', 'funghi', 'patate', 'limone', 'aglio', 'pomodori', 'formaggi'],
      dishes: ['Pollo al forno al timo', 'Funghi trifolati', 'Patate arrosto', 'Salsa al timo', 'Mazzetto aromatico'],
      substitutes: [
        { use: 'Maggiorana o origano', ratio: '1 a 1' },
        { use: 'Timo secco', ratio: '1 cucchiaino per 3 rametti' },
      ],
    },
    nutrition: {
      kcal: 105,
      protein: 5.6,
      carbs: 10.5,
      fat: 1.7,
      fiber: 14,
      portion: '1 rametto, 2 g',
      source: 'CREA / USDA (timo fresco, valori approssimati)',
    },
  },
  {
    id: 'origano',
    name: 'Origano',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba mediterranea dal profumo forte e caldo. Si usa quasi sempre secco: più aromatico del fresco. Sulla pizza, nel pomodoro e con le verdure.',
    priceBand: 1,
    spesa: {
      choose: [
        'Origano secco in rametti o in sfuso (siciliano, a mazzetto) più aromatico di quello in polvere.',
        'Barattolo o busta ben chiusi.',
      ],
      check: ['Se non profuma quando lo sfreghi tra le dita è vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Sbriciolato a mano sul pomodoro, sulla pizza' },
        { name: 'Nelle marinate e nei condimenti' },
        { name: 'Aggiunto a metà cottura nelle salse', time: '10-15 min' },
      ],
      dosePerPerson: '1/2 cucchiaino secco (0,5 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo ermetico di vetro, al buio e al fresco', lasts: '1 anno' }],
      spoiled: 'Perde profumo, sa di polvere; muffe se è umido.',
    },
    idee: {
      pairsWith: ['pomodori', 'mozzarella', 'olive', 'capperi', 'melanzane', 'feta', 'pizza'],
      dishes: ['Pizza margherita', 'Pomodori gratinati', 'Insalata greca', 'Pizzaiola', 'Pane all’origano'],
      substitutes: [
        { use: 'Maggiorana', ratio: '1 a 1' },
        { use: 'Timo', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 265,
      protein: 9,
      carbs: 26.5,
      fat: 4.3,
      fiber: 42.5,
      portion: 'un pizzico, 1 g',
      source: 'CREA / USDA (origano secco)',
    },
  },
  {
    id: 'menta',
    name: 'Menta',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba fresca dal profumo balsamico e dal gusto rinfrescante: per dolci, salse, zuppe e bevande. La romana (nepitella) è più dolce.',
    varieties: [
      { name: 'Romana (nepitella)', use: 'carciofi, funghi, zucchine' },
      { name: 'Piperita', use: 'bevande, tisane, dolci' },
      { name: 'Verde', use: 'salse, tè alla menta, insalate' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Foglie verdi e turgide, profumo fresco quando le strofini.'],
      check: ['Foglie scure o molli: vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo in insalate, salse, dolci' },
        { name: 'Soffritta con aglio nelle verdure (zucchine alla scapece)', time: '1-2 min' },
        { name: 'In infuso o sciroppo' },
      ],
      dosePerPerson: '4-6 foglie',
      waste: 'Gli steli',
    },
    conserva: {
      places: [
        { where: 'fuori', how: 'In vaso, in un bicchiere con acqua fuori frigo', lasts: '5-7 giorni' },
        { where: 'frigo', how: 'In carta umida in un sacchetto', lasts: '1 settimana' },
        { where: 'freezer', how: 'Tritata in cubetti di ghiaccio', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie nere, molli e viscide.',
    },
    idee: {
      pairsWith: ['piselli', 'fave', 'zucchine', 'cetrioli', 'yogurt', 'cioccolato', 'limone', 'agnello'],
      dishes: ['Zucchine alla scapece', 'Tzatziki', 'Piselli alla menta', 'Salsa di menta per l’agnello', 'Mojito'],
      substitutes: [
        { use: 'Basilico', ratio: '1 a 1' },
        { use: 'Prezzemolo con un goccio di limone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 40,
      protein: 3.3,
      carbs: 1.6,
      fat: 0.7,
      fiber: 6.8,
      portion: '5 foglie, 2 g',
      source: 'CREA / USDA (menta fresca)',
    },
    lessons: ['chiffonade'],
  },
  {
    id: 'alloro',
    name: 'Alloro',
    emoji: '🍃',
    category: 'erbe-spezie',
    description:
      'Foglie coriacee di un arbusto sempreverde: aroma caldo e leggermente amaro. Si usa quasi sempre a foglie intere, secche, e si toglie a fine cottura.',
    priceBand: 1,
    spesa: {
      choose: [
        'Foglie secche intere, verde oliva, non scurite né sbriciolate.',
        'O una piantina in vaso o in giardino: una foglia fresca vale 2 secche.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Nei brodi, nei fondi e nei bolliti', time: 'tutta la cottura' },
        { name: 'Negli arrosti e negli stufati' },
        { name: 'Nei ripieni di pesce e nelle marinate' },
      ],
      dosePerPerson: '1 foglia ogni 4 persone: troppo alloro amareggia',
      waste: 'La foglia non si mangia, si toglie prima di servire',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Secco in un barattolo di vetro ermetico, al buio', lasts: '1-2 anni' },
        { where: 'freezer', how: 'Fresco, in un sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie grigiastre, senza profumo, o con muffe.',
    },
    idee: {
      pairsWith: ['brodo', 'patate', 'carne', 'fagioli', 'pesce', 'sedano'],
      dishes: [
        'Brodo di carne',
        'Bollito',
        'Fagioli all’uccelletto',
        'Arrosto con alloro',
        'Spiedini di carne e alloro',
      ],
      substitutes: [
        { use: 'Timo', ratio: '1 rametto per foglia' },
        { use: 'Salvia', ratio: '2 foglie per 1 d’alloro' },
      ],
    },
    nutrition: {
      kcal: 313,
      protein: 7.6,
      carbs: 49,
      fat: 8.4,
      fiber: 26,
      portion: '1 foglia, 0,5 g',
      source: 'CREA / USDA (alloro secco)',
    },
    lessons: ['brodi-e-fondi'],
  },
  {
    id: 'erba-cipollina',
    name: 'Erba cipollina',
    emoji: '🌱',
    category: 'erbe-spezie',
    description:
      'Fili verdi sottili e cavi dal gusto di cipolla delicata. Si taglia a crudo con le forbici sui piatti freddi e sulle uova.',
    priceBand: 1,
    spesa: {
      choose: ['Mazzetto di fili verdi, lucidi e dritti, non molli.'],
      check: ['Punte gialle o viscide: vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'Tagliata fine con le forbici a crudo' },
        { name: 'Nelle salse fredde e nei formaggi spalmabili' },
        { name: 'Sulle uova strapazzate e sulle patate' },
      ],
      dosePerPerson: '1 cucchiaio tagliato (3 g)',
      waste: 'Le punte rovinate',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Avvolta in carta umida in un contenitore', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Tagliata a rondelle in un sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Fili molli, gialli e viscidi.',
    },
    idee: {
      pairsWith: ['uova', 'patate', 'salmone', 'yogurt', 'burro', 'ricotta', 'crescione'],
      dishes: [
        'Uova strapazzate con erba cipollina',
        'Burro alle erbe',
        'Salsa allo yogurt',
        'Patate novelle',
        'Tartare di salmone',
      ],
      substitutes: [
        { use: 'Cipollotto o porro (parte verde)', ratio: '1 a 1' },
        { use: 'Prezzemolo e un po’ d’aglio', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 30,
      protein: 3.3,
      carbs: 1.9,
      fat: 0.7,
      fiber: 2.5,
      portion: '1 cucchiaio, 3 g',
      source: 'CREA / USDA (erba cipollina fresca)',
    },
    lessons: ['tritare-erbe-e-aglio'],
  },
  {
    id: 'maggiorana',
    name: 'Maggiorana',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba dolce e delicata, parente dell’origano ma meno forte. Si aggiunge a fine cottura, secca o fresca.',
    priceBand: 1,
    spesa: {
      choose: ['Fresca in mazzetti con foglioline grigio-verdi, o secca in barattolo a foglie intere.'],
    },
    cucina: {
      methods: [
        { name: 'Nelle salse di pomodoro e di carne', time: 'ultimi 5 min' },
        { name: 'Sulle verdure grigliate e nelle frittate' },
        { name: 'Nei ripieni e nei ragù' },
      ],
      dosePerPerson: 'un pizzico, 1 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Secca in un barattolo ermetico, al buio', lasts: '1 anno' },
        { where: 'frigo', how: 'Fresca in carta umida', lasts: '1 settimana' },
      ],
      spoiled: 'Sapore di polvere e profumo perso.',
    },
    idee: {
      pairsWith: ['pomodori', 'funghi', 'patate', 'agnello', 'uova', 'ricotta'],
      dishes: ['Uova al tegamino', 'Ripieni di verdure', 'Funghi trifolati', 'Patate arrosto'],
      substitutes: [
        { use: 'Origano', ratio: '1 a 1, meno fresca' },
        { use: 'Timo', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 271,
      protein: 12.7,
      carbs: 20.3,
      fat: 7,
      fiber: 40.3,
      portion: 'un pizzico, 1 g',
      source: 'CREA / USDA (maggiorana secca)',
    },
  },
  {
    id: 'aneto',
    name: 'Aneto',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Erba dalle foglie piumose, dal profumo di anice e limone: tipica della cucina nordica e dell’Europa orientale. Perfetta con pesce e cetrioli.',
    priceBand: 2,
    spesa: {
      choose: ['Mazzetto verde brillante, foglie piumose e senza gialli.'],
    },
    cucina: {
      methods: [
        { name: 'Tritato fresco su pesce e salse' },
        { name: 'Nelle marinate (salmone gravlax)', time: '24-48 ore' },
        { name: 'Nei sottaceti e nelle zuppe fredde' },
      ],
      dosePerPerson: '1 cucchiaio tritato (3 g)',
      waste: 'I gambi duri',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta umida o in un bicchiere con acqua, coperto', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Tritato in sacchetti', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie flosce, gialle e viscide.',
    },
    idee: {
      pairsWith: ['salmone', 'cetrioli', 'yogurt', 'patate', 'uova', 'limone'],
      dishes: ['Salmone marinato', 'Salsa tzatziki', 'Patate novelle all’aneto', 'Zuppa di cetrioli'],
      substitutes: [
        { use: 'Finocchietto selvatico', ratio: '1 a 1' },
        { use: 'Prezzemolo + una punta di anice', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 43,
      protein: 3.5,
      carbs: 4.9,
      fat: 1.1,
      fiber: 2.1,
      portion: '1 cucchiaio, 3 g',
      source: 'CREA / USDA (aneto fresco)',
    },
  },
  {
    id: 'coriandolo',
    name: 'Coriandolo',
    emoji: '🌿',
    category: 'erbe-spezie',
    description:
      'Foglie fresche di sapore agrumato e deciso (a molti sa di sapone): base delle cucine messicana, indiana e asiatica. I semi sono una spezia diversa, dolce e agrumata.',
    priceBand: 2,
    spesa: {
      choose: ['Mazzetto con foglie verdi e senza macchie, anche con le radici.'],
    },
    cucina: {
      methods: [
        { name: 'Tritato fresco a fine cottura' },
        { name: 'Pestato nelle salse (chutney, guacamole)' },
        { name: 'I semi tostati e macinati nel curry', time: '1 min in padella asciutta' },
      ],
      dosePerPerson: '1 cucchiaio tritato (3 g)',
      waste: 'Le radici si usano in cucina thai',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un bicchiere con acqua, coperto da un sacchetto', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Tritato in cubetti d’olio', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie scure, molli e viscide.',
    },
    idee: {
      pairsWith: ['lime', 'avocado', 'peperoncino', 'pomodori', 'riso', 'pollo'],
      dishes: ['Guacamole', 'Salsa messicana', 'Chutney di coriandolo', 'Curry con coriandolo', 'Riso al lime'],
      substitutes: [
        { use: 'Prezzemolo + limone', ratio: '1 a 1' },
        { use: 'Basilico thai', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 23,
      protein: 2.1,
      carbs: 0.9,
      fat: 0.5,
      fiber: 2.8,
      portion: '1 cucchiaio, 3 g',
      source: 'CREA / USDA (coriandolo fresco)',
    },
  },
  {
    id: 'pepe',
    name: 'Pepe',
    emoji: '⚫',
    category: 'erbe-spezie',
    description:
      'Il frutto essiccato di una liana tropicale (Piper nigrum): nero, bianco, verde o rosa. Si macina al momento, perché l’aroma svanisce in fretta.',
    varieties: [
      { name: 'Nero', use: 'il più aromatico e piccante: carni, salse, cacio e pepe' },
      { name: 'Bianco', use: 'meno aromatico e più pungente: salse chiare, pesce' },
      { name: 'Verde (in salamoia)', use: 'salse per carne, patè' },
      { name: 'Rosa', use: 'in realtà un altro frutto: decorativo, dolce, per pesce' },
    ],
    priceBand: 2,
    spesa: {
      choose: ['Grani interi, da macinare con il macinino.', 'Barattolo con data lontana, aroma intenso.'],
      check: ['Il pepe già macinato perde profumo in mesi.'],
    },
    cucina: {
      methods: [
        { name: 'Macinato al momento su piatti finiti' },
        { name: 'Tostato in padella asciutta per la cacio e pepe', time: '1 min' },
        { name: 'In grani nei brodi e nelle marinate' },
      ],
      dosePerPerson: 'qualche giro di macinino (0,5 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In grani, in un barattolo ermetico, al buio', lasts: '2-3 anni (macinato 6 mesi)' },
      ],
      spoiled: 'Senza profumo, sapore di polvere, a volte con insetti.',
    },
    idee: {
      pairsWith: ['carne', 'pecorino', 'uova', 'fragole', 'pasta', 'formaggi'],
      dishes: ['Cacio e pepe', 'Bistecca al pepe verde', 'Tagliata', 'Fragole e pepe', 'Salsa al pepe'],
      substitutes: [
        { use: 'Pepe bianco', ratio: '1 a 1' },
        { use: 'Peperoncino, meno', ratio: '1 pizzico per 2 di pepe' },
      ],
    },
    nutrition: {
      kcal: 251,
      protein: 10.4,
      carbs: 38.7,
      fat: 3.3,
      fiber: 25.3,
      portion: 'un pizzico, 0,5 g',
      source: 'CREA / USDA (pepe nero)',
    },
  },
  {
    id: 'peperoncino',
    name: 'Peperoncino',
    emoji: '🌶️',
    category: 'erbe-spezie',
    description:
      'Frutto piccante dei Capsicum, fresco o essiccato, intero, a scaglie o in polvere. Il piccante viene dalla capsaicina, concentrata nei semi e nelle nervature.',
    varieties: [
      { name: 'Fresco', use: 'a rondelle, in olio e nelle salse' },
      { name: 'Secco intero', use: 'nel soffritto, lasciato intero per un piccante leggero' },
      { name: 'A scaglie o in polvere', use: 'sulla pizza, nella pasta, nelle marinate' },
      { name: 'Calabrese e habanero', use: 'molto piccanti: pochissimo' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Fresco: lucido, sodo e senza macchie.', 'Secco: colore rosso vivo, non scurito.'],
    },
    cucina: {
      methods: [
        { name: 'Nell’olio caldo del soffritto', time: '1-2 min' },
        { name: 'Tritato nelle salse' },
        { name: 'A scaglie sul piatto finito' },
      ],
      dosePerPerson: '1/4 di peperoncino fresco o un pizzico di scaglie',
      waste: 'Il picciolo; con i guanti per i piccantissimi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresco in un sacchetto di carta', lasts: '1-2 settimane' },
        { where: 'dispensa', how: 'Secco, in un barattolo, o intrecciato in ghirlanda', lasts: '1 anno' },
        { where: 'freezer', how: 'Fresco intero', lasts: '1 anno' },
      ],
      spoiled: 'Fresco molle e macchiato; secco con muffe.',
    },
    idee: {
      pairsWith: ['aglio', 'olio', 'pomodori', 'pasta', 'cioccolato', 'legumi'],
      dishes: [
        'Aglio, olio e peperoncino',
        'Arrabbiata',
        'Olio piccante',
        'Nduja e pasta',
        'Cioccolato al peperoncino',
      ],
      substitutes: [
        { use: 'Paprika piccante', ratio: '1 a 1' },
        { use: 'Pepe nero, meno piccante', ratio: '2 parti per 1' },
      ],
    },
    nutrition: {
      kcal: 318,
      protein: 12,
      carbs: 21.8,
      fat: 17,
      fiber: 34.8,
      portion: 'un pizzico, 1 g (secco)',
      source: 'CREA / USDA (peperoncino secco in polvere)',
    },
  },
  {
    id: 'noce-moscata',
    name: 'Noce moscata',
    emoji: '🌰',
    category: 'erbe-spezie',
    description:
      'Il seme di un albero tropicale, duro e ovale, da grattugiare fresco con una grattugia fine. Profumo caldo e dolce: besciamella, spinaci, ripieni, dolci.',
    priceBand: 2,
    spesa: {
      choose: [
        'Noce intera, dura e pesante, che profuma quando la graffi.',
        'Meglio intera che macinata: l’aroma dura molto di più.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Grattugiata fine sul piatto o nella salsa', time: 'a fine cottura' },
        { name: 'Nella besciamella e nei ripieni' },
        { name: 'Nei dolci e nel vin brulé' },
      ],
      dosePerPerson: 'una grattugiata, 0,3 g (in grande quantità è tossica)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Intera in un barattolo ermetico, al buio', lasts: '3-4 anni (macinata 6 mesi)' },
      ],
      spoiled: 'Perde profumo e sa di legno; muffe se umida.',
    },
    idee: {
      pairsWith: ['spinaci', 'besciamella', 'zucca', 'ricotta', 'patate', 'latte', 'mele'],
      dishes: ['Besciamella', 'Ravioli di ricotta e spinaci', 'Purè', 'Crema di zucca', 'Dolci di mele'],
      substitutes: [{ use: 'Macis o cannella', ratio: '1 a 1, a pizzichi' }],
    },
    nutrition: {
      kcal: 505,
      protein: 5.8,
      carbs: 28.2,
      fat: 36.3,
      fiber: 20.8,
      portion: 'una grattugiata, 0,3 g',
      source: 'CREA / USDA (noce moscata)',
    },
    lessons: ['roux-e-besciamella'],
  },
  {
    id: 'cannella',
    name: 'Cannella',
    emoji: '🟤',
    category: 'erbe-spezie',
    description:
      'La corteccia essiccata e arrotolata di un albero tropicale, in stecche o in polvere. Dolce e calda, nei dolci ma anche in piatti salati speziati.',
    varieties: [
      { name: 'Ceylon (vera)', use: 'più delicata e dolce: dolci, creme, tè' },
      {
        name: 'Cassia',
        use: 'più forte e piccante, a basso costo: in polvere, per i dolci e il curry; non troppa (cumarina)',
      },
    ],
    priceBand: 2,
    spesa: {
      choose: ['Stecche chiare e sottili (Ceylon), o in polvere dall’aroma forte.'],
    },
    cucina: {
      methods: [
        { name: 'In polvere negli impasti e nelle creme' },
        { name: 'In stecca in infusi, vin brulé, brasati', time: 'tutta la cottura' },
        { name: 'Sul cappuccino o sui dolci a cucchiaio' },
      ],
      dosePerPerson: '1/4 di cucchiaino (1 g)',
      waste: 'La stecca si toglie',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'In stecche in un barattolo ermetico, al buio',
          lasts: '2-3 anni (in polvere 1 anno)',
        },
      ],
      spoiled: 'Perde profumo e diventa insapore.',
    },
    idee: {
      pairsWith: ['mele', 'cioccolato', 'zucca', 'arance', 'caffè', 'agnello', 'riso'],
      dishes: ['Torta di mele', 'Vin brulé', 'Riso al latte', 'Strudel', 'Agnello speziato'],
      substitutes: [
        { use: 'Noce moscata', ratio: '1 a 1, poca' },
        { use: 'Chiodi di garofano', ratio: '1 a 3' },
      ],
    },
    nutrition: {
      kcal: 247,
      protein: 4,
      carbs: 27.5,
      fat: 1.2,
      fiber: 53.1,
      portion: 'un pizzico, 1 g',
      source: 'CREA / USDA (cannella)',
    },
  },
  {
    id: 'zafferano',
    name: 'Zafferano',
    emoji: '🟡',
    category: 'erbe-spezie',
    description:
      'Gli stimmi essiccati del fiore di Crocus sativus: la spezia più cara. Colora d’oro e dà un profumo unico, amarognolo e di miele.',
    varieties: [
      { name: 'Pistilli', use: 'più aromatici: vanno ammollati 15 min in acqua tiepida' },
      { name: 'In polvere', use: 'più pratico, ma spesso adulterato: fidati della marca' },
    ],
    priceBand: 3,
    spesa: {
      choose: ['Pistilli rossi interi, quasi senza stami gialli.', 'Evita le polveri troppo economiche: è curcuma.'],
    },
    cucina: {
      methods: [
        { name: 'Ammollato in brodo caldo e aggiunto ai risotti', time: 'ultimi 5 min' },
        { name: 'In salse per pesce e nei dolci' },
      ],
      dosePerPerson: '5-8 pistilli (0,05 g): 1 bustina ogni 4 persone',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo scuro ermetico, al buio', lasts: '2-3 anni' }],
      spoiled: 'Perde colore e profumo, sa di niente.',
    },
    idee: {
      pairsWith: ['riso', 'brodo', 'pesce', 'burro', 'limone', 'cipolle'],
      dishes: [
        'Risotto alla milanese',
        'Paella',
        'Salsa di zafferano per pesce',
        'Pane allo zafferano',
        'Gnocchi allo zafferano',
      ],
      substitutes: [{ use: 'Curcuma, per il colore ma non per il gusto', ratio: '1/4 di cucchiaino per bustina' }],
    },
    nutrition: {
      kcal: 310,
      protein: 11.4,
      carbs: 61.1,
      fat: 5.9,
      fiber: 3.9,
      portion: 'una bustina, 0,125 g',
      source: 'CREA / USDA (zafferano)',
    },
  },
  {
    id: 'paprika',
    name: 'Paprika',
    emoji: '🌶️',
    category: 'erbe-spezie',
    description:
      'Polvere di peperoni rossi essiccati, dolce o piccante, anche affumicata. Colora i piatti di rosso e dà dolcezza: gulasch, paella e carni.',
    varieties: [
      { name: 'Dolce', use: 'colore e sapore morbido: gulasch, uova, patate' },
      { name: 'Piccante', use: 'un tocco di calore: salse, carni' },
      { name: 'Affumicata', use: 'aroma di fuoco: paella, ceci, carne, uova' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Rosso vivo e profumata.', 'Barattolo ben chiuso e con data lontana.'],
    },
    cucina: {
      methods: [
        { name: 'Nell’olio caldo del soffritto, fuori dal fuoco per non bruciarla', time: '30 secondi' },
        { name: 'Sui piatti finiti per il colore' },
      ],
      dosePerPerson: '1/2 cucchiaino (1-2 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo ermetico, al buio e al fresco', lasts: '1 anno' }],
      spoiled: 'Perde colore (marrone) e profumo.',
    },
    idee: {
      pairsWith: ['patate', 'pollo', 'uova', 'ceci', 'cipolle', 'carne di maiale', 'pomodori'],
      dishes: ['Gulasch', 'Patate alla paprika', 'Paella', 'Hummus', 'Pollo alla paprika'],
      substitutes: [{ use: 'Peperoncino in polvere, meno', ratio: '1 a 4' }],
    },
    nutrition: {
      kcal: 282,
      protein: 14,
      carbs: 19.1,
      fat: 13,
      fiber: 34.9,
      portion: '1 cucchiaino, 2 g',
      source: 'CREA / USDA (paprika)',
    },
  },
  {
    id: 'curry',
    name: 'Curry in polvere',
    emoji: '🟠',
    category: 'erbe-spezie',
    description:
      'Miscela di spezie indiane (curcuma, coriandolo, cumino, zenzero, pepe, peperoncino, fieno greco…): non è una spezia sola. Ogni marca ha la sua ricetta.',
    allergens: ['senape'],
    priceBand: 1,
    spesa: {
      choose: [
        'Colore giallo-arancio intenso, profumo caldo.',
        'Controlla la lista ingredienti: può contenere senape, sedano o glutine.',
      ],
      check: ['Miscele con sale o zucchero aggiunti: leggi l’etichetta.'],
    },
    cucina: {
      methods: [
        { name: 'Tostato in olio per 30 secondi all’inizio della cottura' },
        { name: 'Nelle zuppe, nei riso e nei piatti di legumi' },
      ],
      dosePerPerson: '1 cucchiaino (2 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'In un barattolo ermetico, al buio', lasts: '1 anno' }],
      spoiled: 'Perde profumo e colore, sa di polvere.',
    },
    idee: {
      pairsWith: ['pollo', 'riso', 'lenticchie', 'cavolfiore', 'cocco', 'yogurt', 'banane'],
      dishes: [
        'Pollo al curry',
        'Zuppa di lenticchie al curry',
        'Cavolfiore speziato',
        'Riso al curry',
        'Maionese al curry',
      ],
      substitutes: [{ use: 'Garam masala + un pizzico di curcuma', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 325,
      protein: 14.3,
      carbs: 2.6,
      fat: 14,
      fiber: 53.2,
      portion: '1 cucchiaino, 2 g',
      source: 'CREA / USDA (curry in polvere, la composizione varia per marca)',
    },
  },
  {
    id: 'cumino',
    name: 'Cumino',
    emoji: '🟤',
    category: 'erbe-spezie',
    description:
      'Semi di una pianta della famiglia del prezzemolo, dal profumo caldo e terroso. Base delle cucine mediorientale, indiana e messicana.',
    priceBand: 1,
    spesa: {
      choose: ['In semi (si macinano al momento) o in polvere; profumo intenso.'],
    },
    cucina: {
      methods: [
        { name: 'Tostato in padella asciutta, poi macinato', time: '1 min' },
        { name: 'Nell’olio caldo, all’inizio di cotture di legumi e carni' },
      ],
      dosePerPerson: '1/2 cucchiaino (1 g)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In semi, in un barattolo ermetico, al buio', lasts: '2 anni (in polvere 1 anno)' },
      ],
      spoiled: 'Perde profumo, sa di polvere.',
    },
    idee: {
      pairsWith: ['ceci', 'carote', 'agnello', 'riso', 'yogurt', 'cavolo', 'patate'],
      dishes: ['Hummus', 'Falafel', 'Carote al cumino', 'Chili', 'Cous cous speziato'],
      substitutes: [
        { use: 'Semi di coriandolo + un pizzico di paprika', ratio: '1 a 1' },
        { use: 'Cumino nero', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 375,
      protein: 17.8,
      carbs: 33.7,
      fat: 22.3,
      fiber: 10.5,
      portion: '1/2 cucchiaino, 1 g',
      source: 'CREA / USDA (cumino)',
    },
  },
  {
    id: 'chiodi-di-garofano',
    name: 'Chiodi di garofano',
    emoji: '🟫',
    category: 'erbe-spezie',
    description:
      'I boccioli essiccati di un albero tropicale: piccoli chiodi scuri dal profumo intenso e piccante. Bastano pochi, perché dominano.',
    priceBand: 2,
    spesa: {
      choose: ['Chiodi interi, scuri e oleosi, con il bocciolo ancora integro.'],
    },
    cucina: {
      methods: [
        { name: 'Piantati in una cipolla nei brodi e nei bolliti', time: 'tutta la cottura' },
        { name: 'Nel vin brulé e nei dolci speziati' },
        { name: 'Nei brasati e nelle marinate' },
      ],
      dosePerPerson: '1-2 chiodi per persona',
      waste: 'Si tolgono prima di servire',
    },
    conserva: {
      places: [{ where: 'dispensa', how: 'Interi in un barattolo ermetico, al buio', lasts: '2-3 anni' }],
      spoiled: 'Perdono l’olio e il profumo, diventano secchi e sbiaditi.',
    },
    idee: {
      pairsWith: ['cipolle', 'cannella', 'mele', 'vino rosso', 'arance', 'agnello', 'brodo'],
      dishes: ['Vin brulé', 'Brodo di carne con cipolla e chiodi', 'Mele cotte', 'Brasato', 'Pan di zenzero'],
      substitutes: [{ use: 'Pimento o cannella', ratio: '1 chiodo = 1 pizzico' }],
    },
    nutrition: {
      kcal: 274,
      protein: 6,
      carbs: 27,
      fat: 13,
      fiber: 33.9,
      portion: '2 chiodi, 0,4 g',
      source: 'CREA / USDA (chiodi di garofano)',
    },
    lessons: ['brodi-e-fondi', 'brasare'],
  },
  {
    id: 'zenzero',
    name: 'Zenzero',
    emoji: '🫚',
    category: 'erbe-spezie',
    description:
      'Radice (rizoma) dal sapore piccante e agrumato: fresca nei piatti asiatici e nelle tisane, in polvere nei dolci speziati.',
    varieties: [
      { name: 'Fresco', use: 'grattugiato nei soffritti, nei brodi, nelle tisane' },
      { name: 'In polvere', use: 'dolci, pan di zenzero, miscele di spezie' },
      { name: 'Candito', use: 'dolci e da sgranocchiare' },
    ],
    priceBand: 2,
    spesa: {
      choose: ['Radice soda, a buccia liscia e lucida, senza grinze.'],
      check: ['Radice molle o con macchie scure: vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'Grattugiato fresco nel soffritto o nelle salse', time: 'primi 2 min' },
        { name: 'A fette in infuso con limone', time: '10 min' },
        { name: 'Sbucciato con il cucchiaino, a bastoncini' },
      ],
      dosePerPerson: '1 cucchiaino grattugiato (5 g)',
      waste: 'La buccia sottile (si può anche lasciare, ben lavata)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intero in un sacchetto, nel cassetto', lasts: '3 settimane' },
        { where: 'freezer', how: 'Intero, si grattugia ancora congelato', lasts: '6 mesi' },
      ],
      spoiled: 'Radice molle, muffe o odore di fermentato.',
    },
    idee: {
      pairsWith: ['carote', 'limone', 'miele', 'pollo', 'aglio', 'cocco', 'zucca'],
      dishes: [
        'Tisana zenzero e limone',
        'Carote e zenzero',
        'Pollo saltato con zenzero',
        'Zuppa di zucca',
        'Pan di zenzero',
      ],
      substitutes: [
        { use: 'Zenzero in polvere', ratio: '1/4 di cucchiaino per 1 cucchiaino fresco' },
        { use: 'Galanga', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 80,
      protein: 1.8,
      carbs: 15.8,
      fat: 0.8,
      fiber: 2,
      portion: '1 cucchiaino grattugiato, 5 g',
      source: 'CREA / USDA (zenzero fresco)',
    },
  },
]
