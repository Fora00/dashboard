// Glossario: formaggi (CU4, part B). The Trentino cheeses say "Trentino" in their description.
//
// Sources: no web lookup was done for this file. Written from memory of:
// - CREA (ex INRAN), Tabelle di composizione degli alimenti (alimentinutrizione.it): macros per
//   100 g of edible part (rind excluded), rounded; the Trentino cheeses are not all in CREA, their
//   values are typical averages from the producers' data sheets (Trentingrana, Concast, Cavit,
//   Caseificio Sociale) and may vary by batch and ageing;
// - Consorzio Trentingrana, Concast Trentingrana, Visit Trentino and Slow Food pages for the
//   local cheeses (Puzzone di Moena DOP, Vezzena, Spressa delle Giudicarie DOP, Casolet,
//   Asiago DOP, Fontal);
// - Ministero della Salute, "Conservazione degli alimenti in casa" for storage.
// Times and doses are practical averages. Allergens: all cheeses carry "latte". Cheese portion in
// Italian guidelines: 50 g fresh, 30 g aged.
import type { Food } from '../foods'

export const FORMAGGI: readonly Food[] = [
  {
    id: 'parmigiano-reggiano',
    name: 'Parmigiano Reggiano',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio DOP a pasta dura, cotta e stagionata, da latte vaccino crudo: 12, 24 o 36 mesi. Il re della grattugia: sapido, granuloso, ricchissimo di umami.',
    varieties: [
      { name: '12 mesi', use: 'più morbido e lattico: da tavola con miele, frutta' },
      { name: '24 mesi', use: 'il classico: grattugiato su pasta, risotti, in scaglie' },
      { name: '36 mesi o più', use: 'friabile e sapido: pochi grani sui piatti, con aceto balsamico' },
      { name: 'La crosta', use: 'si butta nel brodo o nella zuppa: dà sapore' },
    ],
    allergens: ['latte'],
    priceBand: 3,
    spesa: {
      choose: [
        'Marchio a puntini sulla crosta (“Parmigiano Reggiano”).',
        'Pasta paglierina, con i cristalli bianchi di tirosina (se stagionato).',
      ],
      check: ['Compralo a pezzi dal banco più che grattugiato in busta: perde aroma.'],
    },
    cucina: {
      methods: [
        { name: 'Grattugiato a crudo su pasta e risotti' },
        { name: 'In scaglie su carne cruda, insalate' },
        { name: 'Cottura in forno (cialde, gratin)', time: '5-8 min a 200 °C' },
        { name: 'La crosta in zuppe e brodi', time: '20-30 min' },
      ],
      dosePerPerson: '10-20 g grattugiato a piatto; 30-50 g da tavola',
      waste: 'La crosta si mangia cotta o si usa nei brodi',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In un panno umido o carta da forno e poi in un contenitore: senza pellicola, che lo fa sudare',
          lasts: '3-4 settimane, anche di più',
        },
        { where: 'freezer', how: 'Grattugiato in sacchetti, si usa subito a pioggia', lasts: '6 mesi' },
      ],
      spoiled:
        'Muffa verde-azzurra in superficie: taglia 2 cm intorno e usa il resto. Odore di rancido o ammoniaca = buttalo.',
    },
    idee: {
      pairsWith: ['pasta', 'risotto', 'aceto balsamico', 'pere', 'miele', 'prosciutto', 'rucola'],
      dishes: [
        'Cacio e pepe (con pecorino)',
        'Risotto alla parmigiana',
        'Parmigiana di melanzane',
        'Scaglie con pere e miele',
        'Brodo con la crosta',
      ],
      substitutes: [
        { use: 'Grana Padano', ratio: '1 a 1' },
        { use: 'Trentingrana', ratio: '1 a 1' },
        { use: 'Pecorino per un gusto più piccante', ratio: '2 a 3' },
      ],
    },
    nutrition: {
      kcal: 392,
      protein: 33.5,
      carbs: 0,
      fat: 28.1,
      fiber: 0,
      portion: '30 g (grattugiato 10-20 g)',
      source: 'CREA (parmigiano-reggiano)',
    },
    lessons: ['mantecare'],
  },
  {
    id: 'grana-padano',
    name: 'Grana Padano',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio DOP della Pianura Padana, simile al Parmigiano ma più dolce e meno stagionato (9-24 mesi), da latte parzialmente scremato.',
    varieties: [
      { name: '9-16 mesi', use: 'dolce e morbido: da tavola, con la frutta' },
      { name: 'Oltre 20 mesi', use: 'granuloso: grattugiato su primi, risotti, minestre' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio a fuoco con la scritta “Grana Padano” in rilievo.', 'Pasta compatta, color paglierino chiaro.'],
    },
    cucina: {
      methods: [
        { name: 'Grattugiato a crudo' },
        { name: 'In scaglie su insalate e carpacci' },
        { name: 'La crosta nei brodi e nelle zuppe', time: '20-30 min' },
      ],
      dosePerPerson: '10-20 g grattugiato; 30 g da tavola',
      waste: 'La crosta si usa nei brodi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta da forno, poi in un contenitore', lasts: '3-4 settimane' },
        { where: 'freezer', how: 'Grattugiato', lasts: '6 mesi' },
      ],
      spoiled: 'Muffa verde-blu: taglia 2 cm intorno e usa il resto. Odore di rancido = buttalo.',
    },
    idee: {
      pairsWith: ['pasta', 'risotto', 'minestroni', 'prosciutto', 'pere', 'miele'],
      dishes: ['Pasta al pomodoro con grana', 'Risotto allo zafferano', 'Minestrone con la crosta', 'Scaglie e pere'],
      substitutes: [
        { use: 'Parmigiano Reggiano', ratio: '1 a 1' },
        { use: 'Trentingrana', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 384,
      protein: 33,
      carbs: 0,
      fat: 28,
      fiber: 0,
      portion: '30 g',
      source: 'CREA (grana padano)',
    },
    lessons: ['mantecare'],
  },
  {
    id: 'trentingrana',
    name: 'Trentingrana',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino: il grana prodotto in Trentino con latte di montagna (Concast Trentingrana). Pasta dura, dolce e fragrante, stagionato 12-24 mesi. Si usa come il Grana Padano.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio “Trentingrana”.', 'Pasta paglierina con cristalli, profumo di latte e fieno.'],
    },
    cucina: {
      methods: [
        { name: 'Grattugiato su canederli in brodo, zuppe e primi' },
        { name: 'In scaglie con speck e mele' },
        { name: 'La crosta nei brodi', time: '20-30 min' },
      ],
      dosePerPerson: '10-20 g grattugiato; 30 g da tavola',
      waste: 'La crosta si usa nei brodi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta da forno, poi in un contenitore', lasts: '3-4 settimane' },
        { where: 'freezer', how: 'Grattugiato', lasts: '6 mesi' },
      ],
      spoiled: 'Muffa verde-blu: taglia 2 cm intorno e usa il resto. Odore di rancido = buttalo.',
    },
    idee: {
      pairsWith: ['canederli', 'speck', 'mele', 'polenta', 'funghi', 'miele'],
      dishes: [
        'Canederli in brodo con Trentingrana',
        'Risotto ai funghi',
        'Scaglie con speck e mele',
        'Zuppa d’orzo trentina',
      ],
      substitutes: [
        { use: 'Grana Padano', ratio: '1 a 1' },
        { use: 'Parmigiano Reggiano', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 390,
      protein: 33,
      carbs: 0,
      fat: 28,
      fiber: 0,
      portion: '30 g',
      source: 'Valori medi del produttore (come il Grana Padano; non nella tabella CREA)',
    },
    lessons: ['mantecare'],
  },
  {
    id: 'puzzone-di-moena',
    name: 'Puzzone di Moena',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino (Val di Fassa) DOP: formaggio a pasta semidura da latte di montagna, la crosta lavata con una salamoia che gli dà l’odore forte, il “puzzone”. Dentro è dolce, burroso e aromatico.',
    varieties: [
      { name: 'Dolce (60 giorni)', use: 'da tavola, più morbido' },
      { name: 'Stagionato (oltre 90 giorni)', use: 'più saporito, a scaglie o sciolto' },
    ],
    allergens: ['latte'],
    priceBand: 3,
    spesa: {
      choose: ['Crosta color rame, un po’ umida, e il marchio DOP.', 'Pasta paglierina morbida, con piccoli occhi.'],
      check: ['L’odore forte è normale: se pizzica nel naso e sa di ammoniaca, è troppo maturo.'],
    },
    cucina: {
      methods: [
        { name: 'A tavola con polenta e miele di montagna' },
        { name: 'Sciolto su patate e canederli', time: '5 min al forno' },
        { name: 'In fonduta o nei ripieni' },
      ],
      dosePerPerson: '50 g da tavola',
      waste: 'La crosta si può mangiare ma è forte: spesso si lascia',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Avvolto in carta, in un contenitore: l’odore si sente subito', lasts: '2-3 settimane' },
        { where: 'freezer', how: 'Solo per cuocerlo: a pezzi', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, pasta molle e viscida o muffa colorata.',
    },
    idee: {
      pairsWith: ['polenta', 'patate', 'miele', 'noci', 'mostarda', 'pane di segale'],
      dishes: ['Polenta con Puzzone', 'Canederli al Puzzone', 'Patate al forno col Puzzone', 'Tagliere trentino'],
      substitutes: [
        { use: 'Taleggio', ratio: '1 a 1' },
        { use: 'Fontina', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 355,
      protein: 25,
      carbs: 0.5,
      fat: 28,
      fiber: 0,
      portion: '50 g',
      source: 'Valori medi del consorzio (non nella tabella CREA)',
    },
  },
  {
    id: 'vezzena',
    name: 'Vezzena',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino (altopiani di Folgaria, Lavarone e Luserna) di Vezzena, DOP: formaggio a pasta dura da latte di montagna, dolce da giovane, piccante da stagionato (fino a 18 mesi).',
    varieties: [
      { name: 'Giovane (3-6 mesi)', use: 'da tavola, dolce' },
      { name: 'Stagionato (oltre 12 mesi)', use: 'grattugiato o in scaglie, saporito e piccante' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Crosta dura marrone chiaro, pasta paglierina e compatta.'],
    },
    cucina: {
      methods: [
        { name: 'A tavola con mostarda e pane' },
        { name: 'Grattugiato su zuppe e risotti' },
        { name: 'Nelle cialde al forno', time: '5-8 min a 200 °C' },
      ],
      dosePerPerson: '30-50 g',
      waste: 'La crosta si butta o va nei brodi',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In carta, nel contenitore', lasts: '3-4 settimane' }],
      spoiled: 'Odore di rancido, muffe colorate, pasta viscida.',
    },
    idee: {
      pairsWith: ['polenta', 'mostarda', 'pane nero', 'mele', 'noci', 'vino rosso'],
      dishes: ['Tagliere con Vezzena e mostarda', 'Zuppa d’orzo con Vezzena', 'Cialde di Vezzena'],
      substitutes: [
        { use: 'Asiago d’allevo', ratio: '1 a 1' },
        { use: 'Grana Padano', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 390,
      protein: 29,
      carbs: 0,
      fat: 30,
      fiber: 0,
      portion: '30 g',
      source: 'Valori medi del consorzio (non nella tabella CREA)',
    },
  },
  {
    id: 'spressa-delle-giudicarie',
    name: 'Spressa delle Giudicarie',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino (Valli Giudicarie, Rendena) DOP: formaggio vaccino semigrasso a pasta semidura, da latte parzialmente scremato. Sapore dolce, un po’ burroso; la crosta ha un aroma di fieno.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Crosta liscia color paglierino-bruno, DOP in rilievo.', 'Pasta con piccoli occhi, color avorio.'],
    },
    cucina: {
      methods: [
        { name: 'A tavola con polenta e miele' },
        { name: 'Alla piastra o fritto', time: '2 min per lato' },
        { name: 'Nei ripieni e nelle torte salate' },
      ],
      dosePerPerson: '50 g da tavola',
      waste: 'Crosta non commestibile se cerata',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In carta o contenitore', lasts: '2-3 settimane' }],
      spoiled: 'Odore di ammoniaca, pasta viscida, muffe colorate.',
    },
    idee: {
      pairsWith: ['polenta', 'miele', 'pane di segale', 'verdure grigliate', 'mele'],
      dishes: ['Spressa alla piastra con polenta', 'Tagliere trentino', 'Torta salata di verdure'],
      substitutes: [
        { use: 'Asiago fresco', ratio: '1 a 1' },
        { use: 'Fontal', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 340,
      protein: 27,
      carbs: 0.5,
      fat: 25,
      fiber: 0,
      portion: '50 g',
      source: 'Valori medi del consorzio (non nella tabella CREA)',
    },
  },
  {
    id: 'casolet',
    name: 'Casolet',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino (Val di Sole e Val Rendena), presidio Slow Food: formaggio vaccino a pasta molle e friabile, fatto con latte parzialmente scremato. Delicato, un po’ acidulo, usato in polenta e piatti caldi.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Pasta bianca, morbida, con crosta sottile.',
        'Compralo da caseifici di montagna: è un prodotto di nicchia.',
      ],
      check: ['Pasta molto secca o con odore di ammoniaca: troppo vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Sciolto nella polenta', time: 'ultimi 5 min' },
        { name: 'A tavola con pane e patate' },
        { name: 'Fritto o alla piastra', time: '2 min per lato' },
      ],
      dosePerPerson: '50-70 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In carta in un contenitore ermetico', lasts: '1-2 settimane' }],
      spoiled: 'Pasta viscida, odore di rancido o ammoniaca, muffe colorate.',
    },
    idee: {
      pairsWith: ['polenta', 'patate', 'burro fuso', 'cipolle', 'pane', 'crauti'],
      dishes: ['Polenta concia', 'Patate e Casolet', 'Casolet fritto', 'Tagliere di montagna'],
      substitutes: [
        { use: 'Stracchino o Taleggio giovane', ratio: '1 a 1' },
        { use: 'Fontal', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 310,
      protein: 24,
      carbs: 1,
      fat: 23,
      fiber: 0,
      portion: '50 g',
      source: 'Valori medi stimati dai caseifici (non nella tabella CREA)',
    },
  },
  {
    id: 'asiago',
    name: 'Asiago',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'DOP degli altipiani tra Veneto e Trentino (anche in Trentino, a Primiero): fresco (pressato, dolce e morbido) o d’allevo (stagionato 3-24 mesi, saporito e piccante).',
    varieties: [
      { name: 'Pressato (fresco)', use: 'da tavola, panini, cotto in padella: dolce e morbido' },
      { name: 'D’allevo mezzano (3-6 mesi)', use: 'tagliere e piatti caldi' },
      { name: 'D’allevo vecchio (oltre 18 mesi)', use: 'grattugiato come un grana, piccante' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio DOP “Asiago”.', 'Pasta uniforme con occhiatura sottile (pressato) o compatta (d’allevo).'],
    },
    cucina: {
      methods: [
        { name: 'A crudo da tavola' },
        { name: 'Alla piastra o fritto', time: '2 min per lato' },
        { name: 'Sciolto in fonduta, patate al forno', time: '10 min' },
        { name: 'Grattugiato (vecchio)' },
      ],
      dosePerPerson: '50 g da tavola; 15 g grattugiato',
      waste: 'La crosta si butta o va nei brodi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta o contenitore', lasts: 'pressato 1-2 settimane, d’allevo 3-4 settimane' },
      ],
      spoiled: 'Muffe colorate, odore rancido, pasta viscida.',
    },
    idee: {
      pairsWith: ['polenta', 'funghi', 'speck', 'pere', 'mostarda', 'pane'],
      dishes: ['Asiago fritto', 'Frittata all’Asiago', 'Patate gratinate', 'Tagliere con mostarda'],
      substitutes: [
        { use: 'Fontal (pressato)', ratio: '1 a 1' },
        { use: 'Grana (vecchio)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 335,
      protein: 23.5,
      carbs: 0.5,
      fat: 26,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (asiago, pressato)',
    },
  },
  {
    id: 'fontal',
    name: 'Fontal',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Trentino (e Veneto, Lombardia): formaggio vaccino a pasta semidura, dolce e filante a caldo, simile alla fontina. Il formaggio dei toast e delle polente al forno nelle vallate trentine.',
    allergens: ['latte'],
    priceBand: 1,
    spesa: {
      choose: [
        'Pasta morbida e avorio, con occhiatura piccola e crosta cerata.',
        'Fai attenzione: “Fontal” è un nome non DOP, usato da vari caseifici.',
      ],
    },
    cucina: {
      methods: [
        { name: 'A fette sul pane e in toast', time: '3 min' },
        { name: 'Sciolto nelle polente e nelle zuppe', time: 'ultimi 3 min' },
        { name: 'Gratinato', time: '10 min a 200 °C' },
      ],
      dosePerPerson: '50-70 g',
      waste: 'La crosta cerata va tolta',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta o in un contenitore', lasts: '2-3 settimane; a fette 5-7 giorni' },
        { where: 'freezer', how: 'A cubetti per fonduta', lasts: '3 mesi' },
      ],
      spoiled: 'Muffe colorate, viscido in superficie, odore rancido.',
    },
    idee: {
      pairsWith: ['prosciutto', 'patate', 'polenta', 'funghi', 'cipolle', 'pane'],
      dishes: ['Toast prosciutto e Fontal', 'Polenta pasticciata', 'Fonduta', 'Cotoletta alla valdostana'],
      substitutes: [
        { use: 'Fontina', ratio: '1 a 1' },
        { use: 'Asiago fresco', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 345,
      protein: 25,
      carbs: 0.5,
      fat: 26.8,
      fiber: 0,
      portion: '50 g',
      source: 'Valori medi di etichetta (non nella tabella CREA)',
    },
  },
  {
    id: 'mozzarella',
    name: 'Mozzarella',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio fresco a pasta filata, bianco, morbido e umido: di vacca (fiordilatte) o di bufala (DOP campana). Si mangia fresco o si scioglie su pizza e al forno.',
    varieties: [
      { name: 'Fiordilatte (vacca)', use: 'pizza, parmigiana, lasagne: più asciutta e meno cara' },
      { name: 'Di bufala campana DOP', use: 'a crudo con pomodoro, più saporita e grassa' },
      { name: 'Mozzarella per pizza', use: 'in panetto, perde meno acqua in cottura' },
      { name: 'Treccia, bocconcini, ciliegine', use: 'insalate e aperitivi' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Bianca porcellanata, con la sua acqua di governo.',
        'Cerca la data di confezionamento, più è recente meglio è.',
      ],
      check: ['Acqua torbida o odore acido: lasciala.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo a fette con pomodoro e basilico' },
        { name: 'Sulla pizza, in forno', time: '8-10 min a 250 °C' },
        { name: 'Gratinata nelle parmigiane', time: '20-30 min a 200 °C' },
        { name: 'Fritta (in carrozza)', time: '2 min per lato' },
      ],
      dosePerPerson: '100-125 g (una mozzarella)',
      waste: 'Nessuno, scola l’acqua',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nel suo liquido di governo, in un contenitore, mai senza',
          lasts: '3-5 giorni dopo l’apertura',
        },
        { where: 'freezer', how: 'Solo per cuocere, a cubetti o grattugiata (taglia e scola prima)', lasts: '3 mesi' },
      ],
      spoiled: 'Odore acido, liquido torbido, superficie viscida o gialla.',
    },
    idee: {
      pairsWith: ['pomodori', 'basilico', 'olio', 'prosciutto', 'melanzane', 'origano'],
      dishes: ['Insalata caprese', 'Pizza margherita', 'Parmigiana', 'Mozzarella in carrozza', 'Lasagne'],
      substitutes: [
        { use: 'Scamorza (se vuoi più sapore)', ratio: '1 a 1' },
        { use: 'Provola', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 253,
      protein: 18.7,
      carbs: 0.9,
      fat: 19.5,
      fiber: 0,
      portion: '1 mozzarella, 125 g',
      source: 'CREA (mozzarella di vacca)',
    },
    lessons: ['pizza'],
  },
  {
    id: 'pecorino',
    name: 'Pecorino',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio di latte di pecora, a pasta dura (Romano, Sardo, Toscano, di Pienza) o fresca. Più sapido e piccante dei grana: il segreto di carbonara e cacio e pepe.',
    varieties: [
      { name: 'Pecorino Romano DOP', use: 'grattugiato su pasta: salatissimo, quindi poco sale nel piatto' },
      { name: 'Pecorino sardo', use: 'dolce (giovane) o piccante (stagionato)' },
      { name: 'Pecorino toscano', use: 'da tavola, morbido, con pere e miele' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio DOP; pasta compatta e color paglierino.', 'Per grattugiare: Romano ben stagionato.'],
    },
    cucina: {
      methods: [
        { name: 'Grattugiato a crudo sulla pasta' },
        { name: 'In scaglie su fave e baccelli (maggio, a Roma)' },
        { name: 'Cremato con acqua di cottura (cacio e pepe)', time: '1 min fuori dal fuoco' },
      ],
      dosePerPerson: '15-20 g grattugiato; 30-50 g da tavola',
      waste: 'La crosta è dura: si butta o si usa nei brodi',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta da forno, poi in contenitore', lasts: '4 settimane' },
        { where: 'freezer', how: 'Grattugiato', lasts: '6 mesi' },
      ],
      spoiled: 'Muffe colorate, odore rancido o ammoniacale.',
    },
    idee: {
      pairsWith: ['pepe nero', 'fave', 'pere', 'miele', 'guanciale', 'pasta'],
      dishes: ['Cacio e pepe', 'Carbonara', 'Amatriciana', 'Fave e pecorino', 'Pecorino con pere e miele'],
      substitutes: [
        { use: 'Parmigiano + un pizzico di sale', ratio: '2 a 3' },
        { use: 'Grana Padano', ratio: '2 a 3' },
      ],
    },
    nutrition: {
      kcal: 395,
      protein: 28.5,
      carbs: 0.3,
      fat: 31,
      fiber: 0,
      portion: '30 g (grattugiato 15-20 g)',
      source: 'CREA (pecorino stagionato)',
    },
    lessons: ['mantecare'],
  },
  {
    id: 'gorgonzola',
    name: 'Gorgonzola',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio DOP lombardo-piemontese a pasta molle, erborinato con muffe verdi-azzurre commestibili. Dolce (cremoso) o piccante (più stagionato e duro).',
    varieties: [
      { name: 'Dolce', use: 'cremoso e delicato: paste, salse, risotti, polenta' },
      { name: 'Piccante', use: 'più compatto e forte: da tavola con miele, noci, pere' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Pasta avorio con venature verdi-azzurre ben distribuite.',
        'Marchio DOP con la fascia sulla confezione.',
      ],
      check: ['Pasta secca, grigia o molto amara: troppo vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'A crudo spalmato su pane o in insalata' },
        { name: 'Sciolto in salsa con panna o latte', time: '3-5 min a fuoco dolce' },
        { name: 'Nei risotti e nella pasta', time: 'a fine cottura' },
      ],
      dosePerPerson: '50 g da tavola; 40-50 g in una salsa',
      waste: 'La crosta, spesso si taglia via',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nella carta, in un contenitore: ne profuma il frigo', lasts: '1-2 settimane' },
        { where: 'freezer', how: 'A cubetti per cucinare', lasts: '3 mesi' },
      ],
      spoiled: 'Odore di ammoniaca, pasta viscida o muffe rosa e nere (non le venature).',
    },
    idee: {
      pairsWith: ['pere', 'noci', 'miele', 'radicchio', 'polenta', 'gnocchi', 'prosciutto'],
      dishes: [
        'Gnocchi al gorgonzola',
        'Risotto pere e gorgonzola',
        'Polenta e gorgonzola',
        'Tagliere con miele e noci',
      ],
      substitutes: [
        { use: 'Dolcelatte o Roquefort', ratio: '1 a 1' },
        { use: 'Taleggio + un pizzico di gorgonzola', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 330,
      protein: 19.1,
      carbs: 0,
      fat: 27,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (gorgonzola)',
    },
  },
  {
    id: 'taleggio',
    name: 'Taleggio',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'DOP lombardo a pasta molle, crosta lavata e un po’ rosata. Profumo forte, ma dentro dolce e leggermente acidulo, burroso.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio DOP sulla crosta; forma quadrata, crosta rosata umida.', 'Pasta morbida e cedevole al tatto.'],
      check: ['Crosta molto scura, pasta gialla e amara: troppo maturo.'],
    },
    cucina: {
      methods: [
        { name: 'A tavola, a temperatura ambiente' },
        { name: 'Sciolto in fonduta o sulla polenta', time: '5-8 min' },
        { name: 'Nei ripieni e nelle torte salate' },
      ],
      dosePerPerson: '50-70 g',
      waste: 'La crosta si mangia ma è forte: spesso si toglie',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In carta, in contenitore', lasts: '1-2 settimane' }],
      spoiled: 'Odore di ammoniaca pungente, pasta liquida e gialla.',
    },
    idee: {
      pairsWith: ['polenta', 'pere', 'noci', 'radicchio', 'patate', 'speck'],
      dishes: ['Risotto al taleggio', 'Polenta taragna', 'Tagliatelle al taleggio', 'Pizza bianca col taleggio'],
      substitutes: [
        { use: 'Fontina', ratio: '1 a 1' },
        { use: 'Puzzone di Moena (Trentino)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 315,
      protein: 19,
      carbs: 0.9,
      fat: 26,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (taleggio)',
    },
  },
  {
    id: 'fontina',
    name: 'Fontina',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'DOP valdostana a pasta semidura, da latte crudo di mucche d’alpeggio. Dolce, burroso, con note di nocciola; la regina della fonduta.',
    allergens: ['latte'],
    priceBand: 3,
    spesa: {
      choose: [
        'Marchio DOP con la forma di “fontina” in rilievo.',
        'Crosta color nocciola, pasta elastica con piccoli occhi.',
      ],
    },
    cucina: {
      methods: [
        { name: 'Fonduta, a bagnomaria con latte e tuorli', time: '10-15 min' },
        { name: 'A fette sul pane, nei toast' },
        { name: 'Gratinata nelle crespelle e nei timballi', time: '15 min a 200 °C' },
      ],
      dosePerPerson: '60-80 g in fonduta; 50 g da tavola',
      waste: 'La crosta si toglie',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In carta o contenitore', lasts: '2-3 settimane' },
        { where: 'freezer', how: 'A cubetti per fonduta', lasts: '3 mesi' },
      ],
      spoiled: 'Muffe colorate, odore ammoniacale, pasta viscida.',
    },
    idee: {
      pairsWith: ['pane', 'prosciutto', 'patate', 'uova', 'funghi', 'tartufo', 'burro'],
      dishes: ['Fonduta valdostana', 'Cotoletta alla valdostana', 'Polenta concia', 'Crespelle alla fontina'],
      substitutes: [
        { use: 'Fontal', ratio: '1 a 1' },
        { use: 'Taleggio', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 343,
      protein: 25.5,
      carbs: 0,
      fat: 26.5,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (fontina)',
    },
  },
  {
    id: 'scamorza',
    name: 'Scamorza',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio a pasta filata a forma di pera, bianco o affumicato: più compatto e saporito della mozzarella. Fonde bene in padella e al forno.',
    varieties: [
      { name: 'Bianca', use: 'sulla piastra, nei gratin, nella parmigiana' },
      { name: 'Affumicata', use: 'a fette alla piastra, in insalata, su pizza e gnocchi' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: [
        'Pasta compatta e uniforme, senza liquido.',
        'Affumicata con affumicatura naturale (la lista ingredienti non dice aromi).',
      ],
    },
    cucina: {
      methods: [
        { name: 'Alla piastra a fette spesse', time: '2 min per lato' },
        { name: 'Gratinata su verdure e gnocchi', time: '10-15 min a 200 °C' },
        { name: 'In insalata, a cubetti' },
      ],
      dosePerPerson: '80-100 g',
      waste: 'La cordicella e la crosta sottile',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'In pellicola o carta, in contenitore', lasts: '1-2 settimane' },
        { where: 'freezer', how: 'A pezzi per cucinare', lasts: '3 mesi' },
      ],
      spoiled: 'Odore acido, superficie viscida, muffa.',
    },
    idee: {
      pairsWith: ['melanzane', 'funghi', 'zucchine', 'speck', 'pane', 'radicchio'],
      dishes: ['Scamorza alla piastra', 'Penne alla scamorza e speck', 'Parmigiana', 'Gnocchi gratinati'],
      substitutes: [
        { use: 'Provola', ratio: '1 a 1' },
        { use: 'Mozzarella (meno sapore)', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 334,
      protein: 25,
      carbs: 1,
      fat: 25,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (scamorza)',
    },
  },
  {
    id: 'provolone',
    name: 'Provolone',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio vaccino a pasta filata, grande e stagionato: dolce o piccante. Fonde molto bene e si affetta.',
    varieties: [
      { name: 'Dolce', use: 'a fette, toast e panini' },
      { name: 'Piccante', use: 'tagliere e grattugiato: sapore forte' },
    ],
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Marchio DOP Valpadana; pasta elastica e liscia.'],
    },
    cucina: {
      methods: [
        { name: 'A fette crude nei panini' },
        { name: 'Fuso al forno o in padella', time: '3-5 min' },
        { name: 'Grattugiato (piccante)' },
      ],
      dosePerPerson: '50 g',
      waste: 'La crosta e la cordicella',
    },
    conserva: {
      places: [{ where: 'frigo', how: 'In carta o pellicola', lasts: '3-4 settimane' }],
      spoiled: 'Muffe colorate, odore rancido, pasta molle.',
    },
    idee: {
      pairsWith: ['salumi', 'pane', 'melanzane', 'peperoni', 'olive', 'pomodori secchi'],
      dishes: ['Panino col provolone', 'Provola alla piastra', 'Parmigiana con provolone', 'Tagliere misto'],
      substitutes: [
        { use: 'Scamorza', ratio: '1 a 1' },
        { use: 'Asiago', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 375,
      protein: 27,
      carbs: 1.5,
      fat: 29,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (provolone)',
    },
  },
  {
    id: 'stracchino',
    name: 'Stracchino',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio fresco, molle e cremoso, senza crosta: dolce e leggermente acidulo (anche detto crescenza). Si spalma, si scioglie sulla piadina.',
    allergens: ['latte'],
    priceBand: 1,
    spesa: {
      choose: ['Bianco, cremoso, con scadenza lontana.', 'Fresco più che si può: dura pochi giorni.'],
      check: ['Odore acido o venature gialle: vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Spalmato sul pane o sulla piadina', time: 'subito' },
        { name: 'Sciolto in padella nei risotti', time: 'a fine cottura' },
        { name: 'Nei ripieni di focacce', time: '10-15 min a 220 °C' },
      ],
      dosePerPerson: '50-70 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel contenitore chiuso, a temperatura bassa', lasts: '3-5 giorni dopo l’apertura' },
      ],
      spoiled: 'Odore acido, liquido giallo, muffa.',
    },
    idee: {
      pairsWith: ['rucola', 'prosciutto crudo', 'piadina', 'radicchio', 'funghi', 'olive'],
      dishes: [
        'Piadina crudo, rucola e stracchino',
        'Focaccia di Recco',
        'Risotto allo stracchino',
        'Polenta e stracchino',
      ],
      substitutes: [
        { use: 'Crescenza', ratio: '1 a 1' },
        { use: 'Robiola', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 300,
      protein: 16.5,
      carbs: 1.5,
      fat: 25.5,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (stracchino)',
    },
  },
  {
    id: 'feta',
    name: 'Feta',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio greco DOP di pecora (con un po’ di capra) conservato in salamoia: bianco, friabile e molto sapido.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Con la salamoia nella confezione e il marchio DOP “Feta”.', 'Evita i prodotti “tipo feta” di vacca.'],
    },
    cucina: {
      methods: [
        { name: 'Sbriciolata a crudo in insalata' },
        { name: 'Al forno con pomodorini e olio', time: '15 min a 200 °C' },
        { name: 'Nelle torte salate (spanakopita)', time: '30-40 min a 180 °C' },
      ],
      dosePerPerson: '40-50 g in insalata',
      waste: 'Nessuno; la salamoia si butta',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'Nella sua salamoia; se manca, in acqua tiepida con un po’ di sale',
          lasts: '3-4 settimane da aperta',
        },
      ],
      spoiled: 'Odore rancido, patina viscida, sapore di sapone.',
    },
    idee: {
      pairsWith: ['cetrioli', 'pomodori', 'olive', 'origano', 'cipolla rossa', 'spinaci'],
      dishes: ['Insalata greca', 'Feta al forno con pomodori', 'Spanakopita', 'Pasta con feta e pomodorini'],
      substitutes: [
        { use: 'Ricotta salata', ratio: '1 a 1' },
        { use: 'Caprino con un pizzico di sale', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 264,
      protein: 14.2,
      carbs: 4.1,
      fat: 21.3,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (feta)',
    },
  },
  {
    id: 'brie',
    name: 'Brie',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio francese a pasta molle con crosta fiorita bianca commestibile: cremoso, di sapore burroso e leggermente fungino.',
    allergens: ['latte'],
    priceBand: 3,
    spesa: {
      choose: [
        'Crosta bianca e vellutata, pasta che cede alla pressione.',
        'Spesso è venduto già maturo: se è duro, aspetta un giorno fuori frigo.',
      ],
      check: ['Crosta macchiata di arancione e odore di ammoniaca: sopra maturazione.'],
    },
    cucina: {
      methods: [
        { name: 'A temperatura ambiente, da tavola' },
        { name: 'Al forno con miele e noci', time: '10-15 min a 180 °C' },
        { name: 'In panini e tartine' },
      ],
      dosePerPerson: '50 g',
      waste: 'Nessuno, la crosta si mangia',
    },
    conserva: {
      places: [
        {
          where: 'frigo',
          how: 'In carta, nel cassetto; tira fuori un’ora prima di servirlo',
          lasts: '1-2 settimane da aperto',
        },
      ],
      spoiled: 'Odore di ammoniaca forte, pasta fluida e amara.',
    },
    idee: {
      pairsWith: ['miele', 'noci', 'mele', 'uva', 'pane', 'confettura di fichi'],
      dishes: ['Brie al forno con miele', 'Tagliere con frutta', 'Toast brie e prosciutto', 'Tartine con mela'],
      substitutes: [
        { use: 'Camembert', ratio: '1 a 1' },
        { use: 'Taleggio', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 334,
      protein: 20.8,
      carbs: 0.5,
      fat: 27.7,
      fiber: 0,
      portion: '50 g',
      source: 'CREA (brie)',
    },
  },
  {
    id: 'caprino',
    name: 'Caprino',
    emoji: '🧀',
    category: 'formaggi',
    description:
      'Formaggio fresco di latte di capra: bianco, morbido e leggermente acido, spalmabile. Con una nota di capra più o meno marcata.',
    allergens: ['latte'],
    priceBand: 2,
    spesa: {
      choose: ['Bianco, senza liquido, profumo pulito di latte.', 'Ingredienti: latte di capra, sale, caglio.'],
      check: ['Odore troppo caprino o acido: vecchio.'],
    },
    cucina: {
      methods: [
        { name: 'Spalmato su crostini e panini' },
        { name: 'Al forno su insalate calde', time: '8-10 min a 200 °C' },
        { name: 'Nei ripieni e nelle torte salate' },
      ],
      dosePerPerson: '40-50 g',
      waste: 'Nessuno',
    },
    conserva: {
      places: [
        { where: 'frigo', how: 'Nel suo contenitore, chiuso', lasts: '5-7 giorni dopo l’apertura' },
        { where: 'freezer', how: 'Per cuocere: perde consistenza', lasts: '2 mesi' },
      ],
      spoiled: 'Odore rancido, patina gialla o grigia, sapore amaro.',
    },
    idee: {
      pairsWith: ['miele', 'barbabietole', 'noci', 'rucola', 'erba cipollina', 'fichi'],
      dishes: [
        'Insalata con caprino caldo',
        'Crostini caprino e miele',
        'Torta salata caprino e zucchine',
        'Barbabietole e caprino',
      ],
      substitutes: [
        { use: 'Ricotta di capra', ratio: '1 a 1' },
        { use: 'Formaggio spalmabile + un po’ di limone', ratio: '1 a 1' },
      ],
    },
    nutrition: {
      kcal: 266,
      protein: 15,
      carbs: 2,
      fat: 22,
      fiber: 0,
      portion: '50 g',
      source: 'Valori medi di etichetta (non nella tabella CREA)',
    },
  },
]
