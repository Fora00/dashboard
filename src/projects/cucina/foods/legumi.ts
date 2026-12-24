// Glossario: legumi (CU4 part A). Tone and sections as verdura.ts.
//
// Sources: no web lookup was done for this file. Content is general Italian kitchen knowledge;
// nutrition numbers are from memory of the CREA (ex INRAN) Tabelle di composizione degli alimenti,
// per 100 g of edible part, DRY (secco) for dried legumes, rounded and sometimes approximated
// (lupini, tofu, tempeh, edamame, lenticchie rosse are the least certain). Not verified online.
// Other references: Il Cucchiaio d'Argento / Giallozafferano cooking times, Slow Food (cicerchie,
// lenticchie), Ministero della Salute (fridge 0-4 C, freezer -18 C). Times are practical averages.
// Allergens: only the EU 14 (soia, lupini; fresh and dried legumes are otherwise not listed).
import type { Food } from '../foods'

export const LEGUMI: readonly Food[] = [
  {
    id: 'ceci',
    name: 'Ceci',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Il legume della zuppa, dell’hummus e della farinata: farinoso e dolce, vuole un lungo ammollo. Ottimo anche in scatola e come farina.',
    varieties: [
      { name: 'Secchi', use: 'ammollo 12 ore, poi cottura lunga: zuppe, pasta e ceci, falafel' },
      { name: 'In scatola o vasetto', use: 'già cotti, da sciacquare: insalate, hummus, padella' },
      { name: 'Neri della Murgia', use: 'più piccoli e saporiti, cottura lunga: zuppe e piatti rustici' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Secchi: chicchi uniformi, lisci, color nocciola chiaro, confezione recente.',
        'In scatola: solo ceci e acqua (e sale).',
      ],
      check: ['Chicchi molto rugosi, scuri o con forellini: vecchi o attaccati da insetti.'],
    },
    cucina: {
      methods: [
        { name: 'Secchi in ammollo con un po’ di bicarbonato, poi bolliti', time: '12 ore + 60-90 min' },
        { name: 'In pentola a pressione', time: '25-30 min' },
        { name: 'In scatola in padella con aglio e rosmarino', time: '10 min' },
        { name: 'Al forno croccanti con olio e spezie', time: '25-30 min a 200 °C' },
      ],
      dosePerPerson: '70-80 g secchi (circa 200 g cotti); piatto unico con cereali',
      rawToCooked: 'Il peso raddoppia o più: 100 g secchi diventano circa 250 g cotti',
      waste: 'Nessuno (la pellicina si può togliere per l’hummus)',
    },
    conserva: {
      places: [
        {
          where: 'dispensa',
          how: 'Secchi in un barattolo chiuso, al buio e all’asciutto',
          lasts: '1-2 anni (più sono vecchi, più cuociono male)',
        },
        { where: 'frigo', how: 'Cotti, coperti dal loro liquido, in un contenitore chiuso', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Cotti, in porzioni con un poco di liquido', lasts: '6 mesi' },
      ],
      spoiled: 'Cotti: odore acido, liquido viscido. Secchi: farina fine sul fondo, forellini, odore di muffa.',
    },
    idee: {
      pairsWith: ['rosmarino', 'aglio', 'pasta', 'limone', 'cumino', 'tahina', 'spinaci'],
      dishes: ['Hummus', 'Pasta e ceci', 'Zuppa di ceci', 'Falafel', 'Farinata', 'Insalata di ceci e tonno'],
      substitutes: [{ use: 'fagioli cannellini', ratio: '1 a 1 (cotti)' }],
    },
    nutrition: {
      kcal: 316,
      protein: 20.9,
      carbs: 46.8,
      fat: 6.0,
      fiber: 13.6,
      portion: '80 g secchi (circa 200 g cotti)',
      source: 'CREA (secco), da memoria',
    },
    lessons: ['lessare-e-bollire', 'il-sale'],
  },
  {
    id: 'lenticchie',
    name: 'Lenticchie',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Il legume più veloce: non vuole ammollo e cuoce in mezz’ora. Quelle piccole e scure di Castelluccio o di Colfiorito sono le più pregiate.',
    varieties: [
      { name: 'Verdi o marroni', use: 'tengono la cottura: zuppe, contorni, insalate tiepide' },
      { name: 'Di Castelluccio (IGP)', use: 'minuscole, tenere e senza buccia dura: da sole, con un filo d’olio' },
      { name: 'Di Altamura e di Ustica', use: 'piccole e saporite: zuppe e contorni' },
      { name: 'Nere (beluga)', use: 'restano sode: insalate, accompagnamento a pesce' },
    ],
    priceBand: 2,
    spesa: {
      choose: [
        'Chicchi piccoli, uniformi e integri, di colore regolare.',
        'Confezione con anno di raccolta: meglio entro 1-2 anni.',
      ],
      check: ['Sassolini o chicchi spezzati: si controllano a mano prima di cuocere.'],
    },
    cucina: {
      methods: [
        { name: 'Bollite con sedano, carota e alloro', time: '25-35 min' },
        { name: 'In umido con soffritto e pomodoro', time: '30-40 min' },
        { name: 'In zuppa o passate', time: '35-45 min' },
      ],
      dosePerPerson: '60-80 g secchi',
      rawToCooked: '100 g secchi diventano circa 250 g cotti',
      waste: 'Nessuno; si sciacquano e si cercano i sassolini',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotte, in contenitore chiuso', lasts: '4 giorni' },
        { where: 'freezer', how: 'Cotte, in porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Cotte: odore acido e liquido viscido. Secche: muffa, odore di rancido, forellini.',
    },
    idee: {
      pairsWith: ['cotechino', 'salsiccia', 'riso', 'alloro', 'sedano', 'carota', 'aceto balsamico'],
      dishes: ['Lenticchie e cotechino', 'Zuppa di lenticchie', 'Pasta e lenticchie', 'Insalata di lenticchie'],
      substitutes: [{ use: 'lenticchie rosse (cuociono prima, si sfanno)', ratio: '1 a 1, metà tempo' }],
    },
    nutrition: {
      kcal: 291,
      protein: 22.7,
      carbs: 51.1,
      fat: 1.0,
      fiber: 13.8,
      portion: '70 g secche (circa 175 g cotte)',
      source: 'CREA (secco), da memoria',
    },
    lessons: ['soffritto', 'lessare-e-bollire'],
  },
  {
    id: 'lenticchie-rosse',
    name: 'Lenticchie rosse',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Lenticchie decorticate e spezzate: si sfanno in 10-15 minuti e fanno creme e dal senza ammollo. Base della cucina indiana.',
    priceBand: 2,
    spesa: {
      choose: [
        'Colore arancio vivo e uniforme, chicchi ben spaccati.',
        'Si trovano nei negozi bio e etnici, o al supermercato.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Bollite fino a sfarsi', time: '10-15 min' },
        { name: 'Dal con curcuma, cumino e latte di cocco', time: '20 min' },
        { name: 'Come base di polpette vegetali', time: '15 min + riposo' },
      ],
      dosePerPerson: '60-70 g secche',
      rawToCooked: '100 g secche diventano circa 250 g cotte',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1 anno' },
        { where: 'frigo', how: 'Cotte, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore rancido, muffa, insetti nel sacchetto.',
    },
    idee: {
      pairsWith: ['curcuma', 'cumino', 'zenzero', 'latte di cocco', 'pomodoro', 'carote'],
      dishes: ['Dal di lenticchie rosse', 'Crema di lenticchie', 'Polpette di lenticchie', 'Zuppa speziata'],
      substitutes: [{ use: 'piselli spezzati secchi', ratio: '1 a 1 (cuociono più a lungo)' }],
    },
    nutrition: {
      kcal: 330,
      protein: 24.0,
      carbs: 56.0,
      fat: 1.5,
      fiber: 11.0,
      portion: '70 g secche',
      source: 'approssimato (CREA, lenticchie), da memoria',
    },
  },
  {
    id: 'fagioli-cannellini',
    name: 'Fagioli cannellini',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Fagioli bianchi, morbidi e delicati: i classici della cucina toscana, all’uccelletto o in zuppa. Si trovano secchi e in scatola.',
    varieties: [
      { name: 'Cannellini secchi', use: 'ammollo 12 ore e cottura lunga: zuppe, all’uccelletto' },
      { name: 'In scatola', use: 'già cotti, da sciacquare: insalate, vellutate, pasta' },
      { name: 'Bianchi di Spagna', use: 'grandi e farinosi: insalate, zuppe di verdura' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Secchi: chicchi bianchi, interi, buccia liscia e non screpolata.',
        'In scatola: solo fagioli, acqua e sale.',
      ],
      check: ['Chicchi grigi o screpolati: vecchi, cuociono male e restano duri.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti dopo ammollo, partendo da acqua fredda senza sale', time: '12 ore + 60-90 min' },
        { name: 'In pentola a pressione', time: '25-30 min' },
        { name: 'All’uccelletto: salvia, pomodoro, aglio', time: '15 min' },
        { name: 'In vellutata frullati con olio', time: '10 min' },
      ],
      dosePerPerson: '70-80 g secchi',
      rawToCooked: '100 g secchi diventano circa 230 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Secchi in barattolo chiuso, al buio', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, nel loro liquido, in contenitore chiuso', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Cotti, in porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Cotti: odore acido, liquido filante. Secchi: forellini, polvere sul fondo.',
    },
    idee: {
      pairsWith: ['salvia', 'pomodoro', 'tonno', 'cipolla rossa', 'salsiccia', 'olio extravergine'],
      dishes: ['Fagioli all’uccelletto', 'Insalata di fagioli e tonno', 'Ribollita', 'Pasta e fagioli'],
      substitutes: [{ use: 'fagioli borlotti o ceci', ratio: '1 a 1 (cotti)' }],
    },
    nutrition: {
      kcal: 291,
      protein: 20.2,
      carbs: 47.5,
      fat: 2.0,
      fiber: 17.0,
      portion: '70 g secchi (circa 160 g cotti)',
      source: 'CREA (fagioli secchi), da memoria',
    },
    lessons: ['lessare-e-bollire', 'stufare'],
  },
  {
    id: 'borlotti-secchi',
    name: 'Fagioli borlotti secchi',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Fagioli screziati di rosso, cremosi e saporiti: la base di pasta e fagioli e della minestra di orzo trentina. Freschi sono in verdura.',
    varieties: [
      { name: 'Borlotti secchi', use: 'zuppe, pasta e fagioli, minestre d’orzo' },
      { name: 'Di Lamon (IGP)', use: 'pelle sottilissima e polpa cremosa: da soli, in zuppa' },
    ],
    priceBand: 1,
    spesa: {
      choose: [
        'Chicchi rosa con screziature rosse, lucidi e interi.',
        'In scatola: comodi per la pasta e fagioli veloce.',
      ],
      check: ['Colore spento e buccia rugosa: vecchi.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti dopo ammollo con salvia e aglio', time: '12 ore + 60-90 min' },
        { name: 'In pentola a pressione', time: '25-30 min' },
        { name: 'In zuppa con pasta, orzo o riso', time: '45 min' },
      ],
      dosePerPerson: '70-80 g secchi',
      rawToCooked: '100 g secchi diventano circa 230 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, nel liquido', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Cotti, in porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido, liquido viscido; secchi con forellini o muffa.',
    },
    idee: {
      pairsWith: ['salvia', 'rosmarino', 'pasta', 'orzo', 'cotenna', 'cipolla'],
      dishes: ['Pasta e fagioli', 'Minestra d’orzo e fagioli', 'Fagioli in umido', 'Crema di borlotti'],
      substitutes: [{ use: 'fagioli cannellini', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 293,
      protein: 20.0,
      carbs: 48.0,
      fat: 2.0,
      fiber: 17.0,
      portion: '70 g secchi',
      source: 'CREA (fagioli secchi), da memoria',
    },
    lessons: ['lessare-e-bollire', 'soffritto'],
  },
  {
    id: 'fagioli-neri',
    name: 'Fagioli neri',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Fagioli scuri dal sapore intenso e terroso, della cucina sudamericana e messicana. Tengono bene la cottura.',
    priceBand: 2,
    spesa: {
      choose: ['Chicchi lucidi, neri e interi, confezione recente.', 'In scatola: comodi per burrito e insalate.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti dopo ammollo', time: '12 ore + 60-80 min' },
        { name: 'In pentola a pressione', time: '25-30 min' },
        { name: 'Schiacciati in padella con cipolla e spezie', time: '10 min' },
      ],
      dosePerPerson: '70 g secchi',
      rawToCooked: '100 g secchi diventano circa 240 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, in contenitore chiuso', lasts: '4-5 giorni' },
        { where: 'freezer', how: 'Cotti, in porzioni', lasts: '6 mesi' },
      ],
      spoiled: 'Odore acido, liquido filante, muffa.',
    },
    idee: {
      pairsWith: ['riso', 'cumino', 'peperoncino', 'lime', 'coriandolo', 'avocado', 'mais'],
      dishes: ['Burrito bowl', 'Zuppa di fagioli neri', 'Hamburger vegetale', 'Insalata messicana'],
      substitutes: [{ use: 'fagioli borlotti', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 300,
      protein: 21.0,
      carbs: 50.0,
      fat: 1.5,
      fiber: 16.0,
      portion: '70 g secchi',
      source: 'approssimato (CREA, fagioli secchi), da memoria',
    },
  },
  {
    id: 'fagioli-dallocchio',
    name: 'Fagioli dall’occhio',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Piccoli fagioli bianchi con un occhio nero: delicati e a cottura rapida, tradizionali in Toscana e nel Sud. Non vogliono ammollo lungo.',
    priceBand: 1,
    spesa: {
      choose: ['Chicchi uniformi con l’occhio ben definito.', 'Si trovano anche in scatola.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti dopo breve ammollo (4-6 ore)', time: '30-40 min' },
        { name: 'In insalata con cipolla rossa e tonno', time: '10 min' },
        { name: 'In zuppa con verdure', time: '35 min' },
      ],
      dosePerPerson: '70 g secchi',
      rawToCooked: '100 g secchi diventano circa 230 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore acido o viscido, muffa.',
    },
    idee: {
      pairsWith: ['tonno', 'cipolla rossa', 'pomodori', 'prezzemolo', 'cotenna'],
      dishes: ['Insalata di fagioli dall’occhio', 'Zuppa di verdure e fagioli', 'Fagioli con cotenne'],
      substitutes: [{ use: 'fagioli cannellini', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 300,
      protein: 23.0,
      carbs: 46.0,
      fat: 1.5,
      fiber: 10.0,
      portion: '70 g secchi',
      source: 'approssimato (CREA), da memoria',
    },
  },
  {
    id: 'fagioli-azuki',
    name: 'Fagioli azuki',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Piccoli fagioli rossi giapponesi, dolci e farinosi: salati nel riso, dolci nell’anko. Cuociono senza ammollo lungo.',
    priceBand: 2,
    spesa: {
      choose: ['Chicchi piccoli e rosso scuro, lucidi.', 'Si trovano nei negozi bio e orientali.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti dopo ammollo di 4 ore', time: '40-50 min' },
        { name: 'Cotti con riso integrale', time: '50 min' },
        { name: 'Schiacciati con zucchero per l’anko', time: '15 min' },
      ],
      dosePerPerson: '50-60 g secchi',
      rawToCooked: '100 g secchi diventano circa 220 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore acido, muffa, forellini.',
    },
    idee: {
      pairsWith: ['riso', 'zucchero di canna', 'zenzero', 'zucca', 'alga kombu'],
      dishes: ['Anko (pasta dolce)', 'Riso e azuki', 'Zuppa di azuki e zucca'],
      substitutes: [{ use: 'fagioli borlotti', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 320,
      protein: 20.0,
      carbs: 54.0,
      fat: 0.5,
      fiber: 12.0,
      portion: '60 g secchi',
      source: 'approssimato (USDA/CREA), da memoria',
    },
  },
  {
    id: 'cicerchie',
    name: 'Cicerchie',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Legume antico dell’Italia centrale (Marche, Umbria, Puglia, Abruzzo), a forma di dado schiacciato. Sapore tra il cece e la fava, quasi dimenticato.',
    priceBand: 3,
    spesa: {
      choose: ['Chicchi interi, chiari, uniformi. Da produttori locali o da botteghe di prodotti tipici.'],
      check: [
        'Vanno consumate in quantità moderate e non quotidianamente: contengono sostanze che a dosi molto alte possono dare problemi.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Ammollo lungo, poi bollite', time: '12-24 ore + 90 min' },
        { name: 'In zuppa con cipolla e pomodoro', time: '90 min' },
      ],
      dosePerPerson: '60-70 g secche',
      rawToCooked: '100 g secche diventano circa 220 g cotte',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotte, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore acido, muffa, forellini.',
    },
    idee: {
      pairsWith: ['rosmarino', 'pomodoro', 'cipolla', 'pasta fresca', 'olio extravergine'],
      dishes: ['Zuppa di cicerchie', 'Pasta e cicerchie', 'Cicerchie in umido'],
      substitutes: [{ use: 'ceci', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 330,
      protein: 24.0,
      carbs: 48.0,
      fat: 2.5,
      fiber: 10.0,
      portion: '60 g secche',
      source: 'approssimato (CREA), da memoria',
    },
  },
  {
    id: 'fave-secche',
    name: 'Fave secche',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Fave essiccate, spesso già decorticate: base del purè pugliese “fave e cicoria” e delle zuppe del Sud. Fresche sono in verdura.',
    priceBand: 1,
    spesa: {
      choose: ['Decorticate (chiare, spaccate) per il purè; con la buccia per le zuppe lunghe.'],
    },
    cucina: {
      methods: [
        { name: 'Decorticate: bollite senza ammollo fino a sfarsi', time: '45-60 min' },
        { name: 'Con la buccia: ammollo 12 ore, poi bollite', time: '12 ore + 60 min' },
      ],
      dosePerPerson: '60-70 g secche',
      rawToCooked: '100 g secche diventano circa 220 g cotte',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Purè o fave cotte, in contenitore chiuso', lasts: '3-4 giorni' },
      ],
      spoiled: 'Odore acido o di muffa, forellini.',
    },
    idee: {
      pairsWith: ['cicoria', 'olio extravergine', 'cipolla', 'pane', 'guanciale'],
      dishes: ['Purè di fave e cicoria', 'Macco di fave', 'Zuppa di fave'],
      substitutes: [{ use: 'piselli spezzati o ceci', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 341,
      protein: 25.0,
      carbs: 53.0,
      fat: 2.0,
      fiber: 25.0,
      portion: '60 g secche',
      source: 'CREA (secco), da memoria',
    },
    lessons: ['lessare-e-bollire'],
  },
  {
    id: 'piselli-secchi',
    name: 'Piselli secchi',
    emoji: '🫛',
    category: 'legumi',
    description:
      'Piselli essiccati, interi o spezzati: le zuppe di piselli nordiche e la minestra che si sfa da sola. Freschi sono in verdura.',
    varieties: [
      { name: 'Spezzati', use: 'si sfanno senza ammollo: creme, zuppe, dal' },
      { name: 'Interi', use: 'ammollo 8 ore: zuppe, contorni' },
    ],
    priceBand: 1,
    spesa: {
      choose: ['Colore verde o giallo uniforme, chicchi integri o ben spaccati.'],
    },
    cucina: {
      methods: [
        { name: 'Spezzati: bolliti senza ammollo', time: '30-40 min' },
        { name: 'Interi: dopo ammollo', time: '8 ore + 50 min' },
      ],
      dosePerPerson: '60-70 g secchi',
      rawToCooked: '100 g secchi diventano circa 230 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore acido, muffa, forellini.',
    },
    idee: {
      pairsWith: ['speck', 'menta', 'cipolla', 'crostini', 'patate'],
      dishes: ['Crema di piselli secchi', 'Zuppa con speck', 'Dal di piselli'],
      substitutes: [{ use: 'lenticchie rosse', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 286,
      protein: 21.7,
      carbs: 48.0,
      fat: 2.0,
      fiber: 16.0,
      portion: '60 g secchi',
      source: 'approssimato (CREA, piselli secchi), da memoria',
    },
  },
  {
    id: 'soia',
    name: 'Soia',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Il legume più proteico, molto grasso e povero di amido: da lei vengono tofu, tempeh, latte e salsa di soia. Il seme intero secco è poco usato in cucina.',
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: [
        'Semi gialli secchi, o derivati (latte, tofu, tempeh) con ingredienti semplici.',
        'Meglio soia biologica e senza OGM.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Semi secchi: ammollo lungo, bolliti', time: '12 ore + 90-120 min' },
        { name: 'Fiocchi o granulare: reidratati in acqua calda', time: '10 min' },
      ],
      dosePerPerson: '40-50 g secchi',
      rawToCooked: '100 g secchi diventano circa 250 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotta, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore rancido (molto grasso), muffa.',
    },
    idee: {
      pairsWith: ['salsa di soia', 'zenzero', 'aglio', 'riso', 'verdure saltate'],
      dishes: ['Soia in umido', 'Hamburger di soia', 'Ragù di soia'],
      substitutes: [{ use: 'ceci o fagioli', ratio: '1 a 1 (meno proteine)' }],
    },
    nutrition: {
      kcal: 394,
      protein: 36.9,
      carbs: 12.0,
      fat: 18.1,
      fiber: 15.7,
      portion: '40 g secchi',
      source: 'CREA (secco), da memoria',
    },
  },
  {
    id: 'edamame',
    name: 'Edamame',
    emoji: '🫛',
    category: 'legumi',
    description:
      'Semi di soia freschi, ancora verdi, nel baccello: si lessano e si mangiano con il sale. Si trovano surgelati.',
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: [
        'Surgelati, nel baccello o sgusciati: già pronti da scongelare in 5 minuti.',
        'Freschi, baccelli verdi e pieni.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Lessati nel baccello con sale', time: '5-6 min' },
        { name: 'Sgusciati in insalate e bowl', time: '3 min' },
      ],
      dosePerPerson: '100-150 g nel baccello',
      waste: 'Circa 50% (il baccello non si mangia)',
    },
    conserva: {
      places: [
        { where: 'freezer', how: 'Nel loro sacchetto, mai scongelati e ricongelati', lasts: '12 mesi' },
        { where: 'frigo', how: 'Freschi in un sacchetto', lasts: '2 giorni' },
      ],
      spoiled: 'Baccelli molli e scuri, odore acido.',
    },
    idee: {
      pairsWith: ['sale grosso', 'sesamo', 'lime', 'riso', 'salmone'],
      dishes: ['Edamame salati', 'Poke bowl', 'Insalata di riso con edamame', 'Hummus di edamame'],
      substitutes: [{ use: 'piselli freschi o fave sgusciate', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 122,
      protein: 11.9,
      carbs: 8.9,
      fat: 5.2,
      fiber: 5.2,
      portion: '100 g sgusciati',
      source: 'approssimato (USDA/CREA, soia fresca), da memoria',
    },
  },
  {
    id: 'tofu',
    name: 'Tofu',
    emoji: '⬜',
    category: 'legumi',
    description:
      'Il “formaggio” di soia: coagulato dal latte di soia, neutro di sapore e spugnoso, prende il gusto di ciò con cui cuoce. Setoso o compatto.',
    varieties: [
      { name: 'Compatto (firm)', use: 'si taglia e si cuoce: padella, griglia, forno, spiedini' },
      { name: 'Setoso (silken)', use: 'cremoso: zuppe, creme, dolci, maionese vegetale' },
      { name: 'Affumicato', use: 'più saporito: panini, insalate, ripieni' },
    ],
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: ['Ingredienti: soia, acqua, coagulante (nigari).', 'Per cuocere: compatto, confezione sigillata.'],
      check: ['Controlla la scadenza: dopo l’apertura dura pochissimo.'],
    },
    cucina: {
      methods: [
        { name: 'Pressato (30 min), a cubetti in padella con salsa di soia', time: '8-10 min' },
        { name: 'Al forno marinato', time: '25 min a 200 °C' },
        { name: 'Nelle zuppe, a pezzi', time: '5 min' },
      ],
      dosePerPerson: '100-150 g',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Aperto: in un contenitore coperto d’acqua, da cambiare ogni giorno',
          lasts: '3-4 giorni',
        },
        { where: 'freezer', how: 'Intero: cambia struttura, diventa più spugnoso e masticabile', lasts: '3 mesi' },
      ],
      spoiled: 'Odore acido, superficie viscida, colore giallastro.',
    },
    idee: {
      pairsWith: ['salsa di soia', 'zenzero', 'aglio', 'sesamo', 'verdure saltate', 'riso'],
      dishes: ['Tofu saltato con verdure', 'Tofu alla piastra', 'Scramble di tofu', 'Zuppa miso e tofu'],
      substitutes: [{ use: 'ricotta (per i ripieni)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 120,
      protein: 12.0,
      carbs: 2.0,
      fat: 7.0,
      fiber: 0.5,
      portion: '100 g',
      source: 'approssimato (tofu compatto), da memoria',
    },
    lessons: ['rosolare', 'saltare'],
  },
  {
    id: 'tempeh',
    name: 'Tempeh',
    emoji: '🟫',
    category: 'legumi',
    description:
      'Soia fermentata in un panetto compatto, dal sapore di noce e fungo. Più saporito e digeribile del tofu, ottimo da rosolare.',
    allergens: ['soia'],
    priceBand: 2,
    spesa: {
      choose: ['Panetto compatto con patina bianca uniforme: è il fungo utile.', 'Si trova nei negozi bio.'],
      check: ['Macchie nere estese o odore di ammoniaca: da scartare.'],
    },
    cucina: {
      methods: [
        { name: 'A fette sottili in padella con olio', time: '4-5 min per lato' },
        { name: 'Marinato e poi al forno', time: '20 min a 200 °C' },
        { name: 'Sbriciolato come ragù vegetale', time: '10 min' },
      ],
      dosePerPerson: '100 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nella sua confezione o in un contenitore chiuso', lasts: '5-7 giorni' },
        { where: 'freezer', how: 'A pezzi', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, colore verde o nero esteso, viscido.',
    },
    idee: {
      pairsWith: ['salsa di soia', 'zenzero', 'lime', 'riso', 'peperoncino', 'cavoli'],
      dishes: ['Tempeh croccante', 'Tempeh in agrodolce', 'Ragù di tempeh', 'Bowl di tempeh e verdure'],
      substitutes: [{ use: 'tofu compatto', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 193,
      protein: 18.5,
      carbs: 9.4,
      fat: 10.8,
      fiber: 5.0,
      portion: '100 g',
      source: 'approssimato (USDA), da memoria',
    },
  },
  {
    id: 'lupini',
    name: 'Lupini',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Semi gialli amari, venduti già dissalati in salamoia: stuzzichino del Centro-Sud e legume molto proteico. Allergene riconosciuto.',
    allergens: ['lupini'],
    priceBand: 1,
    spesa: {
      choose: [
        'In salamoia in vasetto, già pronti da mangiare.',
        'Secchi: richiedono giorni di ammollo e cambi d’acqua per togliere l’amaro: meglio evitare.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Sgocciolati e sciacquati, mangiati da soli', time: 'subito' },
        { name: 'Nelle insalate con olio e limone', time: 'subito' },
      ],
      dosePerPerson: '50-80 g (sgocciolati)',
      waste: 'La buccia si toglie con le dita mangiando',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Vasetto chiuso', lasts: 'fino alla scadenza' },
        { where: 'frigo', how: 'Aperti: nella salamoia, vasetto chiuso', lasts: '5-7 giorni' },
      ],
      spoiled: 'Salamoia torbida e filante, odore acido, muffa.',
    },
    idee: {
      pairsWith: ['olio extravergine', 'limone', 'peperoncino', 'olive', 'aperitivo'],
      dishes: ['Lupini come stuzzichino', 'Insalata di lupini', 'Farina di lupini nei panificati'],
      substitutes: [{ use: 'edamame o ceci come snack proteico', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 371,
      protein: 36.2,
      carbs: 7.2,
      fat: 9.7,
      fiber: 30.0,
      portion: '50 g (sgocciolati, circa 70 kcal)',
      source: 'approssimato (CREA, lupini secchi), da memoria; in salamoia molto meno (circa 115 kcal)',
    },
  },
  {
    id: 'fagioli-mung',
    name: 'Fagioli mung',
    emoji: '🫘',
    category: 'legumi',
    description:
      'Piccoli fagioli verdi: si cuociono in 30 minuti senza ammollo, si germogliano e si usano nella cucina indiana e cinese.',
    priceBand: 2,
    spesa: {
      choose: ['Chicchi verdi, piccoli, uniformi. Anche decorticati (gialli) per i dal.'],
    },
    cucina: {
      methods: [
        { name: 'Bolliti senza ammollo lungo', time: '30-40 min' },
        { name: 'Decorticati in dal', time: '20 min' },
        { name: 'Germogliati in barattolo (3-4 giorni)', time: 'crudi' },
      ],
      dosePerPerson: '60 g secchi',
      rawToCooked: '100 g secchi diventano circa 230 g cotti',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso', lasts: '1-2 anni' },
        { where: 'frigo', how: 'Cotti, in contenitore chiuso', lasts: '4 giorni' },
      ],
      spoiled: 'Odore acido o di muffa, forellini.',
    },
    idee: {
      pairsWith: ['curcuma', 'cumino', 'zenzero', 'riso', 'latte di cocco'],
      dishes: ['Dal mung', 'Zuppa di mung', 'Germogli di soia (mung)', 'Burger vegetale'],
      substitutes: [{ use: 'lenticchie verdi', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 320,
      protein: 23.9,
      carbs: 46.0,
      fat: 1.2,
      fiber: 16.0,
      portion: '60 g secchi',
      source: 'approssimato (USDA/CREA), da memoria',
    },
  },
  {
    id: 'farina-di-ceci',
    name: 'Farina di ceci',
    emoji: '🌾',
    category: 'legumi',
    description:
      'Ceci macinati: senza glutine, per farinata, panelle e pastelle croccanti. Ha un sapore di legume che si attenua con la cottura.',
    priceBand: 2,
    spesa: {
      choose: ['Colore giallo chiaro, odore pulito di legume.', 'Meglio la farina di ceci cruda, non tostata.'],
      check: ['Odore di rancido o di muffa: scartala.'],
    },
    cucina: {
      methods: [
        { name: 'Farinata: pastella 1:1 farina:acqua, riposo e forno caldo', time: '20-25 min a 250 °C' },
        { name: 'Panelle fritte', time: '3-4 min' },
        { name: 'Per pastelle croccanti senza glutine', time: 'secondo la frittura' },
      ],
      dosePerPerson: '60-80 g (per la farinata)',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'In barattolo chiuso, al buio', lasts: '6-8 mesi' },
        { where: 'freezer', how: 'Se vuoi tenerla di più, in sacchetto', lasts: '12 mesi' },
      ],
      spoiled: 'Odore rancido, grumi, insetti.',
    },
    idee: {
      pairsWith: ['rosmarino', 'olio extravergine', 'pepe', 'cipolla', 'zucchine'],
      dishes: ['Farinata', 'Panelle', 'Frittelle di verdure con pastella di ceci', 'Frittata senza uova'],
      substitutes: [{ use: 'farina di piselli', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 336,
      protein: 22.0,
      carbs: 49.0,
      fat: 5.8,
      fiber: 10.0,
      portion: '60 g',
      source: 'approssimato (CREA), da memoria',
    },
  },
  {
    id: 'ceci-in-barattolo',
    name: 'Ceci in barattolo',
    emoji: '🥫',
    category: 'legumi',
    description:
      'Ceci già cotti, in scatola o in vetro: si scolano, si sciacquano e sono pronti. Un barattolo ne dà circa 240 g.',
    allergens: [],
    priceBand: 1,
    spesa: { choose: ['Solo ceci, acqua e sale.', 'Guarda il peso sgocciolato, non quello totale.'] },
    cucina: {
      methods: [{ name: 'Scolati e sciacquati: insalate, hummus, sughi' }],
      dosePerPerson: '120 g sgocciolati, mezzo barattolo',
    },
    conserva: {
      places: [
        { where: 'dispensa', how: 'Chiusi', lasts: 'fino alla data sul barattolo' },
        { where: 'frigo', how: 'Aperti, in un contenitore chiuso', lasts: '2-3 giorni' },
      ],
      spoiled: 'Barattolo gonfio, odore acido.',
    },
    idee: {
      pairsWith: ['rosmarino', 'aglio', 'tonno', 'limone'],
      dishes: ['Hummus', 'Pasta e ceci', 'Insalata di ceci e tonno'],
      substitutes: [{ use: 'ceci secchi, 40 g ogni 100 g già cotti, con ammollo e cottura' }],
    },
    nutrition: {
      kcal: 120,
      protein: 7,
      carbs: 16,
      fat: 2.5,
      fiber: 6,
      portion: 'mezzo barattolo, 120 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'hummus',
    name: 'Hummus',
    emoji: '🧆',
    category: 'legumi',
    description:
      'Crema mediorientale di ceci, tahina, limone e aglio. Pronta in vaschetta o fatta in casa in pochi minuti con i ceci in barattolo.',
    allergens: ['sesamo'],
    priceBand: 2,
    spesa: {
      choose: ['Ceci e tahina tra i primi ingredienti, olio di oliva.'],
      check: ['Guarda la scadenza: aperto dura pochi giorni.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo, da spalmare o per intingere le verdure' },
        { name: 'In casa: ceci, tahina, limone, aglio e acqua fredda nel frullatore', time: '10 min' },
        { name: 'Allungato con acqua, come condimento di bowl e pasta' },
      ],
      dosePerPerson: '50-60 g (2 cucchiai abbondanti)',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Chiuso, con un filo d’olio sopra', lasts: '3-4 giorni da aperto o fatto in casa' },
        { where: 'freezer', how: 'In vaschetta; poi si rimescola con un po’ d’olio', lasts: '2-3 mesi' },
      ],
      spoiled: 'Odore acido, bollicine, muffa.',
    },
    idee: {
      pairsWith: ['carote', 'sedano', 'cetrioli', 'pane', 'paprika', 'pomodori secchi'],
      dishes: ['Hummus con verdure crude', 'Toast con hummus e verdure', 'Bowl di cereali e hummus'],
      substitutes: [{ use: 'ceci schiacciati con olio e limone', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 240,
      protein: 7.5,
      carbs: 14,
      fat: 17,
      fiber: 5,
      portion: '2 cucchiai, 50 g',
      source: 'Valori medi (stima, da memoria)',
    },
  },
  {
    id: 'seitan',
    name: 'Seitan',
    emoji: '🥩',
    category: 'legumi',
    description:
      'Glutine di frumento cotto in un brodo saporito: non è un legume, ma sta qui con le altre proteine vegetali. Sodo e molto proteico; non adatto ai celiaci.',
    allergens: ['glutine', 'soia'],
    priceBand: 2,
    spesa: {
      choose: ['Pochi ingredienti: glutine di frumento, acqua, salsa di soia, aromi.'],
      check: ['Il sale: alcuni ne hanno molto.'],
    },
    cucina: {
      methods: [
        { name: 'A fette in padella ben calda, con poco olio', time: '3-4 min per lato' },
        { name: 'A straccetti saltato con le verdure', time: '5-6 min' },
        { name: 'Tritato, per il ragù', time: '20-30 min nel sugo' },
      ],
      dosePerPerson: '100-120 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Aperto, in un contenitore chiuso, meglio nel suo liquido', lasts: '3-4 giorni' },
        { where: 'freezer', how: 'A fette, separate con carta da forno', lasts: '3 mesi' },
      ],
      spoiled: 'Superficie viscida, odore acido, muffa.',
    },
    idee: {
      pairsWith: ['salsa di soia', 'funghi', 'peperoni', 'cipolle', 'rosmarino', 'limone'],
      dishes: ['Seitan alla piastra', 'Scaloppine di seitan al limone', 'Spezzatino di seitan', 'Ragù di seitan'],
      substitutes: [{ use: 'tempeh o tofu compatto (senza glutine)', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 120,
      protein: 22,
      carbs: 4,
      fat: 1.5,
      fiber: 1,
      portion: '100 g',
      source: 'Valori medi (stima, da memoria)',
    },
    lessons: ['rosolare', 'saltare'],
  },
  {
    id: 'tagliata-vegana',
    name: 'Tagliata vegana',
    emoji: '🌱',
    category: 'legumi',
    description:
      'Fette pronte a base di proteine vegetali (soia, frumento o piselli) che imitano la tagliata di carne. Si scaldano in pochi minuti.',
    allergens: ['soia', 'glutine'],
    priceBand: 3,
    spesa: {
      choose: ['Proteine vegetali al primo posto, lista di ingredienti corta.'],
      check: ['Gli allergeni cambiano con la marca: leggi l’etichetta.', 'Il sale, spesso alto.'],
    },
    cucina: {
      methods: [{ name: 'In padella calda con poco olio, senza cuocerla troppo: si asciuga', time: '4-6 min' }],
      dosePerPerson: '80-100 g',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nella confezione; aperta, in un contenitore chiuso', lasts: '1-2 giorni da aperta' },
        { where: 'freezer', how: 'Entro la scadenza, se l’etichetta lo permette', lasts: '2-3 mesi' },
      ],
      spoiled: 'Confezione gonfia, odore acido, superficie viscida.',
    },
    idee: {
      pairsWith: ['rucola', 'pomodorini', 'aceto balsamico', 'patate', 'funghi'],
      dishes: ['Tagliata vegana con rucola e pomodorini', 'Piadina con tagliata vegana', 'Bowl con riso e verdure'],
      substitutes: [{ use: 'seitan a fette', ratio: '1 a 1' }],
    },
    nutrition: {
      kcal: 180,
      protein: 20,
      carbs: 7,
      fat: 7,
      fiber: 5,
      portion: '80 g',
      source: 'Valori medi (stima, da memoria): cambiano con la marca',
    },
    lessons: ['rosolare'],
  },
]
