// Glossario: verdura (CU3). One entry per vegetable product of seasonal.ts (`seasonalName`).
//
// Sources: no web lookup was done for this file. The content is general Italian kitchen knowledge,
// written from what these references say and cross-checked against them from memory:
// - CREA (ex INRAN), Tabelle di composizione degli alimenti (edible part, waste) and the
//   "Linee guida per una sana alimentazione" (portions: about 200 g of vegetables per meal);
// - Il Cucchiaio d'Argento and Giallozafferano "come conservare" / "come cuocere" pages;
// - Slow Food and Visit Trentino pages for the local products (Broccolo di Torbole, asparago di
//   Zambana, Val di Gresta vegetables, crauti);
// - Ministero della Salute, "Conservazione degli alimenti in casa" (fridge 0-4 C, freezer -18 C).
// Times and doses are practical averages, not recipes. Allergens: only the EU 14 (celery and
// celeriac carry the "sedano" allergen).
// Nutrition (CU5): per 100 g of raw edible part. NOT looked up line by line: the values were written
// from memory of the CREA tables (Tabelle di composizione degli alimenti) and USDA FoodData Central,
// rounded, and checked only for internal consistency (kcal vs macros, see foods.test.ts). Entries
// marked source 'stima (...)' are not in CREA or are less certain. Re-check against CREA before relying
// on a number for a diet.
import type { Food } from '../foods'

export const VERDURA: readonly Food[] = [
  {
    id: 'asparagi',
    name: 'Asparagi',
    emoji: '🌿',
    category: 'verdura',
    seasonalName: 'Asparagi',
    description:
      'Turioni primaverili: bianchi (più delicati, sotto terra) o verdi. In Trentino l’asparago bianco di Zambana è un presidio Slow Food.',
    varieties: [
      { name: 'Bianco (Zambana)', use: 'delicato e dolce: lessato con uova, risotti, al forno' },
      { name: 'Verde', use: 'più saporito, non va sbucciato tutto: padella, griglia, frittate' },
      { name: 'Selvatico', use: 'sottile e amarognolo: frittate, risotti' },
    ],
    priceBand: 3,
    nutrition: { kcal: 24, protein: 3.6, carbs: 2, fat: 0.2, fiber: 1.4, portion: '6 asparagi, 150 g', source: 'CREA' },
    spesa: {
      choose: [
        'Punte chiuse e compatte, gambo sodo, liscio e lucido.',
        'Taglio alla base fresco, non secco o legnoso.',
      ],
      check: ['Punte molli o aperte = vecchi.', 'Gambo grinzoso o molto fibroso alla base.'],
    },
    cucina: {
      methods: [
        { name: 'Lessati in piedi (punte fuori dall’acqua)', time: '8-12 min' },
        { name: 'In padella con burro o olio', time: '6-8 min' },
        { name: 'Al forno con olio', time: '10-15 min a 200 °C' },
        { name: 'Alla griglia (verdi)', time: '4-6 min' },
      ],
      dosePerPerson: '250-300 g (6-8 gambi grossi)',
      waste: 'Circa 30-40% (la base legnosa si spezza a mano; il bianco si pela)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In piedi in un vaso con 2 cm d’acqua, avvolti in un panno umido; oppure in un sacchetto nel cassetto',
          lasts: '2-3 giorni',
        },
        { where: 'freezer', how: 'Sbollentati 2 min, raffreddati e asciugati', lasts: '8-10 mesi' },
      ],
      spoiled: 'Punte molli e scure, gambo flaccido, odore forte e viscido.',
    },
    idee: {
      pairsWith: ['uova', 'burro', 'parmigiano', 'limone', 'prosciutto', 'pasta fresca'],
      dishes: [
        'Asparagi con uova sode',
        'Risotto agli asparagi',
        'Pasta con asparagi',
        'Frittata',
        'Crema di asparagi',
      ],
      substitutes: [{ use: 'broccoli o fagiolini', ratio: '1 a 1' }],
    },
  },
  {
    id: 'aglio-orsino',
    name: 'Aglio orsino',
    emoji: '🌿',
    category: 'verdura',
    seasonalName: 'Aglio orsino',
    description:
      'Erba selvatica di sottobosco, di aprile e maggio: foglie larghe con sapore di aglio delicato. Si raccoglie con cautela: si confonde con piante velenose.',
    priceBand: 2,
    nutrition: {
      kcal: 30,
      protein: 2.8,
      carbs: 3.5,
      fat: 0.5,
      fiber: 2,
      portion: 'un mazzetto, 30 g',
      source: 'stima (non in CREA)',
    },
    spesa: {
      choose: [
        'Foglie verdi, lucide e croccanti, profumo netto di aglio.',
        'Compralo da chi lo vende, a meno che tu non sia certo di cosa raccogli.',
      ],
      check: [
        'Attenzione: somiglia al mughetto e al colchico, velenosi. Se raccogli, riconosci l’odore di aglio dalle foglie strofinate.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Crudo in pesto con olio e noci o pinoli' },
        { name: 'Tagliato fine in frittate e creme', time: 'ultimi 2 min' },
        { name: 'In padella come gli spinaci', time: '3-4 min' },
        { name: 'Nei ripieni di ravioli o canederli' },
      ],
      dosePerPerson: '50-80 g (come aroma) o 150 g (come verdura)',
      waste: 'Quasi nessuno, si tolgono i gambi duri',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Avvolto in un panno umido o in un sacchetto aperto', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Pesto o foglie tritate in vaschette', lasts: '6-8 mesi' },
      ],
      spoiled: 'Foglie gialle, molli e viscide, odore sgradevole.',
    },
    idee: {
      pairsWith: ['uova', 'ricotta', 'patate', 'pasta', 'noci', 'formaggio'],
      dishes: ['Pesto di aglio orsino', 'Gnocchi o canederli con aglio orsino', 'Frittata', 'Burro all’aglio orsino'],
      substitutes: [{ use: 'aglio fresco con prezzemolo', ratio: '1 spicchio per 30 g di foglie' }],
    },
  },
  {
    id: 'tarassaco',
    name: 'Tarassaco',
    emoji: '🌼',
    category: 'verdura',
    seasonalName: 'Tarassaco',
    description:
      'Il dente di leone, raccolto giovane in primavera: foglie amarognole da insalata o da cuocere. Si può raccogliere nei prati lontani da strade e trattamenti.',
    priceBand: 1,
    nutrition: {
      kcal: 33,
      protein: 2.7,
      carbs: 5,
      fat: 0.7,
      fiber: 3.5,
      portion: 'un piatto, 100 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Foglie piccole, tenere e verdi, con il fiore ancora chiuso.'],
      check: [
        'Foglie grandi e fibrose sono troppo amare.',
        'Se raccogli da te, evita strade, campi trattati e luoghi di passeggio dei cani.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Crudo in insalata (foglie giovani, con uova e pancetta)' },
        { name: 'Lessato', time: '5-8 min' },
        { name: 'Ripassato in padella con aglio e olio', time: '5 min' },
        { name: 'Nei ripieni e nelle frittate' },
      ],
      dosePerPerson: '150-200 g',
      rawToCooked: 'Cala di circa metà in cottura',
      waste: 'Circa 10-15% (radici, foglie rovinate)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Lavato, asciugato e avvolto in carta in un sacchetto', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Sbollentato, strizzato', lasts: '8-10 mesi' },
      ],
      spoiled: 'Foglie gialle, viscide e molli.',
    },
    idee: {
      pairsWith: ['uova', 'pancetta', 'patate', 'aceto', 'aglio'],
      dishes: ['Insalata di tarassaco con uova e speck', 'Gnocchi con tarassaco', 'Frittata', 'Tarassaco ripassato'],
      substitutes: [{ use: 'cicoria o spinaci', ratio: '1 a 1' }],
    },
  },
  {
    id: 'rabarbaro',
    name: 'Rabarbaro',
    emoji: '🌿',
    category: 'verdura',
    seasonalName: 'Rabarbaro',
    description:
      'Si mangiano solo i gambi, acidi e rosati, di solito cotti con zucchero. Le foglie sono tossiche: vanno scartate.',
    priceBand: 2,
    nutrition: {
      kcal: 21,
      protein: 0.9,
      carbs: 3.7,
      fat: 0.2,
      fiber: 1.8,
      portion: '100 g di gambi',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Gambi sodi, lucidi e croccanti, rosa o rosso.'],
      check: ['Evita gambi flosci o molto fibrosi.', 'Le foglie (se presenti) non si mangiano mai.'],
    },
    cucina: {
      methods: [
        { name: 'Composta con zucchero e arancia', time: '10-15 min' },
        { name: 'Crostata e crumble', time: '35-40 min a 180 °C' },
        { name: 'Marmellata', time: '25 min' },
        { name: 'Sciroppo o salsa per carni', time: '15 min' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 15-20% (foglie e base; i gambi grandi si sfilano)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Gambi avvolti in un panno umido nel cassetto', lasts: '1 settimana' },
        { where: 'freezer', how: 'A pezzi, crudo su un vassoio', lasts: '10-12 mesi' },
      ],
      spoiled: 'Gambi molli e viscidi, odore sgradevole.',
    },
    idee: {
      pairsWith: ['fragole', 'zenzero', 'arancia', 'vaniglia', 'yogurt', 'panna'],
      dishes: ['Crumble di rabarbaro e fragole', 'Crostata', 'Composta', 'Salsa per l’anatra'],
      substitutes: [{ use: 'mele acide con un po’ di limone', ratio: '1 a 1, cotte' }],
    },
  },
  {
    id: 'spinaci',
    name: 'Spinaci',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Spinaci',
    description:
      'Foglie verdi tenere, da mangiare crude giovani o cotte. Calano molto in cottura. Primavera e autunno in montagna.',
    priceBand: 1,
    nutrition: {
      kcal: 35,
      protein: 3.4,
      carbs: 2.9,
      fat: 0.7,
      fiber: 1.9,
      portion: '1 piatto, 200 g',
      source: 'CREA: Spinaci, crudi',
    },
    lessons: ['chiffonade', 'sbianchire'],
    spesa: {
      choose: [
        'Foglie verde scuro, croccanti e senza macchie; in mazzo meglio ancora.',
        'Per l’insalata: baby spinaci, più teneri.',
      ],
      check: ['Foglie gialle, viscide o con un odore dolciastro = vecchie.', 'Gambi duri nelle foglie grandi.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi in insalata (giovani)' },
        { name: 'Appassiti in padella con olio e aglio, con l’acqua rimasta sulle foglie', time: '3-4 min' },
        { name: 'Lessati o a vapore', time: '3-5 min' },
        { name: 'In ripieni, crespelle, crema e frittate' },
      ],
      dosePerPerson: '200-250 g da crudi',
      rawToCooked: 'Cala di circa 5 a 1: 500 g crudi danno 100-150 g cotti',
      waste: 'Circa 20% (radici e gambi duri)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Non lavati, in un sacchetto con carta assorbente; lavali prima dell’uso',
          lasts: '3-5 giorni',
        },
        { where: 'freezer', how: 'Sbollentati, strizzati bene e porzionati', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie gialle, viscide e scure; odore acido.',
    },
    idee: {
      pairsWith: ['ricotta', 'uova', 'noce moscata', 'parmigiano', 'pasta', 'patate'],
      dishes: ['Ravioli di ricotta e spinaci', 'Crema di spinaci', 'Frittata', 'Gnocchi verdi', 'Spinaci e uova'],
      substitutes: [{ use: 'bietole (coste)', ratio: '1 a 1' }],
    },
  },
  {
    id: 'ravanelli',
    name: 'Ravanelli',
    emoji: '🌱',
    category: 'verdura',
    seasonalName: 'Ravanelli',
    description:
      'Piccole radici piccanti e croccanti, rosse o rosa. Si mangiano crude, ma anche cotte. Le foglie sono commestibili.',
    priceBand: 1,
    nutrition: { kcal: 11, protein: 1, carbs: 1.4, fat: 0.1, fiber: 1.4, portion: '6 ravanelli, 80 g', source: 'CREA' },
    spesa: {
      choose: ['Sodi, lisci, colore vivace, con foglie fresche.'],
      check: ['Molli o spugnosi = vecchi.', 'Crepe e foglie gialle.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi a fette in insalata' },
        { name: 'Con burro e sale', time: '5 min' },
        { name: 'Saltati in padella', time: '3-5 min' },
        { name: 'Sotto aceto (veloce)' },
      ],
      dosePerPerson: '80-100 g',
      waste: 'Circa 20% (foglie e radichetta)',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Foglie staccate, in un sacchetto o in acqua fredda', lasts: '5-7 giorni' }],
      spoiled: 'Molli e grinzosi, con crepe e odore sgradevole.',
    },
    idee: {
      pairsWith: ['burro', 'pane', 'sale', 'yogurt', 'formaggi freschi', 'cetrioli'],
      dishes: ['Ravanelli, burro e pane', 'Insalata mista', 'Tartine con formaggio fresco', 'Salsa tzatziki'],
    },
  },
  {
    id: 'lattuga',
    name: 'Lattuga',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Lattuga',
    description: 'Insalata di cespo: croccante o tenera secondo il tipo. Si mangia cruda, ma anche cotta o grigliata.',
    varieties: [
      { name: 'Lattuga a cappuccio / burro', use: 'tenere e dolci: insalate, tartine' },
      { name: 'Romana', use: 'croccante: insalata Caesar, ripieni' },
      { name: 'Gentile / Lollo', use: 'foglie ricce: insalate miste' },
      { name: 'Iceberg', use: 'croccante e neutra: hamburger, wrap' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 22,
      protein: 1.8,
      carbs: 2.2,
      fat: 0.4,
      fiber: 1.5,
      portion: '1 piatto, 80 g',
      source: 'CREA: Lattuga, fresca',
    },
    spesa: {
      choose: ['Cespi pesanti, foglie sode e brillanti.'],
      check: ['Foglie gialle, bagnate o avvizzite.', 'Taglio del torsolo bruno = vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda in insalata' },
        { name: 'Grigliata a metà (romana)', time: '2-3 min per lato' },
        { name: 'Stufata con piselli', time: '10-15 min' },
        { name: 'Foglie come involucro' },
      ],
      dosePerPerson: '80-100 g di foglie (circa un cespo ogni 3-4)',
      waste: 'Circa 20-30% (foglie esterne e torsolo)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Foglie lavate e asciugate bene, in un contenitore con carta assorbente',
          lasts: '4-6 giorni',
        },
      ],
      spoiled: 'Foglie gialle, scure e viscide, odore sgradevole.',
    },
    idee: {
      pairsWith: ['olio e limone', 'uova', 'tonno', 'pollo', 'pomodori', 'formaggi'],
      dishes: ['Insalata mista', 'Insalata Caesar', 'Lattuga e piselli stufati', 'Wrap'],
      substitutes: [{ use: 'valerianella o rucola', ratio: '1 a 1' }],
    },
  },
  {
    id: 'rucola',
    name: 'Rucola',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Rucola',
    description: 'Foglie piccanti e amarognole, da mangiare crude. Si aggiunge a fine cottura su pizze, carni e pasta.',
    varieties: [
      { name: 'Rucola coltivata', use: 'delicata: insalate, pizze' },
      { name: 'Rucola selvatica', use: 'più piccante: carni, formaggi' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 28,
      protein: 2.6,
      carbs: 3.7,
      fat: 0.7,
      fiber: 1.6,
      portion: 'una manciata, 30 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Foglie verde scuro, sode, senza macchie.'],
      check: ['Foglie gialle o bagnate: marciscono presto.', 'Gambi molli.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda in insalata' },
        { name: 'A fine cottura su pizza, bistecca, pasta' },
        { name: 'In pesto con noci o pinoli' },
        { name: 'Ripassata in padella', time: '1 min' },
      ],
      dosePerPerson: '40-60 g',
      waste: 'Circa 10% (gambi grossi)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella sua vaschetta con carta assorbente, o in un contenitore ventilato; non lavarla prima',
          lasts: '2-4 giorni',
        },
        { where: 'freezer', how: 'Solo come pesto', lasts: '6 mesi' },
      ],
      spoiled: 'Foglie gialle, scure e viscide.',
    },
    idee: {
      pairsWith: ['parmigiano', 'pomodorini', 'bresaola', 'noci', 'tagliata di manzo', 'pere'],
      dishes: [
        'Tagliata con rucola e grana',
        'Pizza con rucola e crudo',
        'Insalata con pere e noci',
        'Pesto di rucola',
      ],
      substitutes: [{ use: 'valerianella o spinaci baby', ratio: '1 a 1' }],
    },
  },
  {
    id: 'fave',
    name: 'Fave',
    emoji: '🫛',
    category: 'verdura',
    seasonalName: 'Fave',
    description:
      'Legume fresco primaverile, in baccello. Si sgrana e, se grandi, si toglie la pellicola. Chi soffre di favismo deve evitarle del tutto.',
    priceBand: 2,
    nutrition: { kcal: 54, protein: 5.4, carbs: 7, fat: 0.4, fiber: 4, portion: 'un piatto, 150 g', source: 'CREA' },
    spesa: {
      choose: ['Baccelli verdi, sodi e lucidi, che si sentono pieni.', 'I semi piccoli sono più teneri e dolci.'],
      check: ['Baccelli gialli, secchi o macchiati.', 'Semi grossi e con occhio scuro = duri.'],
    },
    cucina: {
      methods: [
        { name: 'Crude (tenere), con pecorino' },
        { name: 'Sbollentate e sbucciate', time: '2-3 min' },
        { name: 'Stufate con cipolla e pancetta', time: '15-20 min' },
        { name: 'Purea o crema', time: '15 min' },
      ],
      dosePerPerson: '400-500 g con il baccello (100-150 g sgranate)',
      waste: 'Circa 70-75% (baccello e, se grandi, pellicola)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nei baccelli, in un sacchetto forato', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'Sgranate, sbollentate 2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Baccelli molli e scuri, semi con muffa, odore di fermentato.',
    },
    idee: {
      pairsWith: ['pecorino', 'pancetta', 'cipolla', 'menta', 'ricotta', 'pasta'],
      dishes: ['Fave e pecorino', 'Pasta con fave', 'Crema di fave', 'Frittata'],
      substitutes: [{ use: 'piselli', ratio: '1 a 1' }],
    },
  },
  {
    id: 'piselli',
    name: 'Piselli',
    emoji: '🫛',
    category: 'verdura',
    seasonalName: 'Piselli',
    description:
      'Semi dolci in baccello, di inizio estate in montagna. Freschi sono molto più dolci di quelli in scatola; i surgelati sono un’ottima alternativa.',
    priceBand: 2,
    nutrition: { kcal: 80, protein: 5.4, carbs: 9, fat: 0.5, fiber: 5, portion: 'un piatto, 150 g', source: 'CREA' },
    lessons: ['stufare'],
    spesa: {
      choose: ['Baccelli verde brillante, sodi e croccanti.', 'Semi piccoli: più dolci.'],
      check: ['Baccelli gialli o flosci.', 'Semi grandi e farinosi = vecchi.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi (molto freschi)' },
        { name: 'Lessati', time: '5-8 min' },
        { name: 'Stufati con cipolla e prosciutto', time: '15-20 min' },
        { name: 'Crema o purea', time: '10-15 min' },
      ],
      dosePerPerson: '300-400 g con il baccello (120-150 g sgranati)',
      waste: 'Circa 60-65% (baccello)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel baccello, in un sacchetto forato', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'Sgranati, sbollentati 1-2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Baccelli molli, semi con muffa, odore sgradevole.',
    },
    idee: {
      pairsWith: ['prosciutto', 'menta', 'cipolla', 'burro', 'riso', 'uova'],
      dishes: ['Risi e bisi', 'Pasta e piselli', 'Crema di piselli', 'Piselli al prosciutto'],
      substitutes: [{ use: 'piselli surgelati', ratio: '1 a 1 (basta una cottura più breve)' }],
    },
  },
  {
    id: 'bietole',
    name: 'Bietole',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Bietole',
    description:
      'Foglie verdi con coste bianche o colorate. Le foglie si usano come gli spinaci, le coste (se tenere) come un ortaggio a sé.',
    varieties: [
      { name: 'Bietola da coste', use: 'coste larghe: gratinate o in umido' },
      { name: 'Bietola da foglia', use: 'foglie tenere: ripieni, minestre, ripassate' },
      { name: 'Bietola arcobaleno', use: 'coste colorate: padella, decorazioni' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 19,
      protein: 1.9,
      carbs: 2.4,
      fat: 0.1,
      fiber: 1.6,
      portion: 'un piatto, 200 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Foglie lisce e brillanti, coste sode e lucide.'],
      check: ['Foglie gialle o flosce.', 'Coste fibrose o molto grosse e spugnose.'],
    },
    cucina: {
      methods: [
        { name: 'Lessate o a vapore', time: '8-10 min (coste), 3-5 min (foglie)' },
        { name: 'Ripassate in padella con olio e aglio', time: '5 min' },
        { name: 'Gratinate (coste)', time: '20 min a 200 °C' },
        { name: 'In ripieni, torte salate e minestre' },
      ],
      dosePerPerson: '250-300 g da crude',
      rawToCooked: 'Le foglie calano di circa 4 a 1, le coste meno',
      waste: 'Circa 20-30% (base, coste dure)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Non lavate, avvolte in un panno o in un sacchetto', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'Sbollentate 2-3 min e strizzate', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie viscide e gialle, coste molli, odore sgradevole.',
    },
    idee: {
      pairsWith: ['ricotta', 'uova', 'parmigiano', 'limone', 'patate', 'noce moscata'],
      dishes: ['Torta salata di bietole', 'Gnocchi verdi', 'Bietole ripassate', 'Minestrone', 'Canederli verdi'],
      substitutes: [{ use: 'spinaci', ratio: '1 a 1 (cuociono più in fretta)' }],
    },
  },
  {
    id: 'carote',
    name: 'Carote',
    emoji: '🥕',
    category: 'verdura',
    seasonalName: 'Carote',
    description:
      'Radice dolce e versatile, la base di soffritti, brodi, dolci e insalate. In Trentino ce ne sono di buone in Val di Gresta.',
    varieties: [
      { name: 'Arancione comune', use: 'tutto: soffritto, brodo, crude, cotte' },
      { name: 'Carote novelle (con foglie)', use: 'dolci e tenere: crude, al vapore' },
      { name: 'Viola, gialle, bianche', use: 'più croccanti e colorate: crude, arrosto' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 41,
      protein: 1.1,
      carbs: 7.6,
      fat: 0.2,
      fiber: 3.1,
      portion: '2 carote medie, 150 g',
      source: 'CREA: Carote, crude',
    },
    lessons: [
      'soffritto',
      'brodi-e-fondi',
      'brunoise',
      'dadolata-e-mirepoix',
      'julienne',
      'bastoncino',
      'rondelle-e-tagli-obliqui',
      'cottura-al-vapore',
    ],
    spesa: {
      choose: ['Sode, lisce, colore vivace; preferisci quelle con la terra (durano di più).'],
      check: ['Flosce, con peli e crepe = vecchie.', 'Colletto verde: va tagliato, è amaro.'],
    },
    cucina: {
      methods: [
        { name: 'Crude grattugiate o a bastoncini' },
        { name: 'Al vapore o lessate', time: '8-12 min' },
        { name: 'Al forno con olio', time: '25-30 min a 200 °C' },
        { name: 'Stufate in padella con burro', time: '15-20 min' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 10-15% (buccia e testa)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Senza foglie, in un sacchetto forato o avvolte in un panno umido',
          lasts: '2-3 settimane',
        },
        { where: 'cantina', how: 'In una cassetta con sabbia umida, al buio', lasts: '3-5 mesi' },
        { where: 'freezer', how: 'A rondelle, sbollentate 2-3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Molli e gommose, con macchie nere e umide, muffa bianca, odore sgradevole.',
    },
    idee: {
      pairsWith: ['cumino', 'arancia', 'zenzero', 'prezzemolo', 'miele', 'cipolla'],
      dishes: [
        'Torta di carote',
        'Carote glassate al burro',
        'Crema di carote',
        'Insalata di carote e arancia',
        'Soffritto',
      ],
      substitutes: [{ use: 'zucca o sedano rapa nelle creme', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cavolo-rapa',
    name: 'Cavolo rapa',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Cavolo rapa',
    description:
      'Il gambo rigonfio sopra la terra, dal gusto dolce e leggermente piccante di cavolo e rapa. Si mangia crudo o cotto.',
    priceBand: 1,
    nutrition: {
      kcal: 27,
      protein: 1.7,
      carbs: 4.7,
      fat: 0.1,
      fiber: 3.6,
      portion: '1 cavolo rapa piccolo, 150 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Palle di 6-8 cm, sode e senza crepe: più grosse diventano legnose.', 'Con foglie fresche.'],
      check: ['Troppo grosse e leggere = spugnose.', 'Buccia con crepe profonde o marcia.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo a fettine o julienne con limone' },
        { name: 'Lessato o al vapore', time: '10-15 min' },
        { name: 'Al forno a bastoncini', time: '25-30 min a 200 °C' },
        { name: 'In zuppa o stufato', time: '20 min' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 30% (buccia spessa)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Senza foglie, in un sacchetto forato', lasts: '2-3 settimane' },
        { where: 'freezer', how: 'A cubetti, sbollentato 3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Molle, legnoso e secco, o con muffa e odore forte.',
    },
    idee: {
      pairsWith: ['limone', 'burro', 'mele', 'speck', 'panna', 'noce moscata'],
      dishes: ['Insalata di cavolo rapa e mele', 'Crema di cavolo rapa', 'Fritto in pastella', 'Gratin'],
      substitutes: [{ use: 'sedano rapa o ravanello grande', ratio: '1 a 1' }],
    },
  },
  {
    id: 'zucchine',
    name: 'Zucchine',
    emoji: '🥒',
    category: 'verdura',
    seasonalName: 'Zucchine',
    description:
      'Ortaggio estivo delicato e acquoso, perfetto con tutto. Si cucina in fretta e si mangia anche crudo se è giovane.',
    varieties: [
      { name: 'Zucchina verde scuro (comune)', use: 'padella, forno, ripieni, frittate' },
      { name: 'Zucchina chiara (romanesca)', use: 'più dolce: fritta, in padella' },
      { name: 'Fiori di zucca', use: 'fritti, in frittate, ripieni' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 16,
      protein: 1.5,
      carbs: 1.7,
      fat: 0.1,
      fiber: 1.2,
      portion: '1 zucchina media, 200 g',
      source: 'CREA: Zucchine, crude',
    },
    lessons: ['brunoise', 'julienne', 'rondelle-e-tagli-obliqui', 'griglia-e-piastra'],
    spesa: {
      choose: ['Piccole-medie (15-20 cm), sode e lucide, con il picciolo fresco.'],
      check: ['Grosse e spugnose = piene di semi.', 'Macchie molli o buccia raggrinzita.'],
    },
    cucina: {
      methods: [
        { name: 'Crude a rondelle o a nastri' },
        { name: 'In padella a rondelle con aglio', time: '8-10 min' },
        { name: 'Grigliate', time: '3-4 min per lato' },
        { name: 'Al forno gratinate o ripiene', time: '25-30 min a 190 °C' },
      ],
      dosePerPerson: '200-250 g',
      rawToCooked: 'Perdono circa il 20% in cottura (acqua)',
      waste: 'Circa 10% (estremità)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intere, nel cassetto, non lavate', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Grigliate o saltate, a rondelle', lasts: '8-10 mesi (cruda diventa molle)' },
      ],
      spoiled: 'Buccia molle e rugosa, macchie umide, odore acido, interno viscido.',
    },
    idee: {
      pairsWith: ['menta', 'limone', 'basilico', 'parmigiano', 'uova', 'gamberi', 'pomodoro'],
      dishes: ['Pasta con zucchine', 'Frittata di zucchine', 'Zucchine ripiene', 'Zucchine trifolate', 'Torta salata'],
      substitutes: [{ use: 'zucchine tagliate sottili al posto della pasta, o melanzane', ratio: '1 a 1' }],
    },
  },
  {
    id: 'fagiolini',
    name: 'Fagiolini',
    emoji: '🫛',
    category: 'verdura',
    seasonalName: 'Fagiolini',
    description:
      'Baccelli verdi croccanti da mangiare interi. Da lessare al punto giusto: troppo cotti diventano grigi e molli.',
    varieties: [
      { name: 'Fagiolini verdi sottili (extrafini)', use: 'insalate, contorni veloci' },
      { name: 'Fagiolini piatti (cornetti)', use: 'stufati, minestre, in umido' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 24,
      protein: 2.1,
      carbs: 2.4,
      fat: 0.1,
      fiber: 2.9,
      portion: 'un piatto, 200 g',
      source: 'CREA: Fagiolini, freschi',
    },
    lessons: ['sbianchire'],
    spesa: {
      choose: ['Sottili, croccanti, si spezzano con uno “snap”.', 'Colore verde vivo, senza macchie.'],
      check: ['Flessibili e flosci = vecchi.', 'Semi molto sporgenti e fibre dure = troppo maturi.'],
    },
    cucina: {
      methods: [
        { name: 'Lessati in acqua salata, poi in acqua e ghiaccio', time: '6-8 min' },
        { name: 'A vapore', time: '8-10 min' },
        { name: 'Stufati con pomodoro', time: '25-30 min' },
        { name: 'Saltati in padella con aglio', time: '5 min dopo lessatura' },
      ],
      dosePerPerson: '200-250 g',
      waste: 'Circa 5-10% (estremità)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un sacchetto forato, non lavati', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Sbollentati 3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Molli e flosci, con macchie umide, muffa o odore sgradevole.',
    },
    idee: {
      pairsWith: ['patate', 'pomodoro', 'aglio', 'tonno', 'mandorle', 'pesto'],
      dishes: [
        'Fagiolini e patate',
        'Insalata di fagiolini e tonno',
        'Fagiolini in umido',
        'Pasta al pesto con fagiolini e patate',
      ],
      substitutes: [{ use: 'fagiolini surgelati', ratio: '1 a 1' }],
    },
  },
  {
    id: 'pomodori',
    name: 'Pomodori',
    emoji: '🍅',
    category: 'verdura',
    seasonalName: 'Pomodori',
    description:
      'In realtà un frutto usato come ortaggio, base della cucina italiana. In estate hanno sapore; fuori stagione sono quasi sempre insipidi.',
    varieties: [
      { name: 'Pachino / ciliegino', use: 'insalate, pasta, sughi veloci' },
      { name: 'San Marzano / allungato', use: 'sughi e conserve: poca acqua e semi' },
      { name: 'Cuore di bue', use: 'grandi e polposi: insalata, bruschetta' },
      { name: 'Insalatari (rotondi)', use: 'insalata, ripieni, forno' },
      { name: 'Datterini', use: 'dolci: crudi, pasta, forno' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 19,
      protein: 1.2,
      carbs: 2.8,
      fat: 0.2,
      fiber: 1,
      portion: '1 pomodoro, 150 g',
      source: 'CREA: Pomodori, da insalata, freschi',
    },
    lessons: ['sbianchire'],
    spesa: {
      choose: ['Profumo evidente dal picciolo, polpa soda, buccia tesa.', 'Meglio colore uniforme, sono già maturi.'],
      check: ['Verde intorno al picciolo = non maturo.', 'Mollezza, tagli o buccia grinzosa.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi in insalata o bruschetta' },
        { name: 'Sugo fresco', time: '20-30 min' },
        { name: 'Al forno', time: '40-60 min a 160 °C' },
        { name: 'Ripieni', time: '30-35 min a 180 °C' },
      ],
      dosePerPerson: '200-250 g (insalata); 150-200 g per un sugo',
      rawToCooked: '1 kg di pomodori freschi dà circa 400-500 g di sugo cotto a lungo',
      waste: 'Circa 5-10% (picciolo); 20% se pelati e senza semi',
    },
    conserva: {
      places: [
        {
          where: 'fuori',
          how: 'Maturi, a temperatura ambiente, non al sole: il freddo spegne il sapore',
          lasts: '4-7 giorni',
        },
        { where: 'frigo', how: 'Solo se molto maturi e a fette; fuori un’ora prima di mangiarli', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Pelati o in sugo', lasts: '10-12 mesi' },
      ],
      spoiled: 'Buccia raggrinzita e molle, perdite di liquido, muffa, odore di fermentato.',
    },
    idee: {
      pairsWith: ['basilico', 'mozzarella', 'olio', 'aglio', 'cipolla', 'origano', 'capperi'],
      dishes: ['Insalata caprese', 'Pasta al pomodoro', 'Bruschetta', 'Pomodori ripieni', 'Salsa'],
      substitutes: [{ use: 'pelati o passata in inverno', ratio: '400 g di pelati per 500 g di pomodori freschi' }],
    },
  },
  {
    id: 'melanzane',
    name: 'Melanzane',
    emoji: '🍆',
    category: 'verdura',
    seasonalName: 'Melanzane',
    description: 'Ortaggio estivo che assorbe molto olio. Cuoce bene al forno o alla griglia per ridurre i grassi.',
    varieties: [
      { name: 'Violetta lunga', use: 'forno, griglia, parmigiana' },
      { name: 'Tonda / Bianca', use: 'ripiene' },
      { name: 'Tigrata (Graffiti)', use: 'delicata, poche semi: griglia, forno' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 23,
      protein: 1,
      carbs: 2.6,
      fat: 0.4,
      fiber: 2.6,
      portion: '1 melanzana media, 250 g',
      source: 'CREA: Melanzane, crude',
    },
    spesa: {
      choose: ['Buccia lucida e tesa, pesanti, sode.', 'Calice verde fresco.'],
      check: ['Buccia opaca e raggrinzita = vecchia.', 'Molli e con macchie marroni.'],
    },
    cucina: {
      methods: [
        { name: 'Al forno a fette o a metà', time: '30-40 min a 200 °C' },
        { name: 'Alla griglia', time: '4-5 min per lato' },
        { name: 'In padella a cubetti', time: '10-15 min' },
        { name: 'Fritte o in parmigiana', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '200-250 g',
      rawToCooked: 'Cala di circa il 30% al forno',
      waste: 'Circa 10-15% (calice, estremità)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nel cassetto, in un sacchetto di carta (il freddo eccessivo le rovina)',
          lasts: '5-7 giorni',
        },
        { where: 'fuori', how: 'In luogo fresco', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Grigliate o al forno', lasts: '8 mesi' },
      ],
      spoiled: 'Polpa molle e scura, buccia grinzosa, muffa, odore acido.',
    },
    idee: {
      pairsWith: ['pomodoro', 'basilico', 'mozzarella', 'ricotta salata', 'aglio', 'menta', 'peperoncino'],
      dishes: ['Parmigiana', 'Pasta alla Norma', 'Melanzane ripiene', 'Caponata', 'Baba ganoush'],
      substitutes: [{ use: 'zucchine in parmigiana', ratio: '1 a 1' }],
    },
  },
  {
    id: 'peperoni',
    name: 'Peperoni',
    emoji: '🫑',
    category: 'verdura',
    seasonalName: 'Peperoni',
    description:
      'Verdi, gialli, rossi: sono lo stesso ortaggio a maturazioni diverse. I rossi sono i più dolci, i verdi i più amarognoli.',
    varieties: [
      { name: 'Rosso', use: 'dolce: crudo, arrosto, in salse' },
      { name: 'Giallo', use: 'dolce e delicato: crudo, padella, forno' },
      { name: 'Verde', use: 'amarognolo: fritto, in umido' },
      { name: 'Corno di bue', use: 'lungo e dolce: arrosto, padella' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 26,
      protein: 0.9,
      carbs: 4.2,
      fat: 0.3,
      fiber: 1.9,
      portion: '1 peperone medio, 200 g',
      source: 'CREA: Peperoni, crudi',
    },
    spesa: {
      choose: ['Pesanti per la dimensione, buccia lucida e tesa, picciolo verde.'],
      check: ['Rughe, macchie molli o muffa.', 'Leggeri e flosci = vecchi.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi a strisce' },
        { name: 'Arrostiti interi, poi pelati', time: '30-40 min a 220 °C' },
        { name: 'In padella a strisce', time: '15-20 min' },
        { name: 'Ripieni', time: '35-40 min a 190 °C' },
      ],
      dosePerPerson: '1 peperone grande a testa, 1/2 se è un contorno',
      waste: 'Circa 20-25% (picciolo, semi, filamenti)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Interi, nel cassetto', lasts: '1-2 settimane' },
        { where: 'freezer', how: 'Arrostiti e pelati, o crudi a strisce', lasts: '10-12 mesi' },
        {
          where: 'dispensa',
          how: 'Sott’olio o sott’aceto in barattolo, solo con ricette sicure',
          lasts: 'secondo la ricetta',
        },
      ],
      spoiled: 'Zone molli e scure, buccia grinzosa, muffa, odore acido.',
    },
    idee: {
      pairsWith: ['acciughe', 'capperi', 'olive', 'aglio', 'cipolla', 'pomodoro', 'salsiccia'],
      dishes: ['Peperonata', 'Peperoni arrosto', 'Peperoni ripieni', 'Bagna cauda con peperoni', 'Salsa romesco'],
      substitutes: [{ use: 'peperoni sott’aceto o arrostiti da barattolo', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cetrioli',
    name: 'Cetrioli',
    emoji: '🥒',
    category: 'verdura',
    seasonalName: 'Cetrioli',
    description:
      'Ortaggio molto acquoso e rinfrescante, da mangiare crudo. Sotto aceto diventa cetriolini e sottaceti.',
    varieties: [
      { name: 'Cetriolo comune', use: 'insalate, tzatziki, salse' },
      { name: 'Cetrioli piccoli (cornichons)', use: 'sottaceto' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 10,
      protein: 0.7,
      carbs: 1.4,
      fat: 0.1,
      fiber: 0.9,
      portion: '1 cetriolo, 200 g',
      source: 'CREA',
    },
    spesa: {
      choose: ['Sodi, pesanti, buccia lucida e verde scuro.'],
      check: ['Estremità molli o gialle.', 'Grossi = semi grandi e amari.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo a fette o bastoncini' },
        { name: 'Tzatziki (grattugiato, strizzato)', time: '10 min' },
        { name: 'Sottaceto veloce', time: '30 min + riposo' },
        { name: 'Frullato in zuppe fredde' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 10-15% (estremità, buccia se amara)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Interi, nel cassetto; se tagliati, coperti con pellicola',
          lasts: '5-7 giorni intero, 2 giorni tagliato',
        },
        { where: 'dispensa', how: 'Sottaceto in barattolo', lasts: 'secondo la ricetta' },
      ],
      spoiled: 'Buccia molle e gialla, polpa acquosa e viscida, odore sgradevole.',
    },
    idee: {
      pairsWith: ['yogurt', 'menta', 'aneto', 'aglio', 'pomodori', 'salmone', 'feta'],
      dishes: ['Tzatziki', 'Insalata greca', 'Cetrioli sottaceto', 'Acqua e cetriolo', 'Tartine con salmone'],
      substitutes: [{ use: 'zucchine crude giovani', ratio: '1 a 1' }],
    },
  },
  {
    id: 'aglio',
    name: 'Aglio',
    emoji: '🧄',
    category: 'verdura',
    seasonalName: 'Aglio',
    description:
      'Il bulbo aromatico per eccellenza. Più si schiaccia o si trita, più è forte; intero e in camicia è molto più dolce.',
    varieties: [
      { name: 'Aglio bianco', use: 'conservazione lunga: uso quotidiano' },
      { name: 'Aglio rosa / rosso', use: 'più forte e piccante: arrosti, sughi' },
      { name: 'Aglio fresco (di primavera, novello)', use: 'più dolce: salse, padella' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 130,
      protein: 6.4,
      carbs: 27,
      fat: 0.5,
      fiber: 2.1,
      portion: '1 spicchio, 5 g',
      source: 'stima (CREA/USDA)',
    },
    lessons: ['tritare-erbe-e-aglio', 'confit'],
    spesa: {
      choose: ['Teste sode e pesanti, con spicchi pieni e tuniche asciutte.'],
      check: [
        'Germogli verdi dentro lo spicchio: usabili ma amari, togli l’anima.',
        'Teste leggere e molli = vecchie.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Soffritto: in olio freddo che scalda piano; non farlo bruciare', time: '1-2 min' },
        { name: 'In camicia con arrosti e carni', time: 'tutta la cottura' },
        { name: 'Crudo grattugiato in salse e condimenti' },
        { name: 'Al forno intero (diventa una crema dolce)', time: '40 min a 180 °C' },
      ],
      dosePerPerson: '1 spicchio (3-5 g)',
      waste: 'Circa 10-15% (tunica)',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Intero, in luogo asciutto, buio e ventilato, in una retina', lasts: '3-6 mesi' },
        { where: 'frigo', how: 'Sbucciato, in un barattolo chiuso', lasts: '1-2 settimane' },
        { where: 'freezer', how: 'Spicchi sbucciati o tritati in olio', lasts: '6-8 mesi' },
      ],
      spoiled: 'Spicchi molli, scuri o gommosi, muffa, odore acido.',
    },
    idee: {
      pairsWith: ['olio', 'peperoncino', 'prezzemolo', 'rosmarino', 'limone', 'pomodoro'],
      dishes: ['Aglio, olio e peperoncino', 'Pane all’aglio', 'Salsa aioli', 'Agnello con aglio e rosmarino'],
      substitutes: [{ use: 'aglio in polvere', ratio: '1/4 di cucchiaino per 1 spicchio' }],
    },
  },
  {
    id: 'cipolle',
    name: 'Cipolle',
    emoji: '🧅',
    category: 'verdura',
    seasonalName: 'Cipolle',
    description:
      'La base di quasi ogni soffritto. Dolci o piccanti, crude o cotte a lungo: la cottura le rende dolcissime.',
    varieties: [
      { name: 'Dorata', use: 'quotidiana: soffritto, sughi, brasati' },
      { name: 'Rossa (di Tropea)', use: 'dolce: cruda in insalata, in agrodolce, grigliata' },
      { name: 'Bianca', use: 'delicata: zuppe, ripiene, grigliata' },
      { name: 'Cipollotto / scalogno', use: 'dolce e delicato: crudi, salse, risotti' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 28,
      protein: 1,
      carbs: 5.7,
      fat: 0.1,
      fiber: 1,
      portion: '1 cipolla media, 100 g',
      source: 'CREA: Cipolle, crude',
    },
    lessons: ['soffritto', 'brodi-e-fondi', 'dadolata-e-mirepoix', 'spicchi', 'tritare-cipolla'],
    spesa: {
      choose: ['Sode, pesanti, con la buccia secca e lucida e il collo asciutto.'],
      check: ['Germogli, parti molli o muffa nera.'],
    },
    cucina: {
      methods: [
        { name: 'Soffritto: a fuoco dolce, senza far dorare troppo', time: '8-10 min' },
        { name: 'Caramellata', time: '30-40 min' },
        { name: 'Al forno intera', time: '45-60 min a 180 °C' },
        { name: 'Cruda a fette sottili (in acqua fredda per ridurre il piccante)', time: '10 min' },
      ],
      dosePerPerson: '50-100 g (come base); 150-200 g come contorno',
      rawToCooked: 'Caramellata perde circa metà del peso',
      waste: 'Circa 10-15% (bucce, estremità)',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Intere, in luogo fresco, asciutto, ventilato e buio, lontane dalle patate',
          lasts: '1-3 mesi (alcune fino a 6)',
        },
        { where: 'frigo', how: 'Tagliata, in un contenitore chiuso', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Tritata o a fette, cruda', lasts: '8-10 mesi' },
      ],
      spoiled: 'Parti molli e viscide, muffa nera tra gli strati, odore acre e sgradevole.',
    },
    idee: {
      pairsWith: ['carne', 'pomodoro', 'aceto balsamico', 'formaggi', 'pane', 'uova'],
      dishes: ['Zuppa di cipolle', 'Frittata di cipolle', 'Cipolle in agrodolce', 'Cipolle caramellate', 'Soffritto'],
      substitutes: [
        { use: 'scalogno', ratio: '2-3 scalogni per 1 cipolla' },
        { use: 'porri', ratio: '1 a 1, parte bianca' },
      ],
    },
  },
  {
    id: 'barbabietole',
    name: 'Barbabietole',
    emoji: '🟣',
    category: 'verdura',
    seasonalName: 'Barbabietole',
    description:
      'Radice dolce e terrosa, dal colore viola intenso che macchia. Già cotta è molto comoda e conserva bene.',
    varieties: [
      { name: 'Rossa', use: 'forno, insalate, creme, risotti' },
      { name: 'Gialla / Chioggia', use: 'più delicata e non macchia: crude a fette, insalate' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 25,
      protein: 1.1,
      carbs: 4,
      fat: 0,
      fiber: 2.6,
      portion: '1 barbabietola media, 100 g',
      source: 'CREA: Barbabietole rosse, crude',
    },
    spesa: {
      choose: ['Sode, lisce, di 6-8 cm; con le foglie fresche (commestibili).'],
      check: ['Flosce, rugose o con crepe.', 'Troppo grandi = legnose.'],
    },
    cucina: {
      methods: [
        { name: 'Al forno intera in carta stagnola', time: '50-70 min a 190 °C' },
        { name: 'Lessata o a vapore', time: '40-50 min' },
        { name: 'Cruda grattugiata (le piccole)' },
        { name: 'In crema o risotto', time: '20 min' },
      ],
      dosePerPerson: '150-200 g',
      rawToCooked: 'Cala di circa il 15-20%',
      waste: 'Circa 20% (buccia, testa)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Senza foglie, in un sacchetto; cotta, in un contenitore chiuso',
          lasts: '2-3 settimane crude, 5-7 giorni cotte',
        },
        { where: 'freezer', how: 'Cotte e a cubetti', lasts: '8-10 mesi' },
      ],
      spoiled: 'Molle, con macchie scure, muffa, odore terroso forte e acido.',
    },
    idee: {
      pairsWith: ['formaggi freschi', 'noci', 'arancia', 'yogurt', 'rafano', 'aceto balsamico'],
      dishes: [
        'Insalata di barbabietole e feta',
        'Risotto alle barbabietole',
        'Hummus rosa',
        'Carpaccio',
        'Barbabietola al forno',
      ],
      substitutes: [{ use: 'carote o rape (meno dolci)', ratio: '1 a 1' }],
    },
  },
  {
    id: 'sedano',
    name: 'Sedano',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Sedano',
    description:
      'Gambi croccanti e foglie aromatiche: base del soffritto e di molti brodi. Allergene dichiarato in etichetta.',
    allergens: ['sedano'],
    varieties: [
      { name: 'Sedano verde', use: 'soffritto, brodo, insalate, crudo' },
      { name: 'Sedano bianco', use: 'più tenero: crudo, pinzimonio' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 23,
      protein: 2.3,
      carbs: 2.4,
      fat: 0.2,
      fiber: 1.6,
      portion: '2 coste, 80 g',
      source: 'CREA: Sedano, crudo',
    },
    lessons: ['soffritto', 'brodi-e-fondi', 'brunoise', 'dadolata-e-mirepoix'],
    spesa: {
      choose: ['Costole sode, lucide e croccanti, foglie fresche e verdi.'],
      check: ['Costole flosce o con parti scure alla base.', 'Troppo fibroso e con filamenti: da sfilare.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo in pinzimonio o in insalata' },
        { name: 'Soffritto con carota e cipolla', time: '8-10 min' },
        { name: 'Brasato o stufato', time: '25-30 min' },
        { name: 'In minestre e brodi', time: 'tutta la cottura' },
      ],
      dosePerPerson: '100 g come contorno; 1 costola per un soffritto',
      waste: 'Circa 15-20% (base, filamenti)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Avvolto in carta stagnola, o a costole in un contenitore con acqua',
          lasts: '1-2 settimane',
        },
        { where: 'freezer', how: 'A pezzetti, per soffritti e brodi (non da crudo)', lasts: '8-10 mesi' },
      ],
      spoiled: 'Costole molli e gommose, macchie scure e viscide, odore sgradevole.',
    },
    idee: {
      pairsWith: ['carote', 'cipolla', 'mele', 'noci', 'parmigiano', 'tonno', 'olio'],
      dishes: ['Soffritto', 'Pinzimonio', 'Insalata di sedano, mele e noci', 'Crema di sedano', 'Brodo'],
      substitutes: [{ use: 'finocchio (gambi) per un profumo simile', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cavolo-cappuccio',
    name: 'Cavolo cappuccio',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Cavolo cappuccio',
    description:
      'Cavolo compatto, bianco o rosso: si mangia crudo in insalata o cotto. In Trentino si fa anche fermentare per i crauti.',
    varieties: [
      { name: 'Cappuccio bianco', use: 'insalata, crauti, brasato' },
      { name: 'Cappuccio rosso', use: 'insalata colorata, stufato in agrodolce' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 24,
      protein: 2.1,
      carbs: 2.5,
      fat: 0.1,
      fiber: 2.6,
      portion: 'un piatto, 100 g',
      source: 'CREA: Cavolo cappuccio, verde, crudo',
    },
    spesa: {
      choose: ['Cespo pesante e compatto, foglie lucide e ben chiuse.'],
      check: ['Foglie esterne gialle o bucate, taglio del torsolo nero.', 'Leggero e allentato = vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo a striscioline sottili (insalata, coleslaw)' },
        { name: 'Stufato in padella con olio e aceto', time: '30-40 min' },
        { name: 'Fermentato (crauti)', time: '2-4 settimane' },
        { name: 'In zuppa o ripieno', time: '30 min' },
      ],
      dosePerPerson: '150-200 g',
      rawToCooked: 'Cala circa del 30%',
      waste: 'Circa 20-25% (foglie esterne, torsolo)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Intero, nel cassetto; tagliato, coperto con pellicola',
          lasts: '2-3 settimane intero, 5-7 giorni tagliato',
        },
        { where: 'cantina', how: 'Intero, in luogo fresco e ventilato', lasts: '1-2 mesi' },
        { where: 'freezer', how: 'Sbollentato 2-3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie viscide e scure, muffa, odore nauseante.',
    },
    idee: {
      pairsWith: ['mele', 'cumino', 'speck', 'salsicce', 'aceto', 'patate'],
      dishes: ['Insalata di cavolo cappuccio', 'Coleslaw', 'Crauti', 'Cavolo rosso in agrodolce', 'Zuppa di cavolo'],
      substitutes: [{ use: 'verza', ratio: '1 a 1' }],
    },
  },
  {
    id: 'patate',
    name: 'Patate',
    emoji: '🥔',
    category: 'verdura',
    seasonalName: 'Patate',
    description:
      'Tubero base di moltissimi piatti: la scelta della varietà (a pasta gialla o bianca) cambia il risultato. In Trentino, patate di montagna, ad esempio della Val di Gresta.',
    varieties: [
      { name: 'Pasta gialla', use: 'sode e compatte: forno, lesse, insalate, padella' },
      { name: 'Pasta bianca', use: 'farinose: gnocchi, purè, frittelle' },
      { name: 'Novelle', use: 'buccia sottile, si mangiano con la buccia: forno, vapore' },
      { name: 'Rosse', use: 'sode e saporite: forno, lesse' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 72,
      protein: 2,
      carbs: 16,
      fat: 0.1,
      fiber: 1.8,
      portion: '1 patata media, 200 g',
      source: 'CREA: Patate, crude',
    },
    lessons: [
      'bastoncino',
      'spicchi',
      'lessare-e-bollire',
      'al-forno-e-arrosto',
      'frittura',
      'amido-e-gelatinizzazione',
    ],
    spesa: {
      choose: ['Sode, senza germogli, a buccia liscia e uniforme.', 'Per gli gnocchi: patate vecchie, farinose.'],
      check: [
        'Verde sulla buccia (solanina): togli le parti verdi; se molte, scarta.',
        'Germogli lunghi e molli = da buttare.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Lesse, intere con la buccia, da partire in acqua fredda', time: '25-35 min' },
        { name: 'Al forno a spicchi con rosmarino', time: '35-45 min a 200 °C' },
        { name: 'In padella a cubetti', time: '20-25 min' },
        { name: 'Purè o gnocchi', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '200-250 g',
      rawToCooked: 'Lesse pesano quasi come da crude; al forno perdono circa il 20%',
      waste: 'Circa 20% (buccia)',
    },
    conserva: {
      places: [
        {
          where: 'cantina',
          how: 'In un sacco di tela o in cassetta, al buio e al fresco (8-10 °C), lontano dalle cipolle',
          lasts: '2-6 mesi',
        },
        {
          where: 'dispensa',
          how: 'Al buio, in luogo asciutto; non in frigo (l’amido diventa zucchero)',
          lasts: '3-4 settimane',
        },
        { where: 'freezer', how: 'Già cotte o come purè; crude no (anneriscono)', lasts: '8-10 mesi' },
      ],
      spoiled: 'Verdi, con lunghi germogli e molli, macchie scure umide, odore acre di muffa.',
    },
    idee: {
      pairsWith: ['rosmarino', 'burro', 'cipolla', 'formaggi', 'uova', 'speck', 'salvia'],
      dishes: ['Gnocchi', 'Patate al forno', 'Purè', 'Tortino', 'Frittata di patate', 'Tortel di patate'],
      substitutes: [{ use: 'topinambur o sedano rapa nel purè', ratio: '1 a 1' }],
    },
  },
  {
    id: 'fagioli-borlotti',
    name: 'Fagioli borlotti',
    emoji: '🫘',
    category: 'verdura',
    seasonalName: 'Fagioli borlotti',
    description:
      'Freschi, in baccello, a fine estate: cuociono più in fretta dei secchi e non richiedono ammollo. Quelli secchi sono nella categoria legumi.',
    priceBand: 2,
    nutrition: {
      kcal: 100,
      protein: 7,
      carbs: 14,
      fat: 0.5,
      fiber: 6,
      portion: 'un piatto, 150 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Baccelli screziati di rosso, pieni e sodi.', 'Semi lucidi e senza macchie.'],
      check: ['Baccelli secchi, ingialliti e vuoti.', 'Semi con muffa.'],
    },
    cucina: {
      methods: [
        { name: 'Lessati con salvia e aglio', time: '40-50 min' },
        { name: 'In zuppa o minestrone', time: '45-60 min' },
        { name: 'In umido con pomodoro', time: '40-50 min' },
        { name: 'Pasta e fagioli', time: '60 min' },
      ],
      dosePerPerson: '400-500 g con il baccello (150 g sgranati)',
      rawToCooked: 'Raddoppiano appena di peso con la cottura',
      waste: 'Circa 60-65% (baccello)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel baccello, in un sacchetto forato', lasts: '3-5 giorni' },
        { where: 'freezer', how: 'Sgranati e sbollentati 2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Baccelli molli, semi con muffa, odore sgradevole.',
    },
    idee: {
      pairsWith: ['salvia', 'aglio', 'pomodoro', 'pasta', 'olio', 'pancetta', 'cipolla'],
      dishes: ['Pasta e fagioli', 'Minestrone', 'Fagioli all’uccelletto', 'Zuppa d’orzo'],
      substitutes: [
        { use: 'fagioli secchi, già ammollati e cotti', ratio: '100 g secchi per 300 g di freschi sgranati' },
      ],
    },
  },
  {
    id: 'zucca',
    name: 'Zucca',
    emoji: '🎃',
    category: 'verdura',
    seasonalName: 'Zucca',
    description:
      'Ortaggio autunnale dolce e vellutato, dalla polpa arancione. Si conserva a lungo intera; dà creme, risotti, ravioli e dolci.',
    varieties: [
      { name: 'Delica', use: 'polpa asciutta e dolce, buccia commestibile: forno, risotto' },
      { name: 'Violina / Mantovana', use: 'dolce e compatta: creme, gnocchi, tortelli' },
      { name: 'Butternut', use: 'liscia e dolce: forno, zuppe' },
      { name: 'Hokkaido', use: 'buccia sottile, si mangia: forno, zuppe' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 29,
      protein: 1.1,
      carbs: 3.5,
      fat: 0.1,
      fiber: 5.5,
      portion: 'una fetta, 200 g',
      source: 'CREA: Zucca gialla, fresca',
    },
    spesa: {
      choose: ['Pesante per la dimensione, buccia dura e senza crepe, picciolo asciutto.'],
      check: ['Macchie molli o muffa.', 'Suono vuoto e leggero = secca dentro.'],
    },
    cucina: {
      methods: [
        { name: 'Al forno a spicchi con la buccia', time: '30-40 min a 200 °C' },
        { name: 'In crema o vellutata', time: '25 min' },
        { name: 'Risotto o gnocchi' },
        { name: 'A cubetti in padella', time: '15-20 min' },
      ],
      dosePerPerson: '250-300 g con la buccia',
      rawToCooked: 'Al forno cala di circa il 30-35%',
      waste: 'Circa 30-40% (buccia, semi, filamenti)',
    },
    conserva: {
      places: [
        { where: 'cantina', how: 'Intera, in luogo asciutto, ventilato e fresco', lasts: '3-6 mesi' },
        { where: 'frigo', how: 'Tagliata, in un contenitore chiuso', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'A cubetti, cotta o cruda', lasts: '10-12 mesi' },
      ],
      spoiled: 'Zone molli, muffa, perdite di liquido, odore fermentato.',
    },
    idee: {
      pairsWith: ['salvia', 'amaretti', 'parmigiano', 'rosmarino', 'noce moscata', 'zenzero', 'castagne'],
      dishes: ['Crema di zucca', 'Risotto alla zucca', 'Gnocchi di zucca', 'Zucca al forno', 'Torta di zucca'],
      substitutes: [{ use: 'carote o patate dolci', ratio: '1 a 1' }],
    },
  },
  {
    id: 'porri',
    name: 'Porri',
    emoji: '🧅',
    category: 'verdura',
    seasonalName: 'Porri',
    description:
      'Cugini dolci e delicati della cipolla: si usano la parte bianca e verde chiaro. Ottimi in zuppe, torte salate e risotti.',
    priceBand: 2,
    nutrition: {
      kcal: 35,
      protein: 2.1,
      carbs: 5.2,
      fat: 0.1,
      fiber: 2.9,
      portion: '1 porro medio, 150 g',
      source: 'CREA: Porri, crudi',
    },
    lessons: ['julienne'],
    spesa: {
      choose: ['Fusti dritti, sodi e bianchi in basso, foglie verdi e fresche.'],
      check: ['Troppo spessi = anima legnosa.', 'Foglie gialle o secche.'],
    },
    cucina: {
      methods: [
        { name: 'Rondelle in padella con burro', time: '10-15 min' },
        { name: 'Lessati o a vapore', time: '10-15 min' },
        { name: 'Gratinati al forno', time: '25-30 min a 200 °C' },
        { name: 'Nella zuppa (vichyssoise) o nei brodi', time: '20 min' },
      ],
      dosePerPerson: '200 g come contorno; 1 porro medio per un soffritto',
      rawToCooked: 'Calano di circa il 30%',
      waste: 'Circa 30-40% (radici, foglie verde scuro; si lavano bene tra gli strati)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Interi, in un sacchetto forato (puzzano se vicini ad altri cibi)',
          lasts: '1-2 settimane',
        },
        { where: 'freezer', how: 'A rondelle, sbollentate 2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Parti viscide, foglie gialle e molli, odore sgradevole.',
    },
    idee: {
      pairsWith: ['patate', 'panna', 'burro', 'uova', 'prosciutto', 'formaggi'],
      dishes: [
        'Vichyssoise',
        'Torta salata ai porri',
        'Risotto ai porri',
        'Porri gratinati',
        'Crema di porri e patate',
      ],
      substitutes: [{ use: 'cipolla', ratio: '1 cipolla per 2 porri' }],
    },
  },
  {
    id: 'sedano-rapa',
    name: 'Sedano rapa',
    emoji: '🥔',
    category: 'verdura',
    seasonalName: 'Sedano rapa',
    description:
      'La radice del sedano: brutta fuori, dolce e di sapore sedano all’interno. Allergene dichiarato come il sedano.',
    allergens: ['sedano'],
    priceBand: 1,
    nutrition: {
      kcal: 35,
      protein: 1.5,
      carbs: 6,
      fat: 0.3,
      fiber: 1.8,
      portion: 'una fetta, 100 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Sodo, pesante, di 10-15 cm, senza parti molli.'],
      check: ['Leggero e spugnoso = vecchio.', 'Foglie e radici molto rovinate.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo grattugiato (remoulade) con limone' },
        { name: 'Lessato in purè', time: '20-25 min' },
        { name: 'Al forno a spicchi', time: '35-45 min a 200 °C' },
        { name: 'In crema o zuppa', time: '20-25 min' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 30-40% (buccia spessa)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intero, in un sacchetto', lasts: '2-3 settimane' },
        { where: 'cantina', how: 'In una cassetta con sabbia, al buio', lasts: '2-3 mesi' },
        { where: 'freezer', how: 'A cubetti, sbollentato 3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Parti molli o scure, muffa, odore sgradevole.',
    },
    idee: {
      pairsWith: ['mele', 'patate', 'noci', 'castagne', 'maiale', 'limone', 'prezzemolo'],
      dishes: ['Purè di sedano rapa e patate', 'Remoulade', 'Crema di sedano rapa', 'Sedano rapa al forno'],
      substitutes: [{ use: 'patate o cavolo rapa', ratio: '1 a 1' }],
    },
  },
  {
    id: 'finocchi',
    name: 'Finocchi',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Finocchi',
    description:
      'Bulbo croccante con profumo di anice, dolce da crudo e morbido da cotto. Le barbe (foglie) si usano come aroma.',
    priceBand: 1,
    nutrition: {
      kcal: 15,
      protein: 1.2,
      carbs: 1.5,
      fat: 0,
      fiber: 2.2,
      portion: '1 finocchio medio, 250 g',
      source: 'CREA: Finocchi, crudi',
    },
    spesa: {
      choose: ['Bulbi bianchi, sodi, rotondi e pesanti (più dolci dei lunghi).', 'Barbe verdi e fresche.'],
      check: ['Macchie scure o molli.', 'Bulbo che si sfoglia e secco = vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Crudi a fettine sottili in insalata' },
        { name: 'Gratinati al forno con parmigiano', time: '25-30 min a 200 °C' },
        { name: 'Stufati in padella', time: '25-30 min' },
        { name: 'Lessati o a vapore', time: '15-20 min' },
      ],
      dosePerPerson: '1 bulbo medio (200 g)',
      rawToCooked: 'Cala di circa il 25%',
      waste: 'Circa 20-25% (foglie esterne dure, base)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Interi, nel cassetto; tagliati, in un contenitore chiuso', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Sbollentati', lasts: '8-10 mesi' },
      ],
      spoiled: 'Parti scure e viscide, bulbo molle e secco.',
    },
    idee: {
      pairsWith: ['arance', 'olive', 'parmigiano', 'pesce', 'salsiccia', 'mele', 'burro'],
      dishes: [
        'Insalata di finocchi e arance',
        'Finocchi gratinati',
        'Pasta con finocchi e salsiccia',
        'Crudi con pinzimonio',
      ],
      substitutes: [{ use: 'sedano (insalata) o cipolla', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cavolfiore',
    name: 'Cavolfiore',
    emoji: '🥦',
    category: 'verdura',
    seasonalName: 'Cavolfiore',
    description:
      'Cavolo dalla testa bianca compatta (esiste anche viola e verde). Delicato se cotto bene; evita la cottura troppo lunga che fa odore.',
    priceBand: 1,
    nutrition: {
      kcal: 30,
      protein: 3.2,
      carbs: 2.7,
      fat: 0.2,
      fiber: 2.4,
      portion: 'un piatto, 200 g',
      source: 'CREA: Cavolfiore, crudo',
    },
    spesa: {
      choose: ['Testa bianca, compatta e pesante, con foglie fresche attorno.'],
      check: ['Macchie scure, parti molli o testa allentata.', 'Foglie gialle.'],
    },
    cucina: {
      methods: [
        { name: 'A cimette al vapore', time: '8-10 min' },
        { name: 'Al forno con olio', time: '25-30 min a 200 °C' },
        { name: 'Gratinato', time: '25 min a 200 °C' },
        { name: 'Crudo a fettine' },
      ],
      dosePerPerson: '200-250 g',
      waste: 'Circa 35-45% (foglie e torsolo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intero, in un sacchetto forato; tagliato, in contenitore chiuso', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'A cimette, sbollentate 3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Macchie nere o brune, molle, odore forte e sgradevole.',
    },
    idee: {
      pairsWith: ['besciamella', 'parmigiano', 'curcuma', 'capperi', 'olive', 'acciughe', 'uova'],
      dishes: [
        'Cavolfiore gratinato',
        'Crema di cavolfiore',
        'Pasta con cavolfiore',
        'Cavolfiore arrosto',
        'Falafel di cavolfiore',
      ],
      substitutes: [{ use: 'broccoli', ratio: '1 a 1' }],
    },
  },
  {
    id: 'broccoli',
    name: 'Broccoli',
    emoji: '🥦',
    category: 'verdura',
    seasonalName: 'Broccoli',
    description:
      'Cimette verdi compatte con gambo commestibile. Meglio al dente: troppo cotti diventano gialli e sgradevoli.',
    priceBand: 1,
    nutrition: {
      kcal: 33,
      protein: 3,
      carbs: 3.1,
      fat: 0.4,
      fiber: 3.1,
      portion: 'un piatto, 200 g',
      source: 'CREA: Broccolo a testa, crudo',
    },
    lessons: ['cottura-al-vapore'],
    spesa: {
      choose: ['Cimette verde scuro, compatte e con boccioli chiusi.', 'Gambo sodo.'],
      check: ['Boccioli gialli o aperti = vecchi.', 'Gambo cavo o secco.'],
    },
    cucina: {
      methods: [
        { name: 'A vapore', time: '5-7 min' },
        { name: 'Lessati in acqua salata, poi in acqua fredda', time: '4-6 min' },
        { name: 'Saltati in padella con aglio e peperoncino', time: '8-10 min' },
        { name: 'Al forno con olio', time: '20 min a 200 °C' },
      ],
      dosePerPerson: '200-250 g',
      waste: 'Circa 25-30% (gambo duro; si possono usare pelati)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel cassetto in un sacchetto forato, non lavati', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'A cimette, sbollentate 2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Boccioli gialli, parti molli e viscide, odore forte.',
    },
    idee: {
      pairsWith: ['aglio', 'peperoncino', 'acciughe', 'limone', 'parmigiano', 'pasta', 'salsiccia'],
      dishes: ['Orecchiette con broccoli', 'Broccoli saltati', 'Crema di broccoli', 'Frittata', 'Broccoli al forno'],
      substitutes: [{ use: 'cavolfiore o cime di rapa', ratio: '1 a 1' }],
    },
  },
  {
    id: 'verza',
    name: 'Verza',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Verza',
    description:
      'Cavolo a foglie bollose e verde-scuro, tipico dell’inverno. Si usa cotto: in zuppe, involtini e stufati.',
    priceBand: 1,
    nutrition: {
      kcal: 29,
      protein: 2,
      carbs: 3.8,
      fat: 0.1,
      fiber: 2.9,
      portion: 'un piatto, 150 g',
      source: 'CREA: Cavolo verza, cruda',
    },
    spesa: {
      choose: ['Cespi pesanti, foglie increspate e verdi.', 'Dopo il freddo è più dolce.'],
      check: ['Foglie esterne gialle o bucate.', 'Taglio nero e secco.'],
    },
    cucina: {
      methods: [
        { name: 'Stufata con salsiccia o speck', time: '30-40 min' },
        { name: 'Involtini (foglie sbollentate)', time: '25 min + ripieno' },
        { name: 'In zuppe o minestre', time: '30-40 min' },
        { name: 'Cruda a striscioline (foglie tenere)' },
      ],
      dosePerPerson: '200-250 g',
      rawToCooked: 'Cala di circa il 30-40%',
      waste: 'Circa 25-30% (foglie esterne, torsolo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Intera, nel cassetto; tagliata, avvolta', lasts: '1-2 settimane' },
        { where: 'cantina', how: 'Intera, in luogo fresco', lasts: '2-4 settimane' },
        { where: 'freezer', how: 'Sbollentata 2 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie viscide e scure, odore forte e acido.',
    },
    idee: {
      pairsWith: ['salsiccia', 'speck', 'patate', 'cumino', 'fagioli', 'maiale', 'polenta'],
      dishes: ['Involtini di verza', 'Minestrone', 'Verza e salsiccia', 'Zuppa di verza e fagioli', 'Pizzoccheri'],
      substitutes: [{ use: 'cavolo cappuccio o cavolo nero', ratio: '1 a 1' }],
    },
  },
  {
    id: 'radicchio',
    name: 'Radicchio',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Radicchio',
    description:
      'Cicoria rossa dal sapore amaro: da mangiare cruda in insalata o cotta (grigliata, stufata, risotti), dove si addolcisce.',
    varieties: [
      { name: 'Rosso di Treviso', use: 'lungo e amarognolo: griglia, forno, risotto' },
      { name: 'Variegato di Castelfranco', use: 'dolce, foglie screziate: insalata' },
      { name: 'Chioggia (tondo)', use: 'compatto: insalata, risotti' },
      { name: 'Tardivo di Treviso', use: 'delicato e croccante: griglia, forno' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 19,
      protein: 1.4,
      carbs: 1.6,
      fat: 0.1,
      fiber: 3,
      portion: 'un cespo, 100 g',
      source: 'CREA: Radicchio, rosso, fresco',
    },
    spesa: {
      choose: ['Cespi sodi, foglie croccanti e colore vivo.'],
      check: ['Foglie flosce o macchie marroni.', 'Taglio del gambo scuro.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo in insalata' },
        { name: 'Grigliato a spicchi', time: '4-5 min per lato' },
        { name: 'In padella con aglio e olio', time: '8-10 min' },
        { name: 'Risotto o pasta', time: 'ultimi 5 min' },
      ],
      dosePerPerson: '100-150 g',
      waste: 'Circa 20-30% (foglie esterne, base)',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Nel cassetto, in un sacchetto forato', lasts: '5-7 giorni' }],
      spoiled: 'Foglie molli, viscide e brune, odore sgradevole.',
    },
    idee: {
      pairsWith: ['noci', 'speck', 'gorgonzola', 'balsamico', 'salsiccia', 'riso', 'arance'],
      dishes: ['Risotto al radicchio', 'Radicchio grigliato', 'Pasta con radicchio e speck', 'Insalata con noci'],
      substitutes: [{ use: 'indivia belga o cicoria', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cicoria',
    name: 'Cicoria',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Cicoria',
    description:
      'Verdura a foglia amarognola, usata cotta e ripassata in padella. L’amaro si ammorbidisce lessandola e cambiando l’acqua.',
    varieties: [
      { name: 'Catalogna / puntarelle', use: 'lessata, ripassata o in insalata (puntarelle)' },
      { name: 'Cicoria selvatica', use: 'più amara e saporita: ripassata' },
      { name: 'Indivia / scarola', use: 'più dolce: insalata, stufata' },
    ],
    priceBand: 1,
    nutrition: {
      kcal: 16,
      protein: 1.7,
      carbs: 2,
      fat: 0.2,
      fiber: 3,
      portion: 'un piatto, 150 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Foglie verdi, sode e croccanti, senza fiori.'],
      check: ['Foglie gialle o molli.', 'Cespi con fusti spessi = amari e fibrosi.'],
    },
    cucina: {
      methods: [
        { name: 'Lessata in molta acqua salata', time: '8-12 min' },
        { name: 'Ripassata in padella con aglio e peperoncino', time: '5-8 min' },
        { name: 'In minestre', time: '15 min' },
        { name: 'Cruda (tenere o puntarelle)' },
      ],
      dosePerPerson: '250-300 g da cruda',
      rawToCooked: 'Cala di circa 4 a 1',
      waste: 'Circa 20-30%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel cassetto, in un sacchetto forato o avvolta in un panno', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Lessata e strizzata', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie viscide e gialle, odore sgradevole.',
    },
    idee: {
      pairsWith: ['aglio', 'peperoncino', 'salsiccia', 'fave (purè)', 'acciughe', 'limone'],
      dishes: [
        'Fave e cicoria',
        'Cicoria ripassata',
        'Orecchiette con cime di rapa e cicoria',
        'Puntarelle alla romana',
      ],
      substitutes: [{ use: 'tarassaco, spinaci o bietole', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cavolini-di-bruxelles',
    name: 'Cavolini di Bruxelles',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Cavolini di Bruxelles',
    description:
      'Piccoli cavoli sul gambo, dolci e leggermente amari. Piacciono molto al forno o saltati; lessati a lungo sprigionano odore e amarezza.',
    priceBand: 2,
    nutrition: {
      kcal: 47,
      protein: 4.2,
      carbs: 4.2,
      fat: 0.5,
      fiber: 5,
      portion: '8 cavolini, 100 g',
      source: 'CREA: Cavoli di Bruxelles, crudi',
    },
    spesa: {
      choose: ['Piccoli, sodi, ben chiusi e verde brillante.', 'Se sul gambo, si conservano più a lungo.'],
      check: ['Foglie gialle o aperte.', 'Macchie nere o odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Al forno tagliati a metà con olio', time: '25 min a 200 °C' },
        { name: 'A vapore', time: '8-10 min' },
        { name: 'Saltati in padella con pancetta', time: '10-12 min' },
        { name: 'Crudi a fettine sottili (insalata)' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 10-15% (foglie esterne, base)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel cassetto, in un sacchetto forato', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Sbollentati 3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie gialle e scure, odore forte e sgradevole, molli.',
    },
    idee: {
      pairsWith: ['pancetta', 'castagne', 'burro', 'noci', 'limone', 'senape'],
      dishes: ['Cavolini al forno', 'Cavolini con pancetta', 'Insalata di cavolini', 'Cavolini e castagne'],
      substitutes: [{ use: 'broccoli o cavolfiore', ratio: '1 a 1' }],
    },
  },
  {
    id: 'valerianella',
    name: 'Valerianella',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Valerianella',
    description:
      'Il soncino: piccole foglie tenere dal sapore delicato, da mangiare crude. Il sapore viene dalle foglie piccole e fresche.',
    priceBand: 2,
    nutrition: {
      kcal: 19,
      protein: 2,
      carbs: 2,
      fat: 0.4,
      fiber: 1.5,
      portion: 'una manciata, 40 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Foglie piccole verde scuro, a rosette compatte.'],
      check: ['Foglie gialle o viscide: marciscono in fretta.', 'Rosette aperte e sfatte.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda in insalata, condita all’ultimo' },
        { name: 'Con uova e patate' },
        { name: 'Come guarnizione calda (a fine cottura)' },
      ],
      dosePerPerson: '60-80 g',
      waste: 'Circa 10-15% (radichette)',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'Non lavata, in un contenitore con carta assorbente', lasts: '2-3 giorni' }],
      spoiled: 'Foglie scure, bagnate e viscide.',
    },
    idee: {
      pairsWith: ['uova', 'patate', 'noci', 'melagrana', 'formaggi freschi', 'barbabietola'],
      dishes: ['Insalata di valerianella e uova sode', 'Con melagrana e noci', 'Con patate lesse e speck'],
      substitutes: [{ use: 'rucola o spinaci baby', ratio: '1 a 1' }],
    },
  },
  {
    id: 'rape',
    name: 'Rape',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Rape',
    description:
      'Radici bianche e viola dal sapore dolce-pepato, da inverno. Le foglie (cime di rapa) si cucinano a parte.',
    priceBand: 1,
    nutrition: {
      kcal: 25,
      protein: 1.1,
      carbs: 4.6,
      fat: 0.1,
      fiber: 1.8,
      portion: '1 rapa, 150 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Piccole-medie, sode, lisce, senza crepe.'],
      check: ['Grandi e leggere = amare e spugnose.', 'Foglie gialle o flosce.'],
    },
    cucina: {
      methods: [
        { name: 'Al forno a spicchi', time: '30-40 min a 200 °C' },
        { name: 'Lesse', time: '15-20 min' },
        { name: 'Stufate con burro', time: '20-25 min' },
        { name: 'Crude a fettine (le piccole)' },
      ],
      dosePerPerson: '150-200 g',
      waste: 'Circa 20-25% (buccia, testa)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Senza foglie, in un sacchetto', lasts: '2-3 settimane' },
        { where: 'cantina', how: 'In una cassetta con sabbia', lasts: '2-3 mesi' },
        { where: 'freezer', how: 'A cubetti, sbollentate 2-3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Molli, con macchie scure e muffa, odore sgradevole.',
    },
    idee: {
      pairsWith: ['burro', 'miele', 'noci', 'carne di maiale', 'aceto', 'formaggi'],
      dishes: ['Rape glassate', 'Zuppa di rape', 'Rape al forno', 'Rape e patate'],
      substitutes: [{ use: 'cavolo rapa o carote', ratio: '1 a 1' }],
    },
  },
  {
    id: 'broccolo-di-torbole',
    name: 'Broccolo di Torbole',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Broccolo di Torbole',
    description:
      'Presidio Slow Food dell’Alto Garda trentino: cavolo con testa piccola e foglie ricce, dolce e delicato dopo il freddo. Si raccoglie da novembre a febbraio.',
    priceBand: 3,
    nutrition: {
      kcal: 30,
      protein: 3.2,
      carbs: 3,
      fat: 0.4,
      fiber: 3,
      portion: 'un piatto, 200 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: [
        'Cimette sode e compatte, foglie fresche.',
        'Meglio presso produttori locali: è un prodotto di nicchia.',
      ],
      check: ['Foglie gialle, boccioli aperti, parti molli.'],
    },
    cucina: {
      methods: [
        { name: 'A vapore', time: '8-10 min' },
        { name: 'Lessato', time: '10-12 min' },
        { name: 'Ripassato in padella con aglio e olio', time: '8 min' },
        { name: 'In minestre e risotti', time: '20 min' },
      ],
      dosePerPerson: '200-250 g',
      waste: 'Circa 30-35% (foglie esterne, torsolo)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel cassetto in un sacchetto forato', lasts: '4-6 giorni' },
        { where: 'freezer', how: 'Sbollentato 2-3 min', lasts: '10-12 mesi' },
      ],
      spoiled: 'Boccioli gialli, parti molli, odore forte e sgradevole.',
    },
    idee: {
      pairsWith: ['olio', 'aglio', 'acciughe', 'pasta', 'uova', 'speck'],
      dishes: ['Pasta con broccolo', 'Broccolo con uova', 'Zuppa', 'Broccolo saltato'],
      substitutes: [{ use: 'broccoli o cime di rapa', ratio: '1 a 1' }],
    },
  },
  {
    id: 'cavolo-nero',
    name: 'Cavolo nero',
    emoji: '🥬',
    category: 'verdura',
    seasonalName: 'Cavolo nero',
    description:
      'Cavolo toscano a foglie lunghe verde scurissimo, dolce dopo le gelate. Base della ribollita, in padella o al forno croccante.',
    priceBand: 2,
    nutrition: {
      kcal: 40,
      protein: 3.5,
      carbs: 4.5,
      fat: 0.7,
      fiber: 3.6,
      portion: 'un piatto, 150 g',
      source: 'stima (CREA/USDA)',
    },
    spesa: {
      choose: ['Foglie scure, rigide e lucide.', 'Di inverno è più dolce.'],
      check: ['Foglie gialle, flosce o bucate.'],
    },
    cucina: {
      methods: [
        { name: 'Lessato, poi ripassato in padella', time: '10-15 min' },
        { name: 'In zuppa (ribollita)', time: '40-60 min' },
        { name: 'Al forno come chips (foglie intere)', time: '10-15 min a 180 °C' },
        { name: 'Crudo massaggiato in insalata (foglie tenere)' },
      ],
      dosePerPerson: '200-250 g',
      rawToCooked: 'Cala di circa il 50%',
      waste: 'Circa 30% (gambo centrale duro)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Avvolto in un panno umido, nel cassetto', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'Sbollentato 3 min e strizzato', lasts: '10-12 mesi' },
      ],
      spoiled: 'Foglie molli, gialle, viscide, odore forte.',
    },
    idee: {
      pairsWith: ['fagioli', 'pane raffermo', 'aglio', 'peperoncino', 'salsiccia', 'parmigiano', 'olio'],
      dishes: ['Ribollita', 'Chips al forno', 'Pasta con cavolo nero', 'Zuppa di fagioli e cavolo nero'],
      substitutes: [{ use: 'verza o bietole', ratio: '1 a 1' }],
    },
  },
  {
    id: 'funghi',
    name: 'Funghi coltivati',
    emoji: '🍄',
    category: 'verdura',
    description:
      'Champignon e pleurotus: coltivati, quindi ci sono tutto l’anno. Quelli di bosco si mangiano solo se controllati da un esperto.',
    varieties: [
      { name: 'Champignon', use: 'padella, zuppe' },
      { name: 'Pleurotus', use: 'griglia e padella' },
    ],
    priceBand: 2,
    nutrition: {
      kcal: 24,
      protein: 3.7,
      carbs: 0.8,
      fat: 0.2,
      fiber: 2.3,
      portion: 'un piatto, 200 g',
      source: 'CREA: Funghi coltivati, prataioli, crudi',
    },
    spesa: { choose: ['Sodi, asciutti, cappello chiuso.'], check: ['Niente macchie scure o superficie viscida.'] },
    cucina: {
      methods: [{ name: 'In padella a fuoco vivo, sale alla fine', time: '8-10 min' }],
      dosePerPerson: '150-200 g',
      rawToCooked: 'Calano di circa la metà',
      waste: 'Circa 10% (base del gambo)',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In un sacchetto di carta, non lavati', lasts: '3-5 giorni' }],
      spoiled: 'Viscidi, scuri, odore forte.',
    },
    idee: {
      pairsWith: ['aglio', 'prezzemolo', 'riso', 'speck'],
      dishes: ['Crostini ai funghi', 'Risotto ai funghi', 'Funghi trifolati'],
      substitutes: [{ use: 'zucchine, più delicate' }],
    },
  },
]
