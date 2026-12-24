// Glossario: pesce, molluschi e crostacei (CU4 part A).
//
// Sources: no web lookup was done for this file. Content is general Italian kitchen knowledge;
// nutrition numbers are from memory of the CREA (ex INRAN) Tabelle di composizione degli alimenti,
// per 100 g of edible part (without bones, head, shell), RAW. Stoccafisso is dried. Not verified
// online. Other references: Ministero della Salute (fish cooked to 63 C core, raw fish freezing at
// -20 C for 24 h before eating raw, fridge 0-4 C, freezer -18 C), Il Cucchiaio d'Argento and
// Giallozafferano cooking pages, Visit Trentino and Provincia di Trento (trota, salmerino, coregone
// from the lakes and fish farms of Trentino). Times are practical averages.
// Allergens: pesce, crostacei, molluschi (EU 14).
import type { Food } from '../foods'

export const PESCE: readonly Food[] = [
  {
    id: 'orata',
    name: 'Orata',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce di mare e d’allevamento dalla polpa bianca, soda e delicata, con pochissime lische. Ottima intera al forno o al sale, e in filetti in padella.',
    allergens: ['pesce'],
    varieties: [
      { name: 'Intera (300-500 g)', use: 'al forno, al cartoccio, al sale: una porzione per persona' },
      { name: 'Filetti', use: 'padella dal lato della pelle, 3-4 minuti' },
      { name: 'Selvatica', use: 'più saporita e più cara: alla griglia o al forno' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Occhio vivo, lucido e convesso; branchie rosso vivo; pelle lucida con riflessi dorati; carne soda che torna indietro al tatto.',
        'Odore di mare, non di pesce.',
      ],
      check: ['Occhio opaco e infossato, branchie grigie o brune, pelle opaca, addome molle.'],
    },
    cucina: {
      methods: [
        { name: 'Intera al forno con patate e olive', time: '25-30 min a 200 °C' },
        { name: 'In crosta di sale', time: '30-35 min a 200 °C' },
        { name: 'Filetti in padella, lato pelle', time: '3-4 min + 1' },
        { name: 'Al cartoccio con pomodorini', time: '20-25 min a 190 °C' },
      ],
      dosePerPerson: '1 orata da 300-400 g intera; 150-180 g di filetti',
      waste: 'Intera: circa 50% (testa, lische, pelle)',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Eviscerata, sul ghiaccio o in un contenitore chiuso, nella parte più fredda',
          lasts: '1 giorno',
        },
        { where: 'freezer', how: 'Eviscerata e asciutta, in sacchetto senza aria', lasts: '3-4 mesi' },
      ],
      spoiled: 'Odore forte e di ammoniaca, branchie grigie, polpa molle che resta incavata alla pressione.',
    },
    idee: {
      pairsWith: ['limone', 'prezzemolo', 'patate', 'pomodorini', 'olive', 'vino bianco', 'finocchi'],
      dishes: [
        'Orata al forno con patate',
        'Orata al sale',
        'Orata al cartoccio',
        'Filetti all’acqua pazza',
        'Orata alla griglia',
      ],
      substitutes: [
        { use: 'branzino', ratio: '1 a 1' },
        { use: 'dentice o sarago', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 121,
      protein: 19.8,
      carbs: 0,
      fat: 4.2,
      fiber: 0,
      portion: '150 g di filetto (circa 180 kcal)',
      source: 'approssimato (CREA, orata), da memoria',
    },
    lessons: ['squamare-ed-eviscerare', 'sfilettare-pesce-tondo', 'al-forno-e-arrosto'],
  },
  {
    id: 'branzino',
    name: 'Branzino (spigola)',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Chiamato anche spigola o ragno: pesce di mare e di allevamento con polpa bianca, magra e delicata. Una delle scelte più comode per iniziare a cucinare il pesce.',
    allergens: ['pesce'],
    varieties: [
      { name: 'Intero (300-600 g)', use: 'al forno, al sale, alla griglia, al cartoccio' },
      { name: 'Filetti', use: 'padella, vapore, crudo (previo abbattimento)' },
      { name: 'Selvatico', use: 'più saporito e raro: semplice, con olio e limone' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Occhio vivo e lucido, branchie rosso vivo, pelle argentea con riflessi, carne soda.',
        'Odore di mare, delicato.',
      ],
      check: ['Occhio opaco e incavato, branchie scure, polpa che resta segnata dal dito.'],
    },
    cucina: {
      methods: [
        { name: 'Intero al forno con patate e erbe', time: '25-30 min a 200 °C' },
        { name: 'In crosta di sale', time: '30-35 min a 200 °C' },
        { name: 'Filetti in padella, lato pelle', time: '3-4 min + 1' },
        { name: 'Al vapore con zenzero', time: '8-10 min' },
      ],
      dosePerPerson: '1 pesce da 300-400 g intero; 150-180 g di filetti',
      waste: 'Intero: circa 50-55%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Eviscerato, in contenitore chiuso, nella parte più fredda', lasts: '1 giorno' },
        { where: 'freezer', how: 'Eviscerato e asciutto, in sacchetto senza aria', lasts: '3-4 mesi' },
      ],
      spoiled: 'Odore forte di ammoniaca, branchie grigie, polpa molle.',
    },
    idee: {
      pairsWith: ['limone', 'finocchio', 'olive', 'pomodorini', 'prezzemolo', 'vino bianco', 'capperi'],
      dishes: [
        'Branzino al sale',
        'Branzino al forno',
        'Branzino all’acqua pazza',
        'Filetti di branzino con carciofi',
        'Carpaccio di branzino',
      ],
      substitutes: [
        { use: 'orata', ratio: '1 a 1' },
        { use: 'dentice o trota (per filetti)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 82,
      protein: 16.5,
      carbs: 0,
      fat: 2.0,
      fiber: 0,
      portion: '150 g di filetto (circa 125 kcal)',
      source: 'approssimato (CREA, spigola), da memoria',
    },
    lessons: ['squamare-ed-eviscerare', 'sfilettare-pesce-tondo', 'al-forno-e-arrosto', 'cottura-al-vapore'],
  },
  {
    id: 'calamari',
    name: 'Calamari',
    emoji: '🦑',
    category: 'pesce',
    description:
      'Molluschi cefalopodi con corpo cilindrico, tentacoli e pinne: teneri se cotti pochissimo o a lungo, gommosi nel mezzo. I più piccoli (calamaretti) si friggono interi.',
    allergens: ['molluschi'],
    varieties: [
      { name: 'Calamari grandi', use: 'ripieni al forno, in umido, grigliati in anelli' },
      { name: 'Calamaretti', use: 'fritti interi, in padella, nei risotti' },
      { name: 'Totani', use: 'simili ma più grandi e duri: ripieni, in umido' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Corpo lucido, color rosato-avorio con macchie rosse brillanti; occhi vivi; tentacoli tutti interi.',
        'Odore di mare. Già puliti dal pescivendolo, ma meglio interi.',
      ],
      check: ['Colore giallastro o opaco, polpa molle, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Anelli fritti in pastella o farina e semola', time: '2-3 min a 180 °C' },
        { name: 'Alla piastra o in padella molto calda', time: '1-2 min per lato' },
        { name: 'In umido con pomodoro e prezzemolo', time: '35-45 min (o 3-4 min e basta)' },
        { name: 'Ripieni al forno', time: '25-30 min a 190 °C' },
      ],
      dosePerPerson: '150-200 g puliti',
      rawToCooked: 'Perdono circa il 30% del peso; si accorciano e induriscono se cotti oltre 5 minuti',
      waste: 'Circa 20-30% (testa, intestino, penna)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Puliti, in un contenitore chiuso con ghiaccio sotto', lasts: '1 giorno' },
        { where: 'freezer', how: 'Interi o in anelli, crudi', lasts: '4-6 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, pelle appiccicosa e giallastra, carne molle.',
    },
    idee: {
      pairsWith: ['pomodoro', 'prezzemolo', 'limone', 'aglio', 'peperoncino', 'piselli', 'patate', 'riso'],
      dishes: [
        'Frittura di calamari',
        'Calamari ripieni',
        'Calamari in umido',
        'Linguine ai calamari',
        'Calamari alla griglia',
      ],
      substitutes: [
        { use: 'seppie', ratio: '1 a 1 (più dure)' },
        { use: 'totani', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 68,
      protein: 12.6,
      carbs: 1.5,
      fat: 1.7,
      fiber: 0,
      portion: '150 g puliti (circa 100 kcal)',
      source: 'approssimato (CREA, calamaro), da memoria',
    },
    lessons: ['pulire-calamari-e-seppie', 'frittura', 'stufare'],
  },
  {
    id: 'seppie',
    name: 'Seppie',
    emoji: '🦑',
    category: 'pesce',
    description:
      'Molluschi con un osso interno (osso di seppia) e la sacca dell’inchiostro nero: per i risotti, la pasta e il piatto veneto “seppie al nero con polenta”.',
    allergens: ['molluschi'],
    varieties: [
      { name: 'Seppie grandi', use: 'in umido, al nero, alla griglia a strisce' },
      { name: 'Seppioline', use: 'alla griglia o in padella, nei risotti' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Corpo ben pieno, lucido, color avorio, occhi vivi; sacca dell’inchiostro intatta.',
        'Si chiede al pescivendolo di non romperla.',
      ],
      check: ['Colore grigio e opaco, odore forte, corpo molle.'],
    },
    cucina: {
      methods: [
        { name: 'In umido con piselli o bietole', time: '40-50 min' },
        { name: 'Al nero (con la sacca) con polenta o risotto', time: '45-50 min' },
        { name: 'Alla piastra a strisce, in padella calda', time: '3-4 min' },
      ],
      dosePerPerson: '200 g da pulire',
      rawToCooked: 'Perdono circa il 30% del peso',
      waste: 'Circa 30-40% (osso, testa, interiora)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Pulite, in contenitore chiuso, nella parte più fredda', lasts: '1 giorno' },
        { where: 'freezer', how: 'Pulite, crude', lasts: '4-6 mesi' },
      ],
      spoiled: 'Odore forte di ammoniaca, pelle appiccicosa, carne molle.',
    },
    idee: {
      pairsWith: ['piselli', 'bietole', 'polenta', 'pomodoro', 'prezzemolo', 'vino bianco', 'riso'],
      dishes: [
        'Seppie al nero con polenta',
        'Risotto al nero di seppia',
        'Seppie con piselli',
        'Seppie alla griglia',
        'Pasta al nero',
      ],
      substitutes: [
        { use: 'calamari (più teneri)', ratio: '1 a 1' },
        { use: 'polpo', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 72,
      protein: 14.0,
      carbs: 0.7,
      fat: 0.7,
      fiber: 0,
      portion: '150 g puliti (circa 105 kcal)',
      source: 'approssimato (CREA, seppia), da memoria',
    },
    lessons: ['pulire-calamari-e-seppie', 'stufare'],
  },
  {
    id: 'cozze',
    name: 'Cozze',
    emoji: '🦪',
    category: 'pesce',
    description:
      'Molluschi bivalvi dalla conchiglia scura, economici e saporiti: si aprono al calore. Sempre vive all’acquisto e da buttare quelle che restano chiuse dopo la cottura.',
    allergens: ['molluschi'],
    priceBand: 1,
    spesa: {
      choose: [
        'Gusci chiusi, lucidi e pesanti; se qualcuna è aperta, deve chiudersi toccandola.',
        'Odore fresco di mare. Si usano in giornata.',
      ],
      check: ['Gusci rotti, cozze aperte che non si chiudono, odore sgradevole, tanti gusci vuoti pesanti di fango.'],
    },
    cucina: {
      methods: [
        { name: 'Impepata o sautè: in padella coperta con aglio e prezzemolo', time: '4-6 min finché si aprono' },
        { name: 'Gratinate con pangrattato', time: '10-12 min a 200 °C' },
        { name: 'Nei sughi e nelle zuppe di pesce', time: 'ultimi 5 min' },
      ],
      dosePerPerson: '500-700 g con il guscio',
      rawToCooked: 'La resa di polpa è circa il 25-30% del peso',
      waste: 'Circa 70-75% (guscio); quelle che non si aprono si buttano',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella retina o in un recipiente aperto, coperte da un panno umido, mai in acqua dolce né in sacchetto di plastica chiuso',
          lasts: '1 giorno',
        },
      ],
      spoiled: 'Cozze morte (aperte e non si chiudono), odore forte di putrido: tossiche, da buttare.',
    },
    idee: {
      pairsWith: ['aglio', 'prezzemolo', 'limone', 'vino bianco', 'pomodoro', 'pepe nero', 'pane'],
      dishes: ['Impepata di cozze', 'Cozze gratinate', 'Zuppa di cozze', 'Spaghetti alle cozze', 'Cozze alla marinara'],
      substitutes: [{ use: 'vongole', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 66,
      protein: 11.7,
      carbs: 2.2,
      fat: 2.7,
      fiber: 0,
      portion: '100 g di polpa (circa 400 g con il guscio)',
      source: 'approssimato (CREA, cozze), da memoria',
    },
    lessons: ['pulire-cozze-e-vongole', 'cottura-al-vapore'],
  },
  {
    id: 'vongole',
    name: 'Vongole',
    emoji: '🦪',
    category: 'pesce',
    description:
      'Bivalvi di mare dolci e sabbiosi: le vongole veraci sono le più pregiate. Si lasciano spurgare in acqua salata prima di cucinarle.',
    allergens: ['molluschi'],
    varieties: [
      { name: 'Vongole veraci', use: 'spaghetti alle vongole, sautè: le migliori' },
      { name: 'Vongole comuni (lupini)', use: 'più piccole e meno care: spaghetti, zuppe' },
      { name: 'Telline', use: 'minuscole: risotti e zuppe, tradizionali romane' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Gusci chiusi, pesanti e con odore di mare; se aperte, si chiudono toccandole.',
        'Vengono vendute con certificazione sanitaria e depurate.',
      ],
      check: ['Gusci rotti o aperti che non si chiudono, odore forte, sabbia in eccesso.'],
    },
    cucina: {
      methods: [
        { name: 'Spurgate 1-2 ore in acqua salata (35 g/l), poi aperte in padella coperta', time: '4-6 min' },
        { name: 'Sautè con aglio, olio e prezzemolo', time: '5 min' },
        { name: 'Nel sugo per gli spaghetti, aggiunte a fine cottura', time: 'ultimi 3-4 min' },
      ],
      dosePerPerson: '300-500 g con il guscio',
      waste: 'Circa 75% (guscio); quelle che non si aprono si buttano',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un contenitore aperto coperto da un panno umido; mai in acqua dolce',
          lasts: '1 giorno',
        },
      ],
      spoiled: 'Odore forte, vongole aperte che non si chiudono: da buttare.',
    },
    idee: {
      pairsWith: ['aglio', 'prezzemolo', 'vino bianco', 'peperoncino', 'pomodorini', 'limone', 'spaghetti'],
      dishes: ['Spaghetti alle vongole', 'Sautè di vongole', 'Zuppa di vongole', 'Risotto alle vongole'],
      substitutes: [
        { use: 'cozze (più grasse)', ratio: '1 a 1' },
        { use: 'telline o lupini', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 72,
      protein: 10.2,
      carbs: 2.9,
      fat: 2.5,
      fiber: 0,
      portion: '100 g di polpa (circa 350 g con il guscio)',
      source: 'approssimato (CREA, vongole), da memoria',
    },
    lessons: ['pulire-cozze-e-vongole', 'saltare', 'mantecare'],
  },
  {
    id: 'salmone',
    name: 'Salmone',
    emoji: '🍣',
    category: 'pesce',
    description:
      'Pesce grasso dalla polpa arancione e dal sapore pieno: oggi quasi sempre d’allevamento (norvegese, scozzese). Si mangia al forno, in padella, affumicato o crudo (previo abbattimento).',
    allergens: ['pesce'],
    priceBand: 2,
    spesa: {
      choose: [
        'Polpa rosa-arancio brillante e uniforme, con venature bianche sottili; sodo, lucido.',
        'Per il crudo, solo pesce abbattuto indicato per essere consumato crudo.',
      ],
      check: ['Colore opaco, bordi secchi o scuri, odore forte di pesce.'],
    },
    cucina: {
      methods: [
        { name: 'Filetto in padella, lato pelle', time: '4-5 min + 2' },
        { name: 'Al forno con limone ed erbe', time: '12-15 min a 200 °C' },
        { name: 'Al vapore o in carta', time: '10-12 min' },
        { name: 'Marinato (gravlax) con sale e zucchero', time: '24-48 ore in frigo' },
      ],
      dosePerPerson: '150-180 g di filetto',
      waste: 'Circa 15% (pelle, lische a spillo, parte scura)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Il filetto in contenitore chiuso, nella parte più fredda', lasts: '1-2 giorni' },
        { where: 'freezer', how: 'Il filetto, sotto vuoto o ben avvolto', lasts: '3 mesi' },
      ],
      spoiled: 'Odore forte e di ammoniaca, polpa molle, colore grigio, pellicola viscida.',
    },
    idee: {
      pairsWith: ['limone', 'aneto', 'salsa di soia', 'zenzero', 'finocchi', 'avocado', 'riso', 'patate'],
      dishes: [
        'Salmone al forno',
        'Salmone alla piastra',
        'Pasta al salmone',
        'Poke bowl',
        'Gravlax',
        'Tartare di salmone',
      ],
      substitutes: [
        { use: 'trota salmonata', ratio: '1 a 1' },
        { use: 'tonno fresco', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 185,
      protein: 18.4,
      carbs: 0,
      fat: 12.0,
      fiber: 0,
      portion: '150 g di filetto (circa 280 kcal)',
      source: 'approssimato (CREA, salmone), da memoria',
    },
    lessons: ['griglia-e-piastra', 'al-forno-e-arrosto'],
  },
  {
    id: 'tonno',
    name: 'Tonno fresco',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce azzurro di mare dalla carne rossa e soda: si mangia scottato fuori e rosa dentro, o come bistecca alla piastra. Meglio non cuocerlo troppo.',
    allergens: ['pesce'],
    priceBand: 3,
    spesa: {
      choose: [
        'Carne rosso vivo e uniforme, lucida, senza aloni scuri o marroni; filetto o tranci spessi.',
        'Per il tataki e il crudo, solo se indicato per il consumo crudo.',
      ],
      check: ['Colore brunastro o opaco, odore forte, carne molle.'],
    },
    cucina: {
      methods: [
        { name: 'Tranci scottati alla piastra, rosa dentro', time: '1-2 min per lato' },
        { name: 'In umido con pomodoro e olive', time: '15-20 min' },
        { name: 'Tataki (scottato e affettato)', time: '1 min per lato' },
      ],
      dosePerPerson: '150 g di trancio',
      waste: 'Poco, la parte scura',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In contenitore chiuso, nella parte più fredda', lasts: '1 giorno' },
        { where: 'freezer', how: 'Tranci sottovuoto', lasts: '3 mesi' },
      ],
      spoiled: 'Colore brunastro, odore forte o di ammoniaca, polpa molle.',
    },
    idee: {
      pairsWith: ['sesamo', 'salsa di soia', 'zenzero', 'pomodorini', 'olive', 'capperi', 'limone'],
      dishes: [
        'Tonno scottato in crosta di sesamo',
        'Tonno alla siciliana',
        'Tataki di tonno',
        'Spaghetti al tonno fresco',
        'Tartare di tonno',
      ],
      substitutes: [
        { use: 'pesce spada', ratio: '1 a 1' },
        { use: 'salmone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 159,
      protein: 21.5,
      carbs: 0,
      fat: 8.0,
      fiber: 0,
      portion: '150 g di trancio (circa 240 kcal)',
      source: 'approssimato (CREA, tonno fresco), da memoria',
    },
    lessons: ['griglia-e-piastra', 'rosolare'],
  },
  {
    id: 'merluzzo',
    name: 'Merluzzo',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce bianco, magro e delicato, usato fresco o surgelato in filetti. Da non confondere con baccalà e stoccafisso, che sono lo stesso pesce conservato.',
    allergens: ['pesce'],
    priceBand: 1,
    spesa: {
      choose: [
        'Filetti bianchi e traslucidi, sodi; i surgelati sono una scelta valida e pratica.',
        'Fresco: odore di mare e occhio vivo.',
      ],
    },
    cucina: {
      methods: [
        { name: 'In padella con burro o olio', time: '3-4 min per lato' },
        { name: 'Al forno con pomodorini', time: '15-18 min a 190 °C' },
        { name: 'Al vapore', time: '8-10 min' },
        { name: 'Fritto in pastella', time: '3-4 min' },
      ],
      dosePerPerson: '150-180 g di filetto',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Il filetto fresco in contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'I filetti, ben avvolti', lasts: '3-6 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, polpa molle e sfaldata, liquido torbido.',
    },
    idee: {
      pairsWith: ['limone', 'prezzemolo', 'patate', 'pomodorini', 'olive', 'burro'],
      dishes: [
        'Merluzzo al forno',
        'Filetti di merluzzo in padella',
        'Fish and chips',
        'Merluzzo all’acqua pazza',
        'Zuppa di pesce',
      ],
      substitutes: [
        { use: 'nasello o platessa', ratio: '1 a 1' },
        { use: 'trota', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 71,
      protein: 17.0,
      carbs: 0,
      fat: 0.3,
      fiber: 0,
      portion: '150 g di filetto (circa 105 kcal)',
      source: 'approssimato (CREA, merluzzo), da memoria',
    },
    lessons: ['cottura-al-vapore', 'al-forno-e-arrosto'],
  },
  {
    id: 'baccala',
    name: 'Baccalà e stoccafisso',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Merluzzo conservato: il baccalà è salato, lo stoccafisso essiccato all’aria. In Veneto e in Trentino sono piatti di tradizione (baccalà mantecato, baccalà alla vicentina).',
    allergens: ['pesce'],
    varieties: [
      { name: 'Baccalà salato', use: 'da dissalare 24-48 ore: mantecato, alla vicentina, fritto' },
      {
        name: 'Stoccafisso essiccato',
        use: 'da ammollare 2-3 giorni: baccalà alla vicentina (in Veneto è “baccalà”), ragù',
      },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Pezzo spesso e bianco, soda, senza macchie giallastre.',
        'Meglio già ammollato dal pescivendolo, in cassetta di acqua.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Dissalato o ammollato in acqua fredda cambiata ogni 6-8 ore', time: '24-72 ore' },
        { name: 'Baccalà mantecato: lessato e montato con olio', time: '30 min + 15 di montatura' },
        { name: 'Alla vicentina con cipolla e latte', time: '3-4 ore a fuoco lento' },
        { name: 'Fritto', time: '4-5 min' },
      ],
      dosePerPerson: '150-200 g già ammollato',
      waste: 'Pelle e lische dopo l’ammollo',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Secco: in un luogo fresco e asciutto', lasts: 'mesi' },
        { where: 'frigo', how: 'Ammollato e cotto, in contenitore chiuso', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'Ammollato, in porzioni', lasts: '3 mesi' },
      ],
      spoiled: 'Odore forte e sgradevole, macchie gialle o rossastre, muffa.',
    },
    idee: {
      pairsWith: ['patate', 'latte', 'cipolle', 'olive', 'pomodoro', 'prezzemolo', 'polenta'],
      dishes: [
        'Baccalà mantecato',
        'Baccalà alla vicentina',
        'Baccalà fritto',
        'Baccalà con polenta',
        'Stoccafisso alla ligure',
      ],
      substitutes: [{ use: 'merluzzo fresco (più delicato)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 290,
      protein: 63.0,
      carbs: 0,
      fat: 1.0,
      fiber: 0,
      portion: '40 g di secco (circa 115 kcal, 150 g ammollato)',
      source: 'approssimato (CREA, stoccafisso secco), da memoria; ammollato circa 80-100 kcal',
    },
    lessons: ['lessare-e-bollire', 'stufare'],
  },
  {
    id: 'trota',
    name: 'Trota',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Il pesce d’acqua dolce del Trentino per eccellenza: trote iridee e fario dei fiumi e degli allevamenti di montagna. Polpa chiara o salmonata, delicata e con poche lische.',
    allergens: ['pesce'],
    varieties: [
      { name: 'Trota iridea', use: 'comune, d’allevamento: forno, padella, griglia' },
      { name: 'Trota fario (selvatica)', use: 'più rara e saporita: alla griglia, semplice' },
      { name: 'Trota salmonata', use: 'polpa rosata: in padella, affumicata, in carpaccio' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Occhio vivo e lucido, branchie rosso vivo, pelle con riflessi; di allevamento locale del Trentino.',
        'Intera da 250-350 g o in filetti.',
      ],
      check: ['Occhio opaco, branchie scure, carne molle, odore di fango forte.'],
    },
    cucina: {
      methods: [
        { name: 'Intera al forno con burro, salvia e limone', time: '20-25 min a 200 °C' },
        { name: 'In padella con burro e mandorle (alla mugnaia)', time: '4-5 min per lato' },
        { name: 'Alla griglia con erbe', time: '4-5 min per lato' },
        { name: 'Al cartoccio', time: '18-20 min a 190 °C' },
      ],
      dosePerPerson: '1 trota da 250-300 g intera; 150 g di filetti',
      waste: 'Intera: circa 45-50%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Eviscerata, in contenitore chiuso, nella parte più fredda', lasts: '1 giorno' },
        { where: 'freezer', how: 'Eviscerata, in sacchetto senza aria', lasts: '3 mesi' },
      ],
      spoiled: 'Odore forte di fango o ammoniaca, branchie grigie, polpa molle.',
    },
    idee: {
      pairsWith: ['burro', 'salvia', 'limone', 'mandorle', 'erbe di montagna', 'patate', 'finocchi'],
      dishes: ['Trota alla mugnaia', 'Trota al forno', 'Trota al cartoccio', 'Trota in carpione', 'Trota affumicata'],
      substitutes: [
        { use: 'salmerino o coregone', ratio: '1 a 1' },
        { use: 'branzino', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 126,
      protein: 18.0,
      carbs: 0,
      fat: 5.5,
      fiber: 0,
      portion: '150 g di filetto (circa 190 kcal)',
      source: 'approssimato (CREA, trota), da memoria',
    },
    lessons: ['squamare-ed-eviscerare', 'sfilettare-pesce-tondo', 'al-forno-e-arrosto'],
  },
  {
    id: 'salmerino',
    name: 'Salmerino alpino',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce dei laghi e dei torrenti di montagna del Trentino-Alto Adige: parente della trota, più delicato e grasso, spesso allevato in acqua fredda.',
    allergens: ['pesce'],
    priceBand: 2,
    spesa: {
      choose: [
        'Pelle lucida con puntini chiari, branchie rosso vivo, carne sodo e rosa.',
        'Da allevamenti trentini e alto-atesini, o con indicazione dell’origine.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Intero al forno con erbe', time: '18-20 min a 200 °C' },
        { name: 'Filetti in padella con burro', time: '3-4 min per lato' },
        { name: 'Affumicato o marinato', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '1 pesce da 250 g intero; 150 g di filetti',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Eviscerato, in contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'In sacchetto senza aria', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, polpa molle, branchie grigie.',
    },
    idee: {
      pairsWith: ['burro', 'limone', 'erbe aromatiche', 'patate', 'mandorle', 'finocchio'],
      dishes: [
        'Salmerino al burro e salvia',
        'Salmerino al forno',
        'Salmerino affumicato',
        'Filetti di salmerino con verdure',
      ],
      substitutes: [
        { use: 'trota', ratio: '1 a 1' },
        { use: 'coregone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 130,
      protein: 19.0,
      carbs: 0,
      fat: 6.0,
      fiber: 0,
      portion: '150 g di filetto (circa 195 kcal)',
      source: 'approssimato (tabelle di pesci di acqua dolce, simile alla trota), da memoria',
    },
    lessons: ['sfilettare-pesce-tondo', 'al-forno-e-arrosto'],
  },
  {
    id: 'coregone',
    name: 'Coregone (lavarello)',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce di lago (Garda, Iseo, Maggiore) e di alcuni laghi trentini: carne bianca, delicata e poco grassa. Ottimo in filetti in padella o al forno.',
    allergens: ['pesce'],
    priceBand: 2,
    spesa: {
      choose: ['Pelle argentea, occhio vivo, carne soda; filetti bianchi e lucidi.'],
    },
    cucina: {
      methods: [
        { name: 'Filetti in padella con burro e limone', time: '3-4 min per lato' },
        { name: 'Al forno con patate', time: '15-20 min a 190 °C' },
        { name: 'In carpione (fritto e marinato)', time: '5 min + marinatura' },
      ],
      dosePerPerson: '150-180 g di filetto',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Filetti ben avvolti', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, carne molle.',
    },
    idee: {
      pairsWith: ['limone', 'burro', 'prezzemolo', 'patate', 'capperi', 'erbe di lago'],
      dishes: ['Coregone al burro e salvia', 'Coregone in carpione', 'Filetti al forno', 'Risotto con coregone'],
      substitutes: [{ use: 'persico o trota', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 105,
      protein: 18.5,
      carbs: 0,
      fat: 3.5,
      fiber: 0,
      portion: '150 g di filetto (circa 160 kcal)',
      source: 'approssimato (tabelle di pesci di lago), da memoria',
    },
    lessons: ['sfilettare-pesce-tondo'],
  },
  {
    id: 'sardine',
    name: 'Sardine',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce azzurro piccolo, economico e ricco di omega 3. Si mangia fresco alla griglia, in saor o a beccafico, e in scatola.',
    allergens: ['pesce'],
    priceBand: 1,
    spesa: {
      choose: ['Pelle lucida e argentea, occhio vivo, corpo sodo e intero; odore di mare.'],
      check: ['Ventre aperto o rotto, odore forte, colore spento.'],
    },
    cucina: {
      methods: [
        { name: 'Alla griglia o in padella, intere', time: '3-4 min per lato' },
        { name: 'A beccafico (aperte e farcite con pangrattato)', time: '15-18 min a 190 °C' },
        { name: 'In saor (fritte e marinate con cipolle)', time: '3 min + marinatura 1-2 giorni' },
      ],
      dosePerPerson: '200 g intere (3-5 sardine)',
      waste: 'Circa 40% (testa, lische, interiora)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Eviscerate, in contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Eviscerate, in sacchetto', lasts: '3 mesi' },
      ],
      spoiled: 'Odore forte, pelle opaca e molle, ventre rotto.',
    },
    idee: {
      pairsWith: ['limone', 'pangrattato', 'cipolle', 'uvetta', 'pinoli', 'prezzemolo'],
      dishes: ['Sarde a beccafico', 'Sarde in saor', 'Sarde alla griglia', 'Pasta con le sarde', 'Sarde sott’olio'],
      substitutes: [{ use: 'alici o sgombro', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 129,
      protein: 18.0,
      carbs: 0,
      fat: 6.0,
      fiber: 0,
      portion: '200 g intere (circa 150 g di polpa)',
      source: 'approssimato (CREA, sardina), da memoria',
    },
    lessons: ['griglia-e-piastra', 'frittura', 'squamare-ed-eviscerare'],
  },
  {
    id: 'acciughe',
    name: 'Acciughe (alici)',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce azzurro piccolo e sapido: fresche si friggono e si marinano, sotto sale o sott’olio sono un ingrediente di sapore per salse e sughi.',
    allergens: ['pesce'],
    varieties: [
      { name: 'Fresche (alici)', use: 'fritte, marinate al limone, al forno' },
      { name: 'Sotto sale', use: 'da sciacquare e diliscare: bagna cauda, salse, soffritti' },
      { name: 'Sott’olio (filetti)', use: 'si sciolgono nell’olio caldo: soffritti, pasta, pizza' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Fresche: pelle argentea e lucida, occhio vivo, corpo rigido.',
        'Sotto sale: in barattolo con sale pulito; sott’olio: filetti rosa-bruni nell’olio.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Fresche fritte infarinate', time: '2-3 min' },
        { name: 'Marinate crude con limone', time: '3-4 ore in frigo' },
        { name: 'Sciolte nell’olio come base di salse e sughi', time: '2-3 min' },
      ],
      dosePerPerson: '150-200 g fresche; 2-3 filetti come condimento',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresche, in contenitore chiuso', lasts: '1 giorno' },
        { where: 'dispensa', how: 'Sott’olio o sotto sale non aperte', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Aperte: coperte d’olio in barattolo', lasts: '2-3 settimane' },
      ],
      spoiled: 'Fresche: odore forte, colore opaco. Sott’olio: odore rancido, olio torbido.',
    },
    idee: {
      pairsWith: ['limone', 'aglio', 'prezzemolo', 'burro', 'olive', 'capperi', 'pomodoro', 'peperoncino'],
      dishes: ['Alici fritte', 'Alici marinate', 'Bagna cauda', 'Spaghetti alla puttanesca', 'Pizza napoletana'],
      substitutes: [{ use: 'sardine', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 96,
      protein: 16.8,
      carbs: 0,
      fat: 2.6,
      fiber: 0,
      portion: '150 g di alici fresche (circa 145 kcal)',
      source: 'approssimato (CREA, alice fresca), da memoria; sott’olio circa 200 kcal',
    },
    lessons: ['frittura'],
  },
  {
    id: 'gamberi',
    name: 'Gamberi',
    emoji: '🦐',
    category: 'pesce',
    description:
      'Crostacei dolci e delicati: rosa, rossi di Mazara o grigi del Mediterraneo. Si cuociono pochissimo e diventano gommosi se esagerati.',
    allergens: ['crostacei'],
    varieties: [
      { name: 'Gamberi rossi di Mazara', use: 'crudi o appena scottati, i più pregiati' },
      { name: 'Gamberoni', use: 'alla griglia, al forno, in padella' },
      { name: 'Gamberetti sgusciati', use: 'insalate, risotti, sughi di pasta' },
      { name: 'Surgelati', use: 'pratici, ben scongelati in frigo: ottimi per sughi e risotti' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Fresco: corazza lucida e attaccata alla polpa, odore di mare, testa intatta e non annerita.',
        'I surgelati: senza glassatura eccessiva.',
      ],
      check: ['Testa nera o molle, odore forte di ammoniaca, corazza opaca.'],
    },
    cucina: {
      methods: [
        { name: 'In padella con aglio e prezzemolo', time: '2-3 min per lato' },
        { name: 'Alla griglia', time: '2-3 min per lato' },
        { name: 'Lessati nel court-bouillon', time: '2-3 min' },
        { name: 'Nei sughi e nei risotti (aggiunti alla fine)', time: '2-3 min' },
      ],
      dosePerPerson: '150-200 g con la corazza; 100 g sgusciati',
      waste: 'Circa 40-50% (testa e corazza); teste e gusci per il fumetto',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Su ghiaccio, in un contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Crudi, in sacchetto senza aria', lasts: '3-6 mesi' },
      ],
      spoiled: 'Odore forte di ammoniaca, polpa molle e opaca, testa nera.',
    },
    idee: {
      pairsWith: ['aglio', 'prezzemolo', 'limone', 'pomodorini', 'riso', 'spaghetti', 'peperoncino', 'zucchine'],
      dishes: [
        'Spaghetti ai gamberi',
        'Gamberoni alla griglia',
        'Risotto ai gamberi',
        'Cocktail di gamberi',
        'Gamberi in padella',
      ],
      substitutes: [
        { use: 'scampi', ratio: '1 a 1' },
        { use: 'code di gambero sgusciate', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 71,
      protein: 13.6,
      carbs: 2.0,
      fat: 0.6,
      fiber: 0,
      portion: '150 g sgusciati (circa 105 kcal)',
      source: 'approssimato (CREA, gamberi), da memoria',
    },
    lessons: ['saltare', 'griglia-e-piastra', 'brodi-e-fondi'],
  },
  {
    id: 'scampi',
    name: 'Scampi',
    emoji: '🦞',
    category: 'pesce',
    description:
      'Crostacei lunghi con chele sottili e polpa dolce e delicata: sono tra i più pregiati e cari. Si cuociono pochissimo, anche crudi.',
    allergens: ['crostacei'],
    priceBand: 3,
    spesa: {
      choose: ['Corazza rosa lucida, occhi neri e brillanti, corpo rigido e intero; odore di mare.'],
      check: ['Testa nera, corazza molle, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Alla griglia o in padella', time: '2-3 min per lato' },
        { name: 'Lessati', time: '2 min' },
        { name: 'Crudi a tartare (se sono stati abbattuti)', time: 'subito' },
      ],
      dosePerPerson: '4-6 scampi (200-250 g)',
      waste: 'Circa 60% (testa e corazza); teste e gusci per il fumetto',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Su ghiaccio, in un contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Crudi, in sacchetto senza aria', lasts: '3-6 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, polpa molle, testa nera.',
    },
    idee: {
      pairsWith: ['limone', 'olio extravergine', 'aglio', 'prezzemolo', 'pomodorini', 'prosecco'],
      dishes: [
        'Scampi alla busara',
        'Scampi alla griglia',
        'Scampi crudi',
        'Linguine agli scampi',
        'Risotto agli scampi',
      ],
      substitutes: [{ use: 'gamberi grossi', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 69,
      protein: 14.0,
      carbs: 0.5,
      fat: 0.8,
      fiber: 0,
      portion: '200 g con la corazza (circa 80 g di polpa)',
      source: 'approssimato (CREA, scampi), da memoria',
    },
    lessons: ['griglia-e-piastra', 'brodi-e-fondi'],
  },
  {
    id: 'polpo',
    name: 'Polpo',
    emoji: '🐙',
    category: 'pesce',
    description:
      'Mollusco cefalopode dalla carne soda e saporita: va cotto a lungo e piano per diventare tenero. Si fa lessato in insalata o brasato.',
    allergens: ['molluschi'],
    priceBand: 2,
    spesa: {
      choose: [
        'Colore rosato e scuro, ventose intere, odore di mare.',
        'Spesso venduto surgelato: già “battuto” e più tenero.',
      ],
      check: ['Pelle opaca o viscida, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Lessato in acqua con sedano, carota e un tappo di sughero (tradizione)', time: '45-60 min per 1 kg' },
        { name: 'In umido con pomodoro e olive', time: '1 ora e mezza' },
        { name: 'Alla griglia dopo la lessatura', time: '3-4 min' },
      ],
      dosePerPerson: '200-250 g crudo',
      rawToCooked: 'Perde circa il 40-50% del peso',
      waste: 'Circa 20% (testa, becco, occhi)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Cotto, nel suo liquido, in contenitore chiuso', lasts: '3 giorni' },
        { where: 'freezer', how: 'Crudo o cotto, in sacchetto', lasts: '3-6 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, pelle viscida, carne molle.',
    },
    idee: {
      pairsWith: ['patate', 'sedano', 'limone', 'olive', 'pomodoro', 'prezzemolo', 'peperoncino'],
      dishes: [
        'Insalata di polpo e patate',
        'Polpo alla luciana',
        'Polpo alla griglia',
        'Polpo in umido',
        'Carpaccio di polpo',
      ],
      substitutes: [{ use: 'seppie o calamari', ratio: '1 a 1 (cottura più breve)' }],
    },
    nutrition: {
      kcal: 57,
      protein: 10.6,
      carbs: 1.4,
      fat: 1.0,
      fiber: 0,
      portion: '200 g crudo (circa 115 kcal)',
      source: 'approssimato (CREA, polpo), da memoria',
    },
    lessons: ['lessare-e-bollire', 'stufare', 'griglia-e-piastra'],
  },
  {
    id: 'sogliola',
    name: 'Sogliola',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce piatto dalla polpa bianca, fine e delicata, pregiato. Si cuoce intera con la mugnaia o in filetti in poche mosse.',
    allergens: ['pesce'],
    priceBand: 3,
    spesa: {
      choose: [
        'Pelle scura lucida con macchie, ventre bianco, occhio vivo; carne sodo.',
        'Si compra spellata e pulita dal pescivendolo.',
      ],
      check: ['Pelle secca, odore forte, carne molle.'],
    },
    cucina: {
      methods: [
        { name: 'Alla mugnaia: infarinata e cotta nel burro', time: '3-4 min per lato' },
        { name: 'Filetti al burro e limone', time: '2-3 min per lato' },
        { name: 'Al vapore o in carta', time: '8-10 min' },
      ],
      dosePerPerson: '1 sogliola da 250-300 g, o 150 g di filetti',
      waste: 'Circa 50% (testa, lische, pelle)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Pulita, in contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Filetti ben avvolti', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, carne molle e sfaldata.',
    },
    idee: {
      pairsWith: ['burro', 'limone', 'prezzemolo', 'capperi', 'vino bianco', 'mandorle'],
      dishes: ['Sogliola alla mugnaia', 'Filetti di sogliola al limone', 'Sogliola al vapore', 'Sogliola alla piastra'],
      substitutes: [{ use: 'platessa o rombo', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 83,
      protein: 16.5,
      carbs: 0,
      fat: 1.6,
      fiber: 0,
      portion: '150 g di filetto (circa 125 kcal)',
      source: 'approssimato (CREA, sogliola), da memoria',
    },
    lessons: ['saltare', 'cottura-al-vapore'],
  },
  {
    id: 'pesce-spada',
    name: 'Pesce spada',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce di mare dalla carne soda e compatta, senza lische: si taglia a tranci come una bistecca. Tipico della cucina siciliana.',
    allergens: ['pesce'],
    priceBand: 3,
    spesa: {
      choose: ['Tranci color rosa pallido, compatti e lucidi, con un bordo scuro normale.', 'Spessi almeno 1,5-2 cm.'],
      check: ['Colore opaco o brunastro, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Alla piastra o alla griglia', time: '3-4 min per lato' },
        { name: 'In padella con capperi e olive', time: '4-5 min per lato' },
        { name: 'Involtini alla siciliana', time: '15 min a 190 °C' },
      ],
      dosePerPerson: '150-180 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'Tranci sottovuoto', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, colore grigio-brunastro, polpa molle.',
    },
    idee: {
      pairsWith: ['limone', 'capperi', 'olive', 'pomodorini', 'menta', 'rucola'],
      dishes: [
        'Pesce spada alla griglia',
        'Pesce spada alla ghiotta',
        'Involtini di pesce spada',
        'Carpaccio di pesce spada',
        'Spiedini',
      ],
      substitutes: [
        { use: 'tonno', ratio: '1 a 1' },
        { use: 'salmone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 109,
      protein: 19.0,
      carbs: 0,
      fat: 3.7,
      fiber: 0,
      portion: '150 g di trancio (circa 165 kcal)',
      source: 'approssimato (CREA, pesce spada), da memoria',
    },
    lessons: ['griglia-e-piastra'],
  },
  {
    id: 'sgombro',
    name: 'Sgombro',
    emoji: '🐟',
    category: 'pesce',
    description:
      'Pesce azzurro saporito, economico e ricco di omega 3. Fresco si cuoce alla griglia o al forno; in scatola è pronto come il tonno.',
    varieties: [
      { name: 'Fresco', use: 'griglia, forno, cartoccio' },
      { name: 'In scatola (al naturale o sott’olio)', use: 'pasta, insalate, panini, al posto del tonno' },
      { name: 'Affumicato', use: 'insalate, crostini' },
    ],
    allergens: ['pesce'],
    priceBand: 1,
    spesa: {
      choose: ['Fresco: pelle lucida con strisce nette, occhio vivo, corpo rigido.', 'In scatola: filetti interi.'],
      check: ['Fresco con odore forte o corpo molle: lascialo.'],
    },
    cucina: {
      methods: [
        { name: 'Filetti in padella o alla griglia, prima dal lato della pelle', time: '3-4 min per lato' },
        { name: 'Intero al forno', time: '20 min a 190 °C' },
        { name: 'In scatola: sgocciolato, a crudo o a fine cottura' },
      ],
      dosePerPerson: '150 g di filetti freschi, o 1 scatoletta',
      waste: 'Circa 40% intero (testa, lische, interiora)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Fresco, eviscerato, in un contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'A filetti, in sacchetto', lasts: '2-3 mesi' },
        { where: 'dispensa', how: 'In scatola, chiuso; aperto va in frigo per 1-2 giorni', lasts: 'anni' },
      ],
      spoiled: 'Odore forte o pungente, carne molle. Scatola gonfia: butta senza assaggiare.',
    },
    idee: {
      pairsWith: ['limone', 'cipolle', 'patate', 'capperi', 'pomodorini', 'senape'],
      dishes: ['Pasta con lo sgombro', 'Insalata di patate e sgombro', 'Sgombro alla griglia', 'Sgombro al cartoccio'],
      substitutes: [{ use: 'sardine, o tonno in scatola', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 170,
      protein: 17,
      carbs: 0,
      fat: 11.1,
      fiber: 0,
      portion: '150 g di filetti',
      source: 'CREA (fresco), da memoria',
    },
    lessons: ['griglia-e-piastra'],
  },
]
