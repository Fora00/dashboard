// Glossario: carne e salumi (CU4 part A). Cuts of manzo and maiale match lessons/carne-pesce.ts.
//
// Sources: no web lookup was done for this file. Content is general Italian kitchen knowledge;
// nutrition numbers are from memory of the CREA (ex INRAN) Tabelle di composizione degli alimenti,
// per 100 g of edible part, RAW (crudo), for an average cut: lean and fat cuts differ a lot, so
// each entry says which one the numbers describe (salumi are as sold). Not verified online.
// Other references: Ministero della Salute (safe core temperatures: poultry and ground meat
// 71-74 C, whole beef and pork 63 C plus 3 min rest; fridge 0-4 C, freezer -18 C), Il Cucchiaio
// d'Argento and Giallozafferano cooking pages, Visit Trentino (carne salada, speck Alto Adige IGP,
// luganega trentina), Consorzio dello Speck Alto Adige. Times are practical averages.
// Allergens: none of the EU 14 for plain meat; processed products are noted case by case.
import type { Food } from '../foods'

export const CARNE: readonly Food[] = [
  {
    id: 'manzo',
    name: 'Manzo',
    emoji: '🥩',
    category: 'carne',
    description:
      'La carne bovina adulta: tagli teneri e magri per la cottura veloce, tagli ricchi di collagene per brasati e bolliti. Si sceglie il taglio dalla cottura, non il contrario.',
    varieties: [
      { name: 'Guancia', use: 'brasata o stufata 3 ore con vino rosso: gelatinosa e saporita' },
      { name: 'Spalla, fesone di spalla', use: 'brasato, spezzatino, bollito, macinato' },
      { name: 'Costata (con osso)', use: 'padella o griglia, 3-4 minuti per lato, poi riposo' },
      { name: 'Controfiletto, lombata', use: 'griglia, padella, arrosto in un pezzo, tagliata' },
      { name: 'Filetto', use: 'cottura breve e delicata, al sangue o media; mai lungo' },
      { name: 'Scamone', use: 'arrosto, fettine, spiedini, tagliata' },
      {
        name: 'Fesa, noce, girello',
        use: 'tagli magri della coscia: fettine, carpaccio, scaloppine, vitello tonnato, arrosti magri',
      },
      { name: 'Reale e copertina', use: 'brasato, stracotto, bollito' },
      { name: 'Petto, punta di petto', use: 'bollito, brasato, affumicato (pastrami): 3 ore o più' },
      { name: 'Geretto (stinco), ossobuco', use: 'brasato con l’osso: il midollo e il collagene fanno il sugo' },
      { name: 'Coda', use: 'brasata 3-4 ore, coda alla vaccinara' },
      {
        name: 'Macinato (scelto o di bovino adulto)',
        use: 'ragù, polpette, hamburger, ripieni: sempre cotto a 71 °C al cuore',
      },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Colore rosso vivo e uniforme; il grasso bianco o appena cremoso, non giallo spento.',
        'Tagli venati di grasso (marezzatura) restano più succosi; il magro assoluto si asciuga.',
        'Chiedi al macellaio il taglio per la ricetta e di tagliarlo nel verso giusto.',
      ],
      check: ['Liquido rosso abbondante nella vaschetta, odore acido o dolciastro, colore grigio o verdastro.'],
    },
    cucina: {
      methods: [
        {
          name: 'Cottura breve e calda in padella o griglia (tagli teneri)',
          time: '3-4 min per lato per una costata di 3 cm',
        },
        {
          name: 'Arrosto in forno (girello, scamone, lombata)',
          time: '20-25 min per 500 g a 200 °C, 54-60 °C al cuore',
        },
        { name: 'Brasato o stufato (spalla, guancia, reale, geretto)', time: '2-3 ore a fuoco dolce' },
        { name: 'Bollito (petto, reale, muscolo)', time: '2-3 ore in acqua appena sobbollente' },
        { name: 'Macinato: ragù o hamburger', time: '40 min ragù; 4-5 min per lato hamburger' },
      ],
      dosePerPerson: '120-150 g di carne senza osso; 200-250 g con osso',
      rawToCooked: 'Perde il 20-30% del peso in cottura (la carne brasata di più)',
      waste: 'Fino al 10-15% tra grasso, nervi e pellicine; più per tagli con osso',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella parte più fredda, in un contenitore chiuso, lontano da cotto e verdure',
          lasts: '2-3 giorni (macinato 1 giorno)',
        },
        {
          where: 'freezer',
          how: 'In porzioni, senza aria, etichettata con data; scongela in frigo',
          lasts: '6-8 mesi (macinato 3-4 mesi)',
        },
      ],
      spoiled:
        'Odore acido o di uova marce, colore grigio-verdastro, superficie viscida o appiccicosa. Mai ricongelare carne scongelata.',
    },
    idee: {
      pairsWith: ['rosmarino', 'aglio', 'vino rosso', 'pepe', 'patate', 'funghi', 'rucola', 'sedano e carota'],
      dishes: [
        'Brasato al Barolo',
        'Tagliata con rucola',
        'Bollito misto',
        'Ragù alla bolognese',
        'Spezzatino',
        'Carpaccio',
        'Ossobuco alla milanese',
      ],
      substitutes: [
        { use: 'vitello (cotture brevi e delicate)', ratio: '1 a 1' },
        { use: 'maiale per brasati e stufati', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 150,
      protein: 20.5,
      carbs: 0,
      fat: 7.5,
      fiber: 0,
      portion: '150 g di carne senza osso, cruda',
      source:
        'approssimato (CREA, bovino adulto, taglio medio), da memoria; filetto circa 120 kcal, costata e pancia molto di più',
    },
    lessons: [
      'tagli-del-manzo',
      'rosolare',
      'brasare',
      'stufare',
      'riposo-della-carne',
      'reazione-di-maillard',
      'bassa-temperatura',
      'griglia-e-piastra',
    ],
  },
  {
    id: 'vitello',
    name: 'Vitello',
    emoji: '🥩',
    category: 'carne',
    description:
      'Carne di bovino giovane: rosa chiara, tenera, delicata e magra. Va cotta con attenzione perché si asciuga facilmente.',
    varieties: [
      { name: 'Fesa, noce, girello', use: 'fettine, scaloppine, cotolette, vitello tonnato, arrosto' },
      { name: 'Lonza, carré (con osso)', use: 'cotoletta alla milanese, arrosto, costolette' },
      { name: 'Filetto', use: 'cottura breve, medaglioni' },
      { name: 'Spalla, petto', use: 'brasato, spezzatino, ripieni' },
      { name: 'Ossobuco (stinco con osso)', use: 'ossobuco alla milanese, brasato 2 ore con il midollo' },
      { name: 'Fegato e animelle', use: 'fegato alla veneziana (con cipolle), fegato al burro e salvia' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Colore rosa pallido, grana fine, grasso candido e poco.',
        'Fettine tagliate sottili dal macellaio, non pre-tagliate da giorni.',
      ],
      check: ['Rosso scuro (è manzo, non vitello), odore acido, liquido abbondante.'],
    },
    cucina: {
      methods: [
        { name: 'Scaloppine e cotolette in padella con burro o olio', time: '2-3 min per lato' },
        { name: 'Arrosto con rosmarino e salvia', time: '20-25 min per 500 g a 190 °C, 60-63 °C al cuore' },
        { name: 'Ossobuco brasato', time: '1,5-2 ore a 160 °C' },
        { name: 'Lessato per il vitello tonnato', time: '1 ora e mezza' },
      ],
      dosePerPerson: '120-150 g senza osso; 200-250 con osso',
      rawToCooked: 'Perde il 25-30% del peso',
      waste: 'Circa 10%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso, nella parte più fredda', lasts: '2 giorni' },
        { where: 'freezer', how: 'In porzioni, senza aria', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido, colore grigiastro, superficie viscida.',
    },
    idee: {
      pairsWith: ['limone', 'burro', 'salvia', 'vino bianco', 'prosciutto', 'capperi'],
      dishes: [
        'Cotoletta alla milanese',
        'Vitello tonnato',
        'Scaloppine al limone',
        'Saltimbocca alla romana',
        'Ossobuco alla milanese',
      ],
      substitutes: [
        { use: 'tacchino o petto di pollo (per le fettine)', ratio: '1 a 1' },
        { use: 'maiale (lonza) per scaloppine', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 107,
      protein: 20.7,
      carbs: 0,
      fat: 2.3,
      fiber: 0,
      portion: '120 g di fettine crude',
      source: 'approssimato (CREA, vitello, taglio medio), da memoria',
    },
    lessons: ['tagli-del-manzo', 'rosolare', 'brasare', 'deglassare-e-sfumare'],
  },
  {
    id: 'maiale',
    name: 'Maiale',
    emoji: '🐖',
    category: 'carne',
    description:
      'La carne più usata e conveniente: dal lombo magro alla coppa venata, quasi tutto si cuoce o diventa salume. La regola moderna per i tagli interi è 63 °C al cuore con riposo.',
    varieties: [
      {
        name: 'Guanciale (guancia)',
        use: 'salato e stagionato, in padella fredda per carbonara e amatriciana: vedi la scheda',
      },
      { name: 'Coppa, capocollo', use: 'arrosto, brasata, alla griglia a fette spesse' },
      { name: 'Spalla', use: 'arrosto, spezzatino, pulled pork 4-6 ore, salsiccia' },
      { name: 'Lonza, lombo', use: 'arrosto con latte, in padella a fette, bistecche, braciole' },
      { name: 'Filetto', use: 'padella e forno breve, mai oltre 63 °C al cuore' },
      { name: 'Costine, puntine', use: 'forno lento 2-2,5 ore, poi griglia con salsa' },
      { name: 'Pancetta fresca', use: 'forno lungo (2-3 ore) per la cotenna croccante; stagionata vedi la scheda' },
      { name: 'Coscia, prosciutto fresco', use: 'arrosto, fettine; stagionata diventa prosciutto crudo' },
      { name: 'Stinco', use: 'brasato o lessato, poi forno: carne gelatinosa con la pelle croccante' },
      { name: 'Salsiccia e luganega', use: 'padella, griglia, ragù; vedi la scheda della luganega' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Colore rosa pallido e grasso bianco e sodo.',
        'Per arrosti e brasati scegli la coppa o la spalla; per fettine la lonza.',
      ],
      check: ['Rosso scuro e molle, odore acido o dolciastro, liquido torbido.'],
    },
    cucina: {
      methods: [
        { name: 'Lonza o filetto: rosolatura e forno a 180 °C, 63 °C al cuore, riposo', time: '25-35 min per 700 g' },
        { name: 'Coppa e spalla brasate o arrosto', time: '2-3 ore a 140-160 °C' },
        { name: 'Costine in forno lento e poi grill', time: '2-2,5 ore' },
        { name: 'Bistecche e braciole in padella', time: '3-4 min per lato' },
      ],
      dosePerPerson: '120-150 g senza osso; 200-250 con osso',
      rawToCooked: 'Perde il 25-30% del peso',
      waste: 'Circa 10-20%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso, nella parte più fredda', lasts: '2-3 giorni' },
        { where: 'freezer', how: 'In porzioni, senza aria', lasts: '6 mesi (macinato 3)' },
      ],
      spoiled: 'Odore acido o dolciastro, grasso giallo e rancido, superficie viscida.',
    },
    idee: {
      pairsWith: ['mele', 'cipolla', 'senape', 'rosmarino', 'salvia', 'latte', 'verza', 'prugne'],
      dishes: [
        'Arrosto di maiale al latte',
        'Costine al forno',
        'Braciole di maiale',
        'Pulled pork',
        'Stinco al forno',
        'Spezzatino di maiale',
      ],
      substitutes: [
        { use: 'pollo o tacchino (cotture brevi)', ratio: '1 a 1' },
        { use: 'vitello o manzo (brasati)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 157,
      protein: 17.5,
      carbs: 0,
      fat: 9.0,
      fiber: 0,
      portion: '120 g, crudo',
      source:
        'approssimato (CREA, maiale, taglio medio), da memoria; lonza circa 120 kcal, pancetta fresca molto di più',
    },
    lessons: ['tagli-del-maiale', 'brasare', 'al-forno-e-arrosto', 'riposo-della-carne', 'rosolare'],
  },
  {
    id: 'pollo',
    name: 'Pollo',
    emoji: '🍗',
    category: 'carne',
    description:
      'La carne bianca di tutti i giorni: petto magro e veloce, cosce più saporite. Sempre da cuocere a 74 °C al cuore: la sicurezza conta.',
    varieties: [
      { name: 'Petto', use: 'fettine, cotolette, straccetti, spiedini; cuoce in fretta e si asciuga' },
      { name: 'Sovracoscia e fuso', use: 'forno, brasato, cacciatora: carne scura che resta succosa' },
      { name: 'Ali', use: 'forno, griglia, fritte' },
      { name: 'Pollo intero', use: 'arrosto in forno con patate; poi si divide in 8 pezzi' },
      { name: 'Macinato di pollo', use: 'polpette, hamburger, ripieni' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Pelle chiara, uniforme e asciutta; carne soda e rosa pallido.',
        'Allevato a terra o biologico, se vuoi più sapore.',
      ],
      check: ['Pelle appiccicosa, odore acido, macchie scure, liquido abbondante.'],
    },
    cucina: {
      methods: [
        { name: 'Pollo intero arrosto', time: '1 ora 15 min per 1,5 kg a 200 °C' },
        { name: 'Pezzi al forno (petto prima, cosce dopo)', time: 'petto 20-25 min, cosce 35-45 min a 200 °C' },
        { name: 'Petto a fettine in padella', time: '3-4 min per lato' },
        { name: 'In umido (cacciatora)', time: '40-45 min' },
      ],
      dosePerPerson: '120-150 g di petto; 200-250 g di cosce con osso',
      rawToCooked: 'Perde il 20-25% del peso',
      waste: 'Pollo intero: circa 30-40% tra ossa e pelle',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un contenitore chiuso, sul ripiano più basso (per non gocciolare)',
          lasts: '1-2 giorni',
        },
        { where: 'freezer', how: 'In porzioni o a pezzi, senza aria', lasts: '9-12 mesi (intero), 6 mesi (a pezzi)' },
      ],
      spoiled: 'Odore acido o di uova marce, pelle viscida e grigia. Mai lavarlo crudo: asciugalo con carta.',
    },
    idee: {
      pairsWith: ['limone', 'rosmarino', 'patate', 'peperoni', 'pomodoro', 'curry', 'yogurt'],
      dishes: [
        'Pollo arrosto con patate',
        'Pollo alla cacciatora',
        'Cotolette',
        'Pollo al curry',
        'Straccetti con rucola',
        'Brodo di pollo',
      ],
      substitutes: [
        { use: 'tacchino', ratio: '1 a 1' },
        { use: 'coniglio (per l’umido)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 110,
      protein: 23.3,
      carbs: 0,
      fat: 1.8,
      fiber: 0,
      portion: '120 g di petto, crudo',
      source: 'approssimato (CREA, petto di pollo senza pelle), da memoria; coscia con pelle circa 190 kcal',
    },
    lessons: ['pollo-e-come-tagliarlo', 'al-forno-e-arrosto', 'brodi-e-fondi', 'rosolare', 'stufare'],
  },
  {
    id: 'tacchino',
    name: 'Tacchino',
    emoji: '🦃',
    category: 'carne',
    description:
      'Carne bianca molto magra: il petto è quasi privo di grasso e si asciuga se cotto troppo. Si usa a fettine, a straccetti e nell’arrosto.',
    priceBand: 1,
    spesa: {
      choose: ['Petto rosa pallido, asciutto e sodo, senza liquido.'],
      check: ['Superficie viscida, odore acido.'],
    },
    cucina: {
      methods: [
        { name: 'Fettine in padella con burro o olio', time: '2-3 min per lato' },
        { name: 'Arrosto di petto, 63-74 °C al cuore', time: '35-45 min a 180 °C' },
        { name: 'A straccetti o spiedini', time: '5-7 min' },
      ],
      dosePerPerson: '120-150 g',
      rawToCooked: 'Perde il 20-25% del peso',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '1-2 giorni' },
        { where: 'freezer', how: 'In porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido, grigio, viscido.',
    },
    idee: {
      pairsWith: ['limone', 'salvia', 'prosciutto', 'rosmarino', 'mele', 'mostarda'],
      dishes: ['Fettine al limone', 'Petto di tacchino arrosto', 'Straccetti con rucola', 'Involtini', 'Polpette'],
      substitutes: [{ use: 'petto di pollo', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 107,
      protein: 23.8,
      carbs: 0,
      fat: 1.0,
      fiber: 0,
      portion: '120 g di petto crudo',
      source: 'approssimato (CREA, petto di tacchino), da memoria',
    },
    lessons: ['rosolare', 'al-forno-e-arrosto'],
  },
  {
    id: 'anatra',
    name: 'Anatra',
    emoji: '🦆',
    category: 'carne',
    description:
      'Carne scura, saporita e grassa: il petto si cuoce rosato, la coscia si fa confit o in umido. Il suo grasso è prezioso.',
    varieties: [
      { name: 'Petto (magret)', use: 'rosolato dal lato della pelle, cotto rosato (60-63 °C al cuore), con salsa' },
      { name: 'Coscia', use: 'confit o brasata a lungo: carne che si stacca dall’osso' },
      { name: 'Intera', use: 'arrosto in forno a fuoco medio, oppure lessata per il brodo' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Pelle chiara e asciutta, carne rosso scuro e soda.',
        'Si trova a pezzi o intera in macelleria e al supermercato.',
      ],
      check: ['Odore acido, pelle viscida.'],
    },
    cucina: {
      methods: [
        {
          name: 'Petto: pelle incisa a rombi, in padella fredda, poi fuoco medio',
          time: '8-10 min dal lato pelle, 3-4 dall’altro',
        },
        { name: 'Coscia in confit nel suo grasso', time: '2-3 ore a 120 °C' },
        { name: 'Intera in forno', time: '1 ora e 30 min a 180 °C' },
        { name: 'In umido con vino rosso e arance', time: '1 ora e 30 min' },
      ],
      dosePerPerson: '150 g di petto; 250-300 g di coscia con osso',
      rawToCooked: 'Perde il 30-40% del peso (molto grasso si scioglie)',
      waste: 'Intera: 40-50% tra ossa e grasso',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un contenitore chiuso; il grasso fuso si conserva in vasetto',
          lasts: '2 giorni (grasso fuso 2-3 mesi)',
        },
        { where: 'freezer', how: 'A pezzi, senza aria', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido o di rancido, pelle viscida.',
    },
    idee: {
      pairsWith: ['arance', 'ciliegie', 'miele', 'vino rosso', 'timo', 'patate', 'mele'],
      dishes: [
        'Petto d’anatra all’arancia',
        'Anatra arrosto',
        'Confit di anatra',
        'Ragù d’anatra',
        'Pasta con ragù d’anatra',
      ],
      substitutes: [{ use: 'oca o faraona (per l’arrosto)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 200,
      protein: 18.0,
      carbs: 0,
      fat: 14.0,
      fiber: 0,
      portion: '150 g di petto con pelle',
      source: 'approssimato (CREA, anatra), da memoria; senza pelle circa 120 kcal',
    },
    lessons: ['confit', 'brasare', 'al-forno-e-arrosto', 'punto-di-fumo'],
  },
  {
    id: 'coniglio',
    name: 'Coniglio',
    emoji: '🐇',
    category: 'carne',
    description:
      'Carne bianca magra, delicata e tradizionale della cucina trentina e veneta. Si cuoce in umido o al forno; il lombo tende ad asciugarsi.',
    priceBand: 2,
    spesa: {
      choose: ['Carne rosa pallido, soda, lucida, senza liquido; si compra a pezzi o intero.'],
    },
    cucina: {
      methods: [
        { name: 'In umido con vino bianco e rosmarino', time: '50-60 min' },
        { name: 'Arrosto in forno con patate', time: '60-70 min a 190 °C' },
        { name: 'In porchetta, farcito con erbe', time: '1 ora e 30 min' },
      ],
      dosePerPerson: '200-250 g con osso',
      waste: 'Circa 35-40% (ossa)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '1-2 giorni' },
        { where: 'freezer', how: 'A pezzi, senza aria', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido, carne grigia e viscida.',
    },
    idee: {
      pairsWith: ['rosmarino', 'vino bianco', 'olive', 'patate', 'peperoni', 'senape'],
      dishes: [
        'Coniglio alla cacciatora',
        'Coniglio arrosto con patate',
        'Coniglio con olive',
        'Coniglio alla trentina con polenta',
      ],
      substitutes: [{ use: 'pollo ruspante', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 136,
      protein: 20.5,
      carbs: 0,
      fat: 6.0,
      fiber: 0,
      portion: '200 g con osso (circa 140 g di carne)',
      source: 'approssimato (CREA, coniglio), da memoria',
    },
    lessons: ['stufare', 'al-forno-e-arrosto', 'rosolare'],
  },
  {
    id: 'agnello',
    name: 'Agnello',
    emoji: '🐑',
    category: 'carne',
    description:
      'Carne tenera e profumata, tipica della Pasqua e della cucina del Centro-Sud. Si cuoce rosata alla griglia o lenta in forno e in umido.',
    varieties: [
      { name: 'Cosciotto', use: 'arrosto con rosmarino e patate' },
      { name: 'Costolette (scottadito)', use: 'griglia o padella: 2-3 minuti per lato' },
      { name: 'Spalla', use: 'brasata, spezzatino, in forno lento' },
      { name: 'Agnello da latte (abbacchio)', use: 'molto tenero: arrosto laziale' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Carne rosa tenue, grasso bianco, odore delicato.',
        'Per cuocere breve: costolette e filetto; per lungo: spalla.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Cosciotto al forno', time: '1 ora e 15 min a 180 °C per 1,5 kg' },
        { name: 'Costolette alla piastra', time: '2-3 min per lato' },
        { name: 'Spezzatino con piselli o patate', time: '1 ora e 15 min' },
      ],
      dosePerPerson: '150 g senza osso; 250 g con osso',
      rawToCooked: 'Perde il 25-35% del peso',
      waste: 'Con osso circa 30%',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '2 giorni' },
        { where: 'freezer', how: 'A pezzi, senza aria', lasts: '6 mesi' },
      ],
      spoiled: 'Odore forte e acido, carne grigia, viscida.',
    },
    idee: {
      pairsWith: ['rosmarino', 'aglio', 'limone', 'patate', 'piselli', 'menta', 'vino bianco'],
      dishes: [
        'Agnello al forno con patate',
        'Scottadito alla griglia',
        'Spezzatino d’agnello',
        'Agnello cacio e uova',
        'Abbacchio alla romana',
      ],
      substitutes: [{ use: 'capretto o maiale', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 189,
      protein: 17.0,
      carbs: 0,
      fat: 13.0,
      fiber: 0,
      portion: '150 g senza osso',
      source: 'approssimato (CREA, agnello), da memoria',
    },
    lessons: ['al-forno-e-arrosto', 'griglia-e-piastra', 'brasare', 'riposo-della-carne'],
  },
  {
    id: 'cinghiale',
    name: 'Cinghiale',
    emoji: '🐗',
    category: 'carne',
    description:
      'Selvaggina scura e saporita, tipica della Toscana e del Lazio ma anche dei boschi del Nord. Si marina e si cuoce a lungo: pappardelle e spezzatini.',
    priceBand: 3,
    spesa: {
      choose: ['Compralo da un macellaio di fiducia: carne scura e soda, a pezzi per lo spezzatino.'],
      check: [
        'Può contenere trichinella: va sempre cotto fino a 71 °C; le carni selvatiche vanno controllate sul punto vendita.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Marinato 12-24 ore con vino rosso, aromi e bacche di ginepro, poi stufato', time: '2-3 ore' },
        { name: 'Ragù di cinghiale per le pappardelle', time: '2-3 ore' },
      ],
      dosePerPerson: '150-180 g',
      rawToCooked: 'Perde il 25-30% del peso',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '2 giorni' },
        { where: 'freezer', how: 'A pezzi, in porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Odore sgradevole e intenso, carne molle e viscida.',
    },
    idee: {
      pairsWith: ['vino rosso', 'ginepro', 'alloro', 'rosmarino', 'polenta', 'pappardelle', 'cioccolato fondente'],
      dishes: ['Pappardelle al cinghiale', 'Cinghiale in umido con polenta', 'Spezzatino di cinghiale'],
      substitutes: [{ use: 'manzo (spalla) o cervo', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 122,
      protein: 21.5,
      carbs: 0,
      fat: 3.5,
      fiber: 0,
      portion: '150 g crudo',
      source: 'approssimato (CREA, cinghiale), da memoria',
    },
    lessons: ['brasare', 'stufare', 'rosolare'],
  },
  {
    id: 'guanciale',
    name: 'Guanciale',
    emoji: '🥓',
    category: 'carne',
    description:
      'La guancia del maiale salata e stagionata: grasso e carne saporita, il cuore della carbonara, dell’amatriciana e della gricia. Si cuoce in padella fredda.',
    priceBand: 2,
    spesa: {
      choose: [
        'Un pezzo intero, con la cotenna pepata o con spezie; grasso bianco e sodo con strisce di carne rosa.',
        'Il guanciale affettato sottile è più comodo ma perde qualità.',
      ],
      check: ['Grasso giallo, rancido o con macchie; odore forte e pungente.'],
    },
    cucina: {
      methods: [
        { name: 'A listarelle in padella fredda, fuoco dolce, finché il grasso si fonde', time: '8-12 min' },
        { name: 'A cubetti croccanti per carbonara e amatriciana', time: '8-10 min' },
      ],
      dosePerPerson: '40-60 g',
      rawToCooked: 'Perde circa metà del peso (il grasso si scioglie)',
      waste: 'La cotenna e il pepe esterno si tolgono prima',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Intero, avvolto in carta da forno o in un panno, in un cassetto fresco',
          lasts: '2-3 settimane (tagliato 7-10 giorni)',
        },
        { where: 'freezer', how: 'A pezzi da 100 g, sottovuoto o in sacchetto', lasts: '6 mesi' },
      ],
      spoiled: 'Odore di rancido, grasso giallastro e appiccicoso, muffa che non sia la patina bianca normale.',
    },
    idee: {
      pairsWith: ['pecorino romano', 'uova', 'pepe nero', 'pomodoro', 'peperoncino', 'rigatoni', 'cipolla'],
      dishes: [
        'Spaghetti alla carbonara',
        'Amatriciana',
        'Gricia',
        'Pasta con broccoli e guanciale',
        'Cipolle e guanciale',
      ],
      substitutes: [{ use: 'pancetta tesa', ratio: '1 a 1 (meno grasso)' }],
    },
    nutrition: {
      kcal: 655,
      protein: 7.0,
      carbs: 0,
      fat: 69.0,
      fiber: 0,
      portion: '50 g (circa 330 kcal)',
      source: 'approssimato (CREA, guanciale stagionato), da memoria; valori di salumi variano molto',
    },
    lessons: ['tagli-del-maiale', 'rosolare', 'mantecare'],
  },
  {
    id: 'pancetta',
    name: 'Pancetta',
    emoji: '🥓',
    category: 'carne',
    description:
      'La pancia del maiale salata e stagionata: tesa (a fette), arrotolata, affumicata o a cubetti. Più magra del guanciale e più dolce.',
    varieties: [
      { name: 'Tesa', use: 'fette e cubetti per carbonara, soffritti, ripieni' },
      { name: 'Arrotolata', use: 'affettata come antipasto, o a cubetti' },
      { name: 'Affumicata', use: 'sapore deciso: zuppe, pasta, legumi' },
      { name: 'Fresca', use: 'si cuoce in forno 2-3 ore per la cotenna croccante' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Strisce alternate di grasso bianco e carne rosa, profumo gradevole.',
        'A cubetti già confezionati è comoda: guarda l’etichetta.',
      ],
      check: ['Grasso giallastro, odore di rancido, superficie umida.'],
    },
    cucina: {
      methods: [
        { name: 'A cubetti in padella con un cucchiaio d’acqua per far fondere il grasso', time: '5-8 min' },
        { name: 'Come base del soffritto', time: '5 min' },
        { name: 'Avvolta intorno a verdure o carne', time: 'secondo la ricetta' },
      ],
      dosePerPerson: '40-60 g',
      rawToCooked: 'Perde circa un terzo del peso',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Intera o affettata: in carta o in un contenitore',
          lasts: 'intera 3 settimane, affettata 5-7 giorni',
        },
        { where: 'freezer', how: 'A cubetti o a fette, in sacchetto', lasts: '3 mesi' },
      ],
      spoiled: 'Odore rancido, grasso giallo e appiccicoso, muffa colorata.',
    },
    idee: {
      pairsWith: ['uova', 'cipolla', 'patate', 'cavolfiore', 'piselli', 'fagioli', 'pasta'],
      dishes: [
        'Carbonara',
        'Pasta alla gricia con pancetta',
        'Piselli alla pancetta',
        'Zuppa di fagioli e pancetta',
        'Involtini',
      ],
      substitutes: [
        { use: 'guanciale', ratio: '1 a 1' },
        { use: 'speck a cubetti', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 520,
      protein: 14.0,
      carbs: 0,
      fat: 51.0,
      fiber: 0,
      portion: '50 g (circa 260 kcal)',
      source: 'approssimato (CREA, pancetta stesa stagionata), da memoria',
    },
    lessons: ['tagli-del-maiale', 'soffritto'],
  },
  {
    id: 'speck',
    name: 'Speck',
    emoji: '🥓',
    category: 'carne',
    description:
      'Il prosciutto affumicato dell’Alto Adige (IGP), con ginepro, alloro e un’affumicatura leggera di faggio: il salume da malga del Trentino-Alto Adige.',
    priceBand: 2,
    spesa: {
      choose: [
        'Marchio IGP Speck Alto Adige; fette sottili, con una ben distribuita parte magra rosata e grasso candido.',
        'Intero (a coltello) dal salumiere o affettato sottovuoto.',
      ],
      check: ['Parti grigie, odore rancido, troppo salato (può essere del 4-5% di sale).'],
    },
    cucina: {
      methods: [
        { name: 'Affettato crudo con pane e formaggi', time: 'subito' },
        { name: 'A dadini in padella per canederli, risotti, sughi', time: '3-5 min' },
        { name: 'In un tagliere con formaggi e sottaceti', time: 'subito' },
      ],
      dosePerPerson: '50-70 g per antipasto; 40 g come ingrediente',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Intero: avvolto in un panno di cotone; affettato: sottovuoto o carta',
          lasts: 'intero 3 settimane, affettato 5-7 giorni',
        },
        { where: 'cantina', how: 'Intero e non aperto, in un luogo fresco e arieggiato', lasts: 'mesi' },
      ],
      spoiled: 'Odore rancido, muffe colorate o grasso giallo appiccicoso.',
    },
    idee: {
      pairsWith: ['formaggi di malga', 'canederli', 'pane di segale', 'cavolo', 'asparagi', 'uova', 'radicchio'],
      dishes: [
        'Canederli allo speck',
        'Taglieri con speck e formaggi',
        'Risotto allo speck',
        'Pasta con speck e panna',
        'Panino con speck e formaggio',
      ],
      substitutes: [
        { use: 'prosciutto crudo affumicato', ratio: '1 a 1' },
        { use: 'pancetta affumicata', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 303,
      protein: 28.0,
      carbs: 0.3,
      fat: 21.0,
      fiber: 0,
      portion: '50 g (circa 150 kcal)',
      source: 'approssimato (CREA, speck), da memoria; molto salato',
    },
  },
  {
    id: 'prosciutto-crudo',
    name: 'Prosciutto crudo',
    emoji: '🍖',
    category: 'carne',
    description:
      'La coscia del maiale salata e stagionata 12-30 mesi: dolce e profumato. Parma e San Daniele sono i più noti, ma ci sono anche il Toscano, il Veneto Berico-Euganeo e altri.',
    varieties: [
      { name: 'Prosciutto di Parma DOP', use: 'dolce e delicato: antipasto, con melone, nelle piadine' },
      { name: 'Prosciutto di San Daniele DOP', use: 'più dolce, morbido e leggermente più grasso' },
      { name: 'Prosciutto toscano DOP', use: 'più sapido e salato: con pane toscano' },
    ],
    priceBand: 3,
    spesa: {
      choose: [
        'Fetta sottile con colore rosa e grasso bianco, profumo dolce.',
        'Chiedi che sia affettato al momento, e a coltello se possibile.',
      ],
      check: ['Grasso giallo o ingrigito, odore forte di rancido.'],
    },
    cucina: {
      methods: [
        { name: 'Crudo, in fette sottili, con pane o melone', time: 'subito' },
        { name: 'Aggiunto a fine cottura a risotti e paste, mai cotto troppo', time: '1-2 min' },
        { name: 'Nei saltimbocca', time: '2 min per lato' },
      ],
      dosePerPerson: '50-80 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Affettato: carta o pellicola, sul ripiano più basso', lasts: '3-5 giorni' },
        { where: 'freezer', how: 'Affettato, a strati con carta da forno', lasts: '2 mesi' },
      ],
      spoiled: 'Odore rancido, fette appiccicose, macchie colorate.',
    },
    idee: {
      pairsWith: ['melone', 'fichi', 'mozzarella', 'rucola', 'grissini', 'pane', 'parmigiano', 'asparagi'],
      dishes: [
        'Prosciutto e melone',
        'Saltimbocca alla romana',
        'Pizza con crudo e rucola',
        'Tagliatelle al prosciutto',
        'Involtini di prosciutto e asparagi',
      ],
      substitutes: [
        { use: 'speck', ratio: '1 a 1 (più affumicato)' },
        { use: 'bresaola', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 224,
      protein: 26.9,
      carbs: 0.1,
      fat: 12.2,
      fiber: 0,
      portion: '50 g (circa 110 kcal)',
      source: 'approssimato (CREA, prosciutto crudo di Parma), da memoria',
    },
  },
  {
    id: 'prosciutto-cotto',
    name: 'Prosciutto cotto',
    emoji: '🍖',
    category: 'carne',
    description:
      'La coscia di maiale salata e cotta al vapore o in forno: rosa e morbido. Qualità alta (cotto di alta qualità, senza polifosfati) e standard.',
    varieties: [
      { name: 'Alta qualità', use: 'migliore di consistenza e aroma: antipasti, panini' },
      { name: 'Cotto di Praga e arrosto', use: 'più saporito, a fette spesse: piatti caldi' },
      { name: 'Affumicato', use: 'panini e piatti con carattere' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Colore rosa uniforme, sapore delicato; elenco ingredienti breve (maiale, sale, aromi).',
        'Meglio quello affettato al banco.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Nei panini e nei tramezzini', time: 'subito' },
        { name: 'In ripieni, crêpe, lasagne e torte salate', time: 'secondo la ricetta' },
        { name: 'In padella con burro per la parte croccante', time: '2 min' },
      ],
      dosePerPerson: '40-60 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Affettato: in carta o contenitore chiuso', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'Affettato, a strati', lasts: '2 mesi' },
      ],
      spoiled: 'Superficie viscida, odore acido, colore grigio-verdastro.',
    },
    idee: {
      pairsWith: ['formaggio', 'besciamella', 'pane', 'mozzarella', 'asparagi', 'funghi'],
      dishes: ['Panino col prosciutto', 'Crêpes prosciutto e formaggio', 'Lasagne', 'Torta salata', 'Pizza'],
      substitutes: [{ use: 'tacchino arrosto', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 215,
      protein: 19.8,
      carbs: 0.3,
      fat: 14.7,
      fiber: 0,
      portion: '40 g (circa 85 kcal)',
      source: 'approssimato (CREA, prosciutto cotto), da memoria',
    },
  },
  {
    id: 'bresaola',
    name: 'Bresaola',
    emoji: '🍖',
    category: 'carne',
    description:
      'Carne di manzo (fesa) salata e stagionata, tipica della Valtellina (IGP): magra, rosso scuro e profumata. Si mangia cruda, a fette sottilissime.',
    priceBand: 3,
    spesa: {
      choose: ['Fette sottili, rosso scuro uniforme, profumo di spezie; marchio IGP della Valtellina.'],
      check: ['Fette secche e screpolate, macchie grigie, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda con olio, limone, rucola e grana', time: 'subito' },
        { name: 'Arrotolata con formaggio fresco', time: 'subito' },
        { name: 'In insalate e carpacci', time: 'subito' },
      ],
      dosePerPerson: '50-80 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Affettata: in carta o pellicola, in un contenitore', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'A strati con carta da forno', lasts: '2 mesi' },
      ],
      spoiled: 'Odore acido o rancido, fette appiccicose, macchie colorate.',
    },
    idee: {
      pairsWith: ['rucola', 'grana', 'limone', 'olio extravergine', 'ricotta', 'pere', 'noci'],
      dishes: [
        'Bresaola, rucola e grana',
        'Involtini di bresaola e formaggio',
        'Carpaccio di bresaola',
        'Pizzoccheri con bresaola',
      ],
      substitutes: [{ use: 'carne salada o prosciutto crudo magro', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 151,
      protein: 32.0,
      carbs: 0.5,
      fat: 2.0,
      fiber: 0,
      portion: '60 g (circa 90 kcal)',
      source: 'approssimato (CREA, bresaola della Valtellina), da memoria',
    },
  },
  {
    id: 'mortadella',
    name: 'Mortadella',
    emoji: '🍖',
    category: 'carne',
    description:
      'Salume cotto di Bologna (IGP): impasto di maiale con cubetti di grasso, spezie e talvolta pistacchi. Profumata e morbida, da affettare sottile.',
    allergens: ['frutta-a-guscio'],
    priceBand: 2,
    spesa: {
      choose: [
        'IGP di Bologna: rosa uniforme, con cubetti di grasso bianchi e profumo di spezie.',
        'Con o senza pistacchi: leggi l’etichetta per l’allergene.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Affettata con pane', time: 'subito' },
        { name: 'A dadi nei ripieni di tortellini', time: 'secondo la ricetta' },
        { name: 'Mousse di mortadella', time: '10 min' },
      ],
      dosePerPerson: '50-70 g',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Intera o affettata, in carta o contenitore',
          lasts: 'intera 2-3 settimane, affettata 3-4 giorni',
        },
      ],
      spoiled: 'Superficie viscida, odore acido, cambio di colore.',
    },
    idee: {
      pairsWith: ['pane', 'pistacchi', 'crescentina', 'formaggio fresco', 'giardiniera', 'piadina'],
      dishes: ['Panino con mortadella', 'Tortellini', 'Mousse', 'Pizza con mortadella e stracciata'],
      substitutes: [{ use: 'prosciutto cotto', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 311,
      protein: 14.0,
      carbs: 1.0,
      fat: 28.0,
      fiber: 0,
      portion: '50 g (circa 155 kcal)',
      source: 'approssimato (CREA, mortadella), da memoria',
    },
  },
  {
    id: 'salame',
    name: 'Salame',
    emoji: '🍖',
    category: 'carne',
    description:
      'Insaccato crudo stagionato di maiale: ogni regione ha il suo (Milano, Felino, Napoli, Ventricina). Si affetta e si mangia crudo.',
    varieties: [
      { name: 'Milano e Felino', use: 'grana fine, delicati: tagliere, panini' },
      { name: 'Napoli e Ventricina', use: 'piccanti con peperoncino: tagliere, pizza' },
      { name: 'Salame trentino (Salsiccia secca)', use: 'poco stagionato, con aglio: tagliere, polenta' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Pelle sottile e naturale, bella fetta a grana uniforme; profumo di stagionato.',
        'Un salame intero, ben pieno, tiene meglio.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Affettato a tagliere o in panino', time: 'subito' },
        { name: 'A dadini in sughi, pizze e torte salate', time: '2-3 min' },
      ],
      dosePerPerson: '40-60 g',
    },
    conserva: {
      places: [
        { where: 'cantina', how: 'Intero in un luogo fresco e ventilato', lasts: 'mesi' },
        { where: 'frigo', how: 'Tagliato: coperto con pellicola sul taglio', lasts: '3-4 settimane' },
      ],
      spoiled: 'Odore rancido, muffe colorate sul taglio, consistenza molle.',
    },
    idee: {
      pairsWith: ['pane', 'formaggi', 'sottaceti', 'olive', 'pizza', 'fichi'],
      dishes: ['Tagliere di salumi', 'Pizza al salame', 'Panino al salame', 'Torta salata'],
      substitutes: [{ use: 'soppressata o salsiccia secca', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 411,
      protein: 24.0,
      carbs: 0.5,
      fat: 35.0,
      fiber: 0,
      portion: '40 g (circa 165 kcal)',
      source: 'approssimato (CREA, salame Milano), da memoria',
    },
  },
  {
    id: 'luganega',
    name: 'Luganega',
    emoji: '🌭',
    category: 'carne',
    description:
      'La salsiccia fresca di maiale lunga e sottile, tipica del Veneto, Lombardia e Trentino: spesso con carne e grasso, poco speziata. Si cuoce arrotolata a spirale.',
    priceBand: 2,
    spesa: {
      choose: [
        'Budello pieno e lucido, carne rosa e grasso bianco, odore di carne fresca.',
        'Dal macellaio, con carne di maiale e poco altro (sale, pepe, vino).',
      ],
      check: ['Colore grigiastro, budello molle e viscido, odore acido.'],
    },
    cucina: {
      methods: [
        { name: 'In padella a spirale con un dito d’acqua o vino, poi scoperta', time: '15-20 min' },
        { name: 'Alla griglia o in forno', time: '15-20 min' },
        { name: 'Sbriciolata in risotti e ragù', time: '10 min' },
      ],
      dosePerPerson: '150-200 g',
      rawToCooked: 'Perde il 15-20% del peso; cuocere fino a 71 °C al cuore',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '2 giorni' },
        { where: 'freezer', how: 'In porzioni', lasts: '3 mesi' },
      ],
      spoiled: 'Odore acido, budello viscido, colore grigio.',
    },
    idee: {
      pairsWith: ['polenta', 'fagioli', 'crauti', 'radicchio', 'vino rosso', 'patate', 'risotto'],
      dishes: [
        'Luganega e polenta',
        'Risotto con luganega',
        'Luganega e fagioli',
        'Ragù di luganega',
        'Luganega e crauti',
      ],
      substitutes: [{ use: 'salsiccia fresca di maiale', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 304,
      protein: 15.0,
      carbs: 0.5,
      fat: 27.0,
      fiber: 0,
      portion: '150 g (circa 455 kcal)',
      source: 'approssimato (CREA, salsiccia di maiale fresca), da memoria',
    },
    lessons: ['rosolare', 'tagli-del-maiale'],
  },
  {
    id: 'carne-salada',
    name: 'Carne salada',
    emoji: '🥩',
    category: 'carne',
    description:
      'Specialità del Trentino (Valle dell’Adige, Val di Non): manzo salato con sale, pepe e aromi, tenuto in salamoia per qualche settimana. Si mangia cruda affettata sottile o cotta.',
    priceBand: 3,
    spesa: {
      choose: [
        'Un pezzo intero, di colore rosso uniforme, profumo di spezie; meglio da macellerie trentine.',
        'Si trova anche affettata sottile, già pronta.',
      ],
      check: ['Troppo salata o troppo secca; macchie grigie.'],
    },
    cucina: {
      methods: [
        { name: 'Cruda a carpaccio con olio, limone, rucola e grana', time: 'subito' },
        { name: 'Scottata in padella o alla piastra', time: '2-3 min per lato' },
        { name: 'Cotta (bollita o in padella) con fagioli borlotti e olio', time: '20-30 min' },
      ],
      dosePerPerson: '80-120 g',
      rawToCooked: 'Perde peso, ma resta molto sapida',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nella sua pellicola o carta, in un contenitore', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'In porzioni, senza aria', lasts: '3 mesi' },
      ],
      spoiled: 'Odore acido, superficie viscida, macchie colorate.',
    },
    idee: {
      pairsWith: ['fagioli borlotti', 'rucola', 'grana', 'olio extravergine', 'limone', 'polenta', 'patate'],
      dishes: [
        'Carne salada e fagioli',
        'Carpaccio di carne salada',
        'Carne salada alla piastra',
        'Carne salada con polenta',
      ],
      substitutes: [{ use: 'bresaola', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 140,
      protein: 25.0,
      carbs: 0.5,
      fat: 4.0,
      fiber: 0,
      portion: '100 g',
      source: 'approssimato (tabelle di carne salada trentina e CREA, manzo salato), da memoria',
    },
    lessons: ['tagli-del-manzo', 'griglia-e-piastra'],
  },
  {
    id: 'fegato',
    name: 'Fegato',
    emoji: '🥩',
    category: 'carne',
    description:
      'Il più usato dei “quinto quarto”: di vitello, manzo o maiale, ricco di ferro e vitamina A. Si cuoce in fretta, altrimenti diventa duro.',
    varieties: [
      { name: 'Di vitello', use: 'il più tenero: alla veneziana (con cipolle), con burro e salvia' },
      { name: 'Di manzo', use: 'più forte: a fettine, con salse decise' },
      { name: 'Di maiale', use: 'fegatelli e polpette, spesso con rete di maiale' },
    ],
    priceBand: 2,
    spesa: {
      choose: ['Lucido, liscio, rosso scuro uniforme, senza macchie, profumo leggero.'],
      check: ['Macchie scure, superficie secca, odore forte.'],
    },
    cucina: {
      methods: [
        { name: 'Fettine sottili in padella con burro e salvia', time: '2-3 min per lato' },
        { name: 'Alla veneziana con cipolle stufate', time: '5-6 min' },
      ],
      dosePerPerson: '100-120 g',
      waste: 'Si tolgono la pellicina esterna e i nervi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In un contenitore chiuso', lasts: '1 giorno' },
        { where: 'freezer', how: 'A fettine, in porzioni', lasts: '3 mesi' },
      ],
      spoiled: 'Odore sgradevole, colore opaco o verdastro, viscido.',
    },
    idee: {
      pairsWith: ['cipolle', 'salvia', 'burro', 'aceto balsamico', 'vino bianco', 'polenta'],
      dishes: ['Fegato alla veneziana', 'Fegato al burro e salvia', 'Fegatini di pollo su crostini', 'Pâté'],
      substitutes: [{ use: 'fegatini di pollo (più delicati)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 135,
      protein: 20.0,
      carbs: 2.0,
      fat: 3.6,
      fiber: 0,
      portion: '100 g crudo',
      source: 'approssimato (CREA, fegato di bovino), da memoria',
    },
    lessons: ['rosolare', 'saltare'],
  },
]
