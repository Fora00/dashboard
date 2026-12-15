// Glossario: uova e latticini (CU4, part B).
//
// Sources: no web lookup was done for this file. Everything is written from memory of:
// - CREA (ex INRAN), Tabelle di composizione degli alimenti (alimentinutrizione.it): energy and
//   macros per 100 g of edible part, rounded; fiber is 0 for all these foods;
// - Ministero della Salute, "Conservazione degli alimenti in casa" and the EU rules on egg
//   marking (Reg. CE 589/2008: code on the shell, categories and sizes);
// - Il Cucchiaio d'Argento and Giallozafferano pages for times and doses.
// Times and doses are practical averages, not recipes. Allergens: only the EU 14 (all dairy:
// "latte"; eggs: "uova"; lactose-free milk still carries "latte").
import type { Food } from '../foods'

export const UOVA_LATTICINI: readonly Food[] = [
  {
    id: 'uova',
    name: 'Uova',
    emoji: '🥚',
    category: 'uova-latticini',
    description:
      'Uova di gallina: la base di pasta fresca, creme, frittate e impasti. Il codice stampato sul guscio dice come è allevata la gallina.',
    varieties: [
      {
        name: 'Codice sul guscio (0-3)',
        use: '0 = biologico, 1 = all’aperto, 2 = a terra, 3 = in gabbia. Poi la sigla del Paese (IT) e il codice dell’allevamento',
      },
      { name: 'Taglia S, M, L, XL', use: 'le ricette contano uova M (53-63 g, circa 50 g di polpa): un L pesa di più' },
      { name: 'Categoria A', use: 'le uova fresche da banco; la categoria B va all’industria' },
      { name: 'Quaglia', use: 'piccole (10 g): da 3-4 per un uovo, sode per aperitivi e insalate' },
    ],
    allergens: ['uova'],
    priceBand: 1,
    spesa: {
      choose: [
        'Guscio pulito e intero, senza crepe. Guarda la data di scadenza (28 giorni dalla deposizione) e prendi la più lontana.',
        'Il codice: 0 o 1 se vuoi galline allevate meglio. Il colore del guscio non dice nulla sulla qualità.',
      ],
      check: [
        'Non comprare uova crepate o sporche di sangue.',
        'Se sono al banco non refrigerato, fanno bene a casa tua in frigo.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Alla coque', time: '3 min dal bollore' },
        { name: 'Sode', time: '9-10 min dal bollore, poi in acqua fredda' },
        { name: 'In camicia (poché)', time: '3 min in acqua appena sobbolle con un goccio di aceto' },
        { name: 'Strapazzate o frittata', time: '3-5 min' },
        { name: 'Al forno nelle creme e nelle torte' },
      ],
      dosePerPerson: '1-2 uova a pasto; 1 uovo ogni 100 g di farina per la pasta fresca',
      waste: 'Il guscio: circa 12% del peso',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nel loro cartone, con la punta in basso, non nello sportello (cambia temperatura). Tira fuori mezz’ora prima per le preparazioni di pasticceria',
          lasts: '3-4 settimane dalla deposizione; sode con il guscio 1 settimana',
        },
        {
          where: 'freezer',
          how: 'Mai col guscio: sgusciate e sbattute (tuorli e albumi anche separati), in vaschette',
          lasts: '6-9 mesi',
        },
      ],
      spoiled:
        'Metti l’uovo in un bicchiere d’acqua: se galleggia è vecchio, se sta in piedi sul fondo è quasi scaduto, se è disteso sul fondo è fresco. Odore di zolfo all’apertura = buttalo.',
    },
    idee: {
      pairsWith: ['pasta', 'spinaci', 'asparagi', 'pancetta', 'parmigiano', 'burro', 'tartufo'],
      dishes: ['Pasta fresca all’uovo', 'Carbonara', 'Frittata', 'Maionese', 'Uova sode con le acciughe', 'Zabaione'],
      substitutes: [
        { use: 'per legare: 1 cucchiaio di semi di lino + 3 di acqua', ratio: 'per 1 uovo' },
        { use: 'per i dolci: 60 g di yogurt', ratio: 'per 1 uovo' },
      ],
    },
    nutrition: {
      kcal: 128,
      protein: 12.4,
      carbs: 0.7,
      fat: 8.7,
      fiber: 0,
      portion: '1 uovo medio, 50 g di polpa',
      source: 'CREA (uovo intero di gallina)',
    },
    lessons: ['maionese-e-vinaigrette', 'pasta-fresca-all-uovo', 'pasta-frolla'],
  },
  {
    id: 'latte',
    name: 'Latte',
    emoji: '🥛',
    category: 'uova-latticini',
    description:
      'Latte vaccino: intero, parzialmente scremato o scremato. Il tipo di trattamento (fresco, pastorizzato, UHT) cambia più la durata che il gusto.',
    varieties: [
      { name: 'Intero', use: 'besciamella, budini, caffelatte: più grasso, più sapore' },
      { name: 'Parzialmente scremato', use: 'colazione e uso quotidiano (circa 1,5% di grassi)' },
      { name: 'Fresco pastorizzato', use: 'dura pochi giorni, più gusto: da bere e per le creme' },
      { name: 'UHT a lunga conservazione', use: 'da dispensa, si usa nelle ricette quando non hai fresco' },
      { name: 'Senza lattosio', use: 'stesso uso, con lattasi aggiunta; resta allergene' },
    ],
    allergens: ['latte'],
    priceBand: 1,
    spesa: {
      choose: [
        'Controlla la data di scadenza e prendi la più lontana: il fresco dura pochi giorni.',
        'Fresco alta qualità se vuoi un latte che stia in frigo una settimana in più.',
      ],
      check: ['Cartone gonfio o confezione rovinata: lascialo.'],
    },
    cucina: {
      methods: [
        { name: 'Scaldare per le creme e la besciamella', time: 'a fuoco dolce, senza bollire forte' },
        { name: 'Cuocere nel riso o nella polenta', time: 'secondo la ricetta' },
        { name: 'Montare per il cappuccino', time: '1-2 min' },
      ],
      dosePerPerson: '200 ml a colazione; 100 ml a testa in una besciamella',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Aperto, chiudi bene e non lasciare a lungo fuori',
          lasts: 'fresco 2-3 giorni dopo l’apertura',
        },
        {
          where: 'dispensa',
          how: 'UHT chiuso, al riparo da luce e calore',
          lasts: 'fino alla data sulla confezione (3-6 mesi)',
        },
        {
          where: 'freezer',
          how: 'In una bottiglia o vaschetta, lasciando spazio (si espande)',
          lasts: '3 mesi, si separa e va usato cotto',
        },
      ],
      spoiled: 'Odore acido, grumi che non si sciolgono, sapore agro: buttalo.',
    },
    idee: {
      pairsWith: ['burro', 'farina', 'cacao', 'uova', 'riso', 'caffè', 'vaniglia'],
      dishes: ['Besciamella', 'Budino', 'Crepes', 'Risotto al latte', 'Panna cotta', 'Cappuccino'],
      substitutes: [
        { use: 'latte vegetale (soia, avena)', ratio: '1 a 1, adatto ai dolci non alle creme' },
        { use: 'acqua + 1 cucchiaio di burro', ratio: 'per 100 ml in un impasto salato' },
      ],
    },
    nutrition: {
      kcal: 64,
      protein: 3.3,
      carbs: 4.9,
      fat: 3.6,
      fiber: 0,
      portion: '1 tazza, 200 ml',
      source: 'CREA (latte intero di vacca)',
    },
    lessons: ['roux-e-besciamella', 'amido-e-gelatinizzazione'],
  },
  {
    id: 'burro',
    name: 'Burro',
    emoji: '🧈',
    category: 'uova-latticini',
    description:
      'Grasso del latte, circa l’82% di grassi: base di soffritti, salse, dolci e mantecature. Brucia presto (circa 150 °C), per questo si mischia con l’olio per rosolare.',
    varieties: [
      { name: 'Centrifuga', use: 'il burro comune, da panna fresca: ottimo per tutto' },
      { name: 'Di affioramento', use: 'più saporito, dalla panna lasciata affiorare: a crudo e per i dolci' },
      { name: 'Chiarificato (ghee)', use: 'senza acqua e proteine, regge 200 °C: rosolature e fritture' },
      { name: 'Salato o di montagna', use: 'a crudo sul pane, nelle lavorazioni trentine' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Panetto uniforme, colore giallo pallido, profumo di panna.',
        'Per i dolci prendi burro con almeno l’82% di grassi.',
      ],
      check: ['Superficie scurita o umida: è ossidato.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto a freddo per i soffritti', time: '2 min a fuoco dolce' },
        { name: 'Mantecare (a freddo, a pezzi) risotto e salse', time: 'fuori dal fuoco' },
        { name: 'Nocciola: lo cuoci fino a color nocciola, per dolci e pasta', time: '3-5 min' },
        { name: 'Pomata (morbido) per impasti e biscotti', time: '30 min fuori frigo' },
      ],
      dosePerPerson: '10-20 g a persona nei piatti; 100 g ogni 250 g di farina nella frolla',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella sua carta o in un contenitore ermetico, lontano dai cibi odorosi',
          lasts: '1-2 mesi',
        },
        { where: 'freezer', how: 'A panetti ben chiusi', lasts: '6 mesi' },
      ],
      spoiled: 'Odore di rancido o di formaggio, colore scuro in superficie, sapore pungente.',
    },
    idee: {
      pairsWith: ['salvia', 'parmigiano', 'farina', 'limone', 'pane', 'asparagi', 'tartufo'],
      dishes: [
        'Pasta burro e salvia',
        'Risotto mantecato',
        'Besciamella',
        'Frolla',
        'Burro e acciughe',
        'Burro montato',
      ],
      substitutes: [
        { use: 'olio extravergine', ratio: '80 g di olio per 100 g di burro' },
        { use: 'margarina', ratio: '1 a 1, per i dolci' },
      ],
    },
    nutrition: {
      kcal: 758,
      protein: 0.8,
      carbs: 1.1,
      fat: 83.4,
      fiber: 0,
      portion: '1 noce, 10 g',
      source: 'CREA (burro di vacca)',
    },
    lessons: ['roux-e-besciamella', 'mantecare', 'pasta-frolla'],
  },
  {
    id: 'panna',
    name: 'Panna da cucina',
    emoji: '🥛',
    category: 'uova-latticini',
    description:
      'Crema di latte, con 20-35% di grassi: si usa in cottura (UHT) o si monta a freddo (fresca, almeno 30% di grassi).',
    varieties: [
      { name: 'Fresca da montare', use: 'dolci, chantilly, mousse: va montata fredda' },
      { name: 'UHT da cucina', use: 'salse, zuppe, lasagne: regge la cottura senza impazzire' },
      { name: 'Vegetale', use: 'per chi non tollera il lattosio: stesso uso ma più dolce' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Per montare: etichetta con almeno 30% di materia grassa.', 'Per cuocere: la UHT in dispensa.'],
    },
    cucina: {
      methods: [
        { name: 'Montata a neve morbida', time: '3-4 min, con panna e ciotola ben fredde' },
        { name: 'Ridotta in padella per salse', time: '5-8 min a fuoco medio' },
        { name: 'In forno, nei gratin', time: '20-30 min' },
      ],
      dosePerPerson: '30-50 g in una salsa; 80-100 g montata come guarnizione',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresca: chiusa nella sua confezione', lasts: '1 settimana' },
        { where: 'dispensa', how: 'UHT chiusa', lasts: 'fino alla scadenza (3-4 mesi); aperta in frigo 3 giorni' },
      ],
      spoiled: 'Odore acido, grumi, siero separato che non torna.',
    },
    idee: {
      pairsWith: ['funghi', 'salmone', 'prosciutto', 'cioccolato', 'frutti di bosco', 'noce moscata'],
      dishes: ['Pasta alla panna', 'Panna cotta', 'Crema di zucca', 'Panna montata', 'Gratin di patate'],
      substitutes: [
        { use: 'latte + 1 cucchiaio di burro', ratio: '100 ml di panna' },
        { use: 'mascarpone sciolto con un po’ di latte', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 337,
      protein: 2.2,
      carbs: 3.4,
      fat: 35,
      fiber: 0,
      portion: '2 cucchiai, 30 g',
      source: 'CREA (panna fresca 35%)',
    },
  },
  {
    id: 'yogurt',
    name: 'Yogurt',
    emoji: '🥣',
    category: 'uova-latticini',
    description:
      'Latte fermentato con fermenti lattici, denso e leggermente acido. Quello bianco intero è il più versatile in cucina, anche nelle salse e negli impasti.',
    varieties: [
      { name: 'Bianco intero', use: 'salse fresche, marinate, dolci: il più gustoso' },
      { name: 'Greco', use: 'filtrato, molto denso e proteico: salsa tzatziki, colazione' },
      { name: 'Magro', use: 'colazione leggera; in cottura rilascia acqua' },
      { name: 'Alla frutta', use: 'da dessert: contiene zuccheri aggiunti' },
    ],
    allergens: ['latte'],
    priceBand: 1,
    spesa: {
      choose: ['Lista ingredienti corta: latte e fermenti.', 'Per le salse prendi il bianco senza zuccheri aggiunti.'],
      check: ['Vasetto gonfio o con siero in eccesso: lascialo.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo in salse e condimenti' },
        { name: 'Come marinata per carni (pollo, agnello)', time: '2-12 ore' },
        { name: 'Nei dolci e nei pani al posto del latte' },
      ],
      dosePerPerson: '125 g (un vasetto)',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nel vasetto, chiuso con pellicola dopo l’apertura',
          lasts: 'dopo l’apertura 3-4 giorni; la data in confezione vale da chiuso',
        },
        { where: 'freezer', how: 'Si può, ma diventa granuloso: solo per cucinare', lasts: '2 mesi' },
      ],
      spoiled: 'Muffa in superficie, odore di lievito o di acido forte: buttalo tutto, non solo la parte colpita.',
    },
    idee: {
      pairsWith: ['cetrioli', 'menta', 'miele', 'frutta fresca', 'limone', 'aglio', 'cumino'],
      dishes: [
        'Tzatziki',
        'Pollo marinato nello yogurt',
        'Salsa allo yogurt e menta',
        'Torta allo yogurt',
        'Colazione con frutta',
      ],
      substitutes: [
        { use: 'kefir', ratio: '1 a 1' },
        { use: 'panna acida o ricotta + un goccio di limone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 66,
      protein: 3.8,
      carbs: 4.3,
      fat: 3.9,
      fiber: 0,
      portion: '1 vasetto, 125 g',
      source: 'CREA (yogurt intero)',
    },
  },
  {
    id: 'ricotta',
    name: 'Ricotta',
    emoji: '🧀',
    category: 'uova-latticini',
    description:
      'Ricotta di latte vaccino: tecnicamente non è un formaggio ma un latticino, ricavato cuocendo di nuovo il siero. Bianca, morbida e delicata, per dolci e ripieni.',
    varieties: [
      { name: 'Vaccina fresca', use: 'ripieni, torte, gnocchi, a crudo sul pane' },
      { name: 'Di pecora o di bufala', use: 'più grassa e saporita: dolci siciliani, pasta' },
      { name: 'Salata o affumicata', use: 'si grattugia sulla pasta, come una ricotta stagionata' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Bianca, lucida, compatta: se è nella cestina, che sia asciutta.',
        'Preferisci quella del giorno dal casaro.',
      ],
      check: ['Troppo liquido nella vaschetta: fresca da poco; se ha odore acido è vecchia.'],
    },
    cucina: {
      methods: [
        { name: 'Setacciata a crudo per ripieni e creme', time: '2 min' },
        { name: 'Al forno nei ravioli e nelle lasagne', time: '25-30 min' },
        { name: 'Con la pasta, sciolta con acqua di cottura', time: '1 min' },
      ],
      dosePerPerson: '80-100 g come condimento; 150 g in un ripieno',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella sua vaschetta chiusa, poi in un contenitore con coperchio',
          lasts: '2-3 giorni dopo l’apertura',
        },
        { where: 'freezer', how: 'Si può, ma cambia consistenza: solo per cuocere', lasts: '2 mesi' },
      ],
      spoiled: 'Odore acido o amaro, macchie gialle o rosa, superficie viscida.',
    },
    idee: {
      pairsWith: ['spinaci', 'limone', 'miele', 'cacao', 'pomodori', 'basilico', 'pasta'],
      dishes: ['Ravioli di ricotta e spinaci', 'Pasta e ricotta', 'Crostata di ricotta', 'Gnudi', 'Cannoli'],
      substitutes: [
        { use: 'mascarpone + yogurt', ratio: '1 a 1' },
        { use: 'quark o formaggio fresco spalmabile', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 146,
      protein: 8.8,
      carbs: 3.5,
      fat: 10.9,
      fiber: 0,
      portion: '80 g',
      source: 'CREA (ricotta di vacca)',
    },
  },
  {
    id: 'mascarpone',
    name: 'Mascarpone',
    emoji: '🥛',
    category: 'uova-latticini',
    description:
      'Crema densa ottenuta dalla panna acidificata con acido tartarico o limone: dolce, cremosissimo, di origine lombarda. Base del tiramisù.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Bianco-avorio, liscio, senza liquido sul fondo.',
        'Lista ingredienti: solo panna e (eventualmente) acido.',
      ],
      check: ['Se è granuloso o molto liquido ha perso freschezza.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo con uova e zucchero nelle creme (tiramisù)' },
        { name: 'In pasta o risotti, a fine cottura', time: 'fuori dal fuoco' },
        { name: 'Nelle torte e nei ripieni' },
      ],
      dosePerPerson: '30 g in una salsa; 100 g in un dolce',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella vaschetta, chiusa bene, con una pellicola sopra dopo l’apertura',
          lasts: '3-5 giorni dopo l’apertura',
        },
      ],
      spoiled: 'Odore acido, siero giallo che non rientra, muffa.',
    },
    idee: {
      pairsWith: ['caffè', 'cacao', 'uova', 'frutti di bosco', 'speck', 'gorgonzola', 'pasta'],
      dishes: ['Tiramisù', 'Pasta mascarpone e speck', 'Crema al mascarpone', 'Risotto mantecato col mascarpone'],
      substitutes: [
        { use: 'panna montata + ricotta', ratio: 'metà e metà' },
        { use: 'formaggio fresco spalmabile', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 455,
      protein: 4.8,
      carbs: 4.8,
      fat: 46.8,
      fiber: 0,
      portion: '30 g',
      source: 'CREA (mascarpone)',
    },
  },
  {
    id: 'kefir',
    name: 'Kefir',
    emoji: '🥛',
    category: 'uova-latticini',
    description:
      'Latte fermentato liquido, leggermente frizzante, con fermenti e lieviti. Più liquido dello yogurt e di sapore più acidulo.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Ingredienti: latte e fermenti (grani di kefir).', 'Bianco, senza zuccheri aggiunti.'],
      check: ['Bottiglia gonfia: è normale una leggera frizzantezza, ma non un tappo che salta.'],
    },
    cucina: {
      methods: [
        { name: 'Da bere freddo, a colazione o come spuntino' },
        { name: 'Frullato con frutta' },
        { name: 'Al posto del latticello nei pani e nei pancake' },
      ],
      dosePerPerson: '150-200 ml',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella bottiglia chiusa; agita prima di servire',
          lasts: 'fino alla data, 4-5 giorni dopo l’apertura',
        },
      ],
      spoiled: 'Odore di lievito molto forte, muffe, o sapore amaro.',
    },
    idee: {
      pairsWith: ['frutta', 'avena', 'miele', 'cetrioli', 'aneto', 'noci'],
      dishes: [
        'Frullato di kefir e frutti di bosco',
        'Pancake al kefir',
        'Salsa fredda con aneto',
        'Zuppa fredda di cetrioli',
      ],
      substitutes: [{ use: 'yogurt + un po’ d’acqua', ratio: '2 parti a 1' }],
    },
    nutrition: {
      kcal: 50,
      protein: 3.4,
      carbs: 4.4,
      fat: 2,
      fiber: 0,
      portion: '1 bicchiere, 200 g',
      source: 'Valori medi di etichetta del kefir intero (non nella tabella CREA)',
    },
  },
]
