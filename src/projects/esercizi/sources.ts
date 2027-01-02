import type { Exercise } from './types'

// Validation (ES9, 2026-12-31): what each exercise was compared with. Italian sources come first (owner), the English
// ones after. Every exercise has at least one (tested); a label says when the source shows a variant. Add an id only after reading the source next
// to the text, and only when it describes the same movement.

export interface Source {
  label: string
  url: string
  /** Not in Italian: the page says so. */
  english?: true
}

const ACE = 'https://www.acefitness.org/resources/everyone/exercise-library'
const AAOS = 'https://www.orthoinfo.org/en/recovery'
const ace = (path: string, name: string): Source => ({ label: `ACE: ${name}`, url: `${ACE}/${path}/`, english: true })
const pubmed = (id: number, label: string): Source => ({
  label,
  url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
  english: true,
})
const pmc = (id: number, label: string): Source => ({
  label,
  url: `https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}/`,
  english: true,
})

const SHOULDER: Source = {
  label: 'AAOS (ortopedici USA): programma per la spalla',
  url: `${AAOS}/rotator-cuff-and-shoulder-conditioning-program/`,
  english: true,
}
const SPINE: Source = {
  label: 'AAOS (ortopedici USA): programma per la schiena',
  url: `${AAOS}/spine-conditioning-program/`,
  english: true,
}
const KNEE: Source = {
  label: 'AAOS (ortopedici USA): programma per il ginocchio',
  url: `${AAOS}/knee-conditioning-program/`,
  english: true,
}
const HIP: Source = {
  label: 'AAOS (ortopedici USA): programma per l’anca',
  url: `${AAOS}/hip-conditioning-program/`,
  english: true,
}
const FOOT: Source = {
  label: 'AAOS (ortopedici USA): programma per piede e caviglia',
  url: `${AAOS}/foot-and-ankle-conditioning-program/`,
  english: true,
}
const KETTLEBELLS: Source = {
  label: 'ACE: guida ai kettlebell (2010)',
  url: 'https://www.acefitness.org/getfit/studies/kettlebells012010.pdf',
  english: true,
}
const PUSH_UP = ace('41/push-up', 'push-up')
const SQUAT = ace('135/bodyweight-squat', 'bodyweight squat')
const REVERSE_LUNGE = ace('319/reverse-lunge', 'reverse lunge')
const BRIDGE = ace('49/glute-bridge', 'glute bridge')
const ROW = ace('48/seated-row', 'seated row')
const BENT_ROW = ace('12/bent-over-row', 'bent-over row')

const english = (label: string, url: string): Source => ({ label, url, english: true })
/** Swiss federal sport office, one page per exercise. */
const swiss = (path: string, name: string): Source => ({
  label: `Ufficio federale dello sport svizzero: ${name}`,
  url: `https://www.mobilesport.ch/${path}/`,
})
/** Software for physiotherapists: its Italian pages are translated, so the wording is rough. */
const physitrack = (path: string, name: string): Source => ({
  label: `Physitrack, per fisioterapisti: ${name}`,
  url: `https://www.physitrack.com/it/exercise-library/how-to-perform-the-${path}`,
})
const queensland = (path: string, name: string): Source =>
  english(`Governo del Queensland: ${name}`, `https://hw.qld.gov.au/physical-activity/${path}/`)
const WRIST_BAND = english(
  'NHS, Queen Victoria Hospital: elastico per il polso (PDF)',
  'https://www.qvh.nhs.uk/wp-content/uploads/2026/05/Wrist-Resistance-Band-Exercises-0151.pdf',
)

// Written for climbers (ES17, read and approved by the owner 2027-01-02). "Variante" = a close movement, not ours.
const gripped = (name: string) =>
  english(
    `Gripped, per arrampicatori: ${name}`,
    'https://gripped.com/indoor-climbing/get-balanced-how-to-train-antagonist-muscles/',
  )
const nicros = (path: string, name: string) =>
  english(`Nicros, per arrampicatori: ${name}`, `https://nicros.com/training/training-articles/physical/${path}/`)
const climbingDoctor = (path: string, name: string) =>
  english(`The Climbing Doctor: ${name}`, `https://theclimbingdoctor.com/${path}/`)
const climbFit = (name: string) =>
  english(`Climb Fit, palestra di Sydney: ${name}`, 'https://www.climbfit.com.au/stretching-for-tight-hips/')
const NICROS_SHOULDER = nicros(
  'antagonist-muscle-training-to-prevent-injury',
  'la stessa rotazione su un fianco, con un manubrio (variante)',
)

const TUSCANY: Source = {
  label: 'Sanità toscana: esercizi di Attività Fisica Adattata (2025)',
  url: 'https://sds-firenzesudest.055055.it/sites/www.sdssudestfirenze.it/files/2025-03/PROTOCOLLO%20AFA%20A.pdf',
}
const AOSTA: Source = {
  label: 'AUSL Valle d’Aosta: E… la schiena',
  url: 'https://www.ausl.vda.it/Media/AUSL/Card/E_la_schiena.pdf',
}
const AOSTA_BACK: Source = {
  label: 'AUSL Valle d’Aosta: il mal di schiena',
  url: 'https://www.ausl.vda.it/Media/AUSL/Card/Il_mal_di_schiena_prevenzione_e_trattamento.pdf',
}
const FORLI: Source = {
  label: 'Ospedali Privati Forlì: guida per la lombalgia',
  url: 'https://www.ospedaliprivatiforli.it/wp-content/uploads/2021/09/OPF-opuscolo-LOMBALGIA-web.pdf',
}
const MILAN: Source = {
  label: 'Università di Milano: esercizi per collo e schiena',
  url: 'https://www.unimi.it/sites/default/files/2021-08/Scheda_Esercizio_fisico_4.pdf',
}
const SWISS_MOBILITY: Source = {
  label: 'Ufficio federale dello sport svizzero: mobilità',
  url: 'https://assets01.sdd1.ch/assets/lbwp-cdn/mobilesport/files/2013/10/praxis_2007_34_i.pdf',
}
const SWISS_BANDS: Source = {
  label: 'Ufficio federale dello sport svizzero: mini fasce elastiche',
  url: 'https://www.mobilesport.ch/wp-content/uploads/2018/03/mobile_001-03_Hilfsmittel_i.pdf',
}
const PLUSPORT: Source = {
  label: 'PluSport, sport e disabilità in Svizzera: esercizi con l’elastico',
  url: 'https://www.plusport.ch/fileadmin/user_upload/1_Sport/Plusport%40home/Praxis_Plus_Theraband_04_it.pdf',
}

export const ITALIAN: Readonly<Record<string, readonly Source[]>> = {
  // Forza
  squat: [TUSCANY],
  'squat-muro': [TUSCANY, FORLI],
  'ponte-glutei': [TUSCANY, AOSTA_BACK],
  'bird-dog': [TUSCANY, AOSTA_BACK],
  'rematore-elastico': [PLUSPORT],
  'curl-elastico': [TUSCANY, SWISS_BANDS],
  'tricipiti-elastico': [TUSCANY],
  'tricipiti-testa-elastico': [PLUSPORT],
  'spinta-petto-elastico': [TUSCANY],
  'alzate-laterali-elastico': [PLUSPORT],
  'abduzione-elastico': [PLUSPORT, SWISS_BANDS],
  'bicicletta-elastico': [SWISS_BANDS],
  pike: [
    swiss(
      'aktuell/allenamento-della-forza-durante-la-formazione-professionale-parte-superiore-del-corpo-v-push-up',
      'V-push up',
    ),
  ],
  'tirata-alto-elastico': [physitrack('lateral-pull-down-exercise', 'tirata con elastico sopra la porta')],
  'fianchi-elastico': [physitrack('kettlebell-side-bend-exercise', 'inclinazioni laterali, con kettlebell')],
  // Kettlebell
  'spinta-terra-kettlebell': [physitrack('floor-press-kettlebell-exercise', 'spinta da terra')],
  // Mobilità
  'gatto-mucca': [TUSCANY, AOSTA_BACK, SWISS_MOBILITY],
  'affondo-flessori': [SWISS_MOBILITY],
  'posizione-bambino': [TUSCANY, AOSTA_BACK],
  cobra: [AOSTA, SWISS_MOBILITY],
  'polpacci-muro': [FORLI],
  'petto-muro': [SWISS_MOBILITY],
  'allungamento-collo': [MILAN, SWISS_MOBILITY],
  'torsione-sdraiato': [AOSTA, SWISS_MOBILITY],
  'quadricipiti-in-piedi': [AOSTA, SWISS_MOBILITY],
  'piegamento-seduto': [FORLI],
  'passaggi-elastico': [SWISS_MOBILITY],
  'inclinazione-laterale': [TUSCANY],
  'ginocchia-petto': [AOSTA, TUSCANY, MILAN],
  'estensione-dorso-sedia': [FORLI],
  'slanci-gamba': [TUSCANY, SWISS_MOBILITY],
  'rotazioni-schiena': [physitrack('quadruped-thoracic-extension-rotation', 'rotazione a quattro zampe')],
  'squat-profondo': [physitrack('frog-pose-exercise', 'accovacciati, gomiti contro le ginocchia')],
  'anche-90-90': [physitrack('shin-box-exercise', 'shin box, un lato alla volta')],
  piccione: [swiss('yoga-it/power-yoga-posizione-del-piccione', 'posizione del piccione')],
  'angeli-muro': [physitrack('wall-angels-exercise', 'angeli al muro')],
  'cerchi-polsi': [physitrack('wrist-rotation-exercise', 'rotazione dei polsi')],
  'bambino-felice': [physitrack('happy-baby-pose-exercise', 'bambino felice')],
  'dita-piedi': [physitrack('foot-flexor-exercise', 'seduti sulle dita dei piedi')],
  // Arrampicata
  'rotazione-esterna-elastico': [TUSCANY],
  'rotazione-interna-elastico': [TUSCANY],
  'apertura-elastico-petto': [PLUSPORT],
  'angeli-pancia': [TUSCANY],
  'hollow-body': [physitrack('hollow-hold-exercise', 'hollow hold')],
  rana: [swiss('aktuell/allungamento-adduttori-rana', 'allungamento della rana')],
  'pronazione-elastico': [physitrack('forearm-pronation-exercise', 'girare gli avambracci, con manubri')],
  'squat-una-gamba': [
    swiss(
      'aktuell/prevenire-le-lesioni-del-legamento-crociato-nelle-donne-fit-to-play-livello-3-pistol-squat',
      'squat su una gamba',
    ),
  ],
  'alzate-gambe': [
    swiss('aktuell/allenamento-della-forza-durante-la-formazione-professionale-tronco-leg-raise', 'alzate delle gambe'),
  ],
}

export const ENGLISH: Readonly<Record<string, readonly Source[]>> = {
  // Forza
  piegamenti: [PUSH_UP],
  'piegamenti-stretti': [PUSH_UP, gripped('piegamenti a mani larghe quanto le spalle (variante)')],
  'piegamenti-elastico': [PUSH_UP],
  'rematore-elastico': [ROW, SHOULDER],
  squat: [SQUAT, KNEE],
  'squat-elastico': [SQUAT],
  'squat-rematore-elastico': [SQUAT, ROW],
  'affondi-indietro': [REVERSE_LUNGE, pubmed(33310585, 'Studio (2021): ginocchio negli affondi in avanti e indietro')],
  'squat-bulgaro': [ace('366/bulgarian-split-squat', 'Bulgarian split squat')],
  'ponte-glutei': [BRIDGE, SPINE],
  'stacco-rumeno-elastico': [ace('317/romanian-deadlift', 'Romanian deadlift')],
  polpacci: [ace('73/standing-calf-raises-wall', 'calf raises'), KNEE],
  'spinte-sopra-elastico': [ace('71/standing-shoulder-press', 'standing shoulder press')],
  'curl-elastico': [SHOULDER],
  'tricipiti-elastico': [ace('3/triceps-pressdown', 'triceps pressdown'), SHOULDER],
  'camminata-laterale-elastico': [
    pmc(6333220, 'Studio (2018): passi di lato, elastico a ginocchia, caviglie o piedi'),
    pubmed(22464817, 'Studio (2012): posizione dell’elastico e glutei'),
  ],
  plank: [ace('32/front-plank', 'front plank'), SPINE],
  'plank-laterale': [ace('100/side-plank-modified', 'side plank'), SPINE],
  'dead-bug': [ace('147/supine-dead-bug', 'dead bug')],
  'bird-dog': [ace('14/bird-dog', 'bird dog'), SPINE],
  'squat-laterale': [ace('50/side-lunge', 'side lunge')],
  'hip-thrust': [pubmed(26214739, 'Studio (2015): muscoli nell’hip thrust e nello squat')],
  'mountain-climber': [ace('258/mountain-climbers', 'mountain climbers')],
  'alzate-laterali-elastico': [ace('26/lateral-raise', 'lateral raise')],
  'pallof-press': [ace('332/standing-anti-rotation-press', 'anti-rotation press')],
  'dip-sedia': [pmc(9603242, 'Studio (2022): dip su panca, parallele e anelli')],
  'crunch-inverso': [ace('76/reverse-crunch', 'reverse crunch')],
  'abduzione-elastico': [HIP],
  'leg-curl-elastico': [KNEE],
  'taglialegna-alto': [ace('108/standing-wood-chop', 'wood chop')],
  pike: [queensland('advanced-shoulder-push-up', 'piegamenti a V, una gamba alzata')],
  chaturanga: [english('Yoga Journal: chaturanga', 'https://www.yogajournal.com/poses/four-limbed-staff-pose/')],
  'femorali-scivolati': [
    english('NISMAT, ospedale di New York: hamstring sliders', 'https://nismat.org/2023/12/11/hamstring-sliders/'),
  ],
  'tibiali-muro': [
    english('Hinge Health: tibiali al muro', 'https://www.hingehealth.com/gb/en/resources/articles/tibialis-raises/'),
  ],
  'plank-rovesciato': [
    english('Healthline: plank rovesciato', 'https://www.healthline.com/healthy/reverse-planks-how-to/'),
  ],
  'slanci-indietro': [ace('270/quadruped-bent-knee-hip-extensions', 'bent-knee hip extensions')],
  'affondo-elastico': [
    english(
      'The Prehab Guys: affondo con elastico',
      'https://library.theprehabguys.com/vimeo-video/split-stance-lunge-band/',
    ),
  ],
  'calcio-indietro-elastico': [queensland('horse-kick', 'lo stesso calcio, senza elastico')],
  'crunch-ginocchio-elastico': [ace('331/standing-crunch', 'lo stesso crunch, in piedi')],
  'taglialegna-basso': [ace('341/kneeling-hay-baler', 'hay baler, in ginocchio')],
  // Kettlebell
  'stacco-kettlebell': [KETTLEBELLS],
  'goblet-squat': [ace('362/goblet-squat', 'goblet squat')],
  'swing-kettlebell': [KETTLEBELLS],
  'rematore-kettlebell': [BENT_ROW],
  'spinta-kettlebell': [KETTLEBELLS],
  'affondi-kettlebell': [REVERSE_LUNGE, KETTLEBELLS],
  'camminata-kettlebell': [ace('389/suitcase-carry', 'suitcase carry')],
  'halo-kettlebell': [ace('394/halo', 'halo'), KETTLEBELLS],
  'alzata-turca': [ace('381/half-turkish-get-up', 'half Turkish get-up'), KETTLEBELLS],
  'ponte-kettlebell': [BRIDGE],
  'stacco-una-gamba-kettlebell': [ace('329/single-leg-romanian-deadlift', 'single-leg Romanian deadlift')],
  // Mobilità
  'gatto-mucca': [ace('15/cat-cow', 'cat-cow')],
  'affondo-flessori': [ace('142/kneeling-hip-flexor-stretch', 'kneeling hip flexor stretch')],
  'posizione-bambino': [ace('227/childs-pose', 'child’s pose')],
  'cane-testa-giu': [
    ace('18/downward-facing-dog', 'downward-facing dog'),
    pmc(4689525, 'Studio (2015): pressione dell’occhio in quattro posizioni yoga'),
  ],
  cobra: [ace('16/cobra', 'cobra')],
  'allungamento-femorali': [KNEE, HIP],
  'figura-quattro': [ace('231/leg-crossover-stretch', 'leg crossover stretch')],
  farfalla: [ace('216/seated-butterfly-stretch', 'butterfly stretch')],
  'polpacci-muro': [ace('152/standing-dorsi-flexion-calf-stretch', 'calf stretch'), FOOT],
  'allungamento-collo': [
    {
      label: 'NHS, Cambridge University Hospitals: esercizi per il collo',
      url: 'https://www.cuh.nhs.uk/patient-information/neck-exercises-and-advice/',
      english: true,
    },
  ],
  'quadricipiti-in-piedi': [KNEE],
  'piegamento-seduto': [ace('273/modified-hurdler-s-stretch', 'modified hurdler’s stretch')],
  'dorsali-sedia': [ace('141/kneeling-lat-stretch-w-bench', 'kneeling lat stretch')],
  'divaricata-terra': [
    ace('210/seated-straddle-stretch', 'seated straddle stretch'),
    climbFit('pancake con piccole spinte (variante)'),
  ],
  'ginocchia-petto': [SPINE, HIP],
  'rotazioni-schiena': [
    english(
      'NHS, Cambridge University Hospitals: esercizi per la schiena alta',
      'https://www.cuh.nhs.uk/patient-information/thoracic-spine-exercises/',
    ),
  ],
  'ginocchio-muro': [
    english(
      'Università del Sussex: ginocchio al muro (PDF)',
      'https://www.sussex.ac.uk/sport/documents/kneeling-ankle.pdf',
    ),
  ],
  'libro-aperto': [
    english('NISMAT, ospedale di New York: open book', 'https://nismat.org/2023/12/11/open-book-rotation-stretch/'),
  ],
  'filo-ago': [
    english(
      'NHS, Wrightington Wigan and Leigh: collo e schiena alta (PDF)',
      'https://wwl.nhs.uk/media/.leaflets/657835078579f6.40903995.pdf',
    ),
  ],
  'bambino-felice': [queensland('happy-baby', 'bambino felice'), climbFit('happy baby')],
  'angeli-muro': [
    climbingDoctor(
      'rock-climbing-injury-tips-antagonist-strength-exercises',
      'angeli al muro in piedi, da fermi (variante)',
    ),
  ],
  'rotolata-in-piedi': [queensland('roll-down', 'rotolata in piedi')],
  // Arrampicata
  'rotazione-esterna-elastico': [
    SHOULDER,
    ace('352/rotator-cuff-external-rotation', 'external rotation'),
    NICROS_SHOULDER,
  ],
  'rotazione-interna-elastico': [
    SHOULDER,
    ace('351/rotator-cuff-internal-rotation', 'internal rotation'),
    NICROS_SHOULDER,
  ],
  ytw: [ace('249/prone-scapular-shoulder-stabilization-series', 'I-Y-T-W a pancia in giù')],
  'piegamenti-scapolari': [pubmed(14977678, 'Studio (2004): dentato anteriore e trapezio nei piegamenti')],
  'estensione-polsi-elastico': [
    {
      label: 'NHS Scozia: esercizi per il gomito del tennista (PDF)',
      url: 'https://rightdecisions.scot.nhs.uk/media/je5g5qzk/tennis-elbow-exercise-booklet.pdf',
      english: true,
    },
    gripped('estensione dei polsi con un peso'),
  ],
  'equilibrio-una-gamba': [FOOT],
  'tirata-scapolare-elastico': [ace('334/straight-arm-pressdown', 'straight-arm pressdown')],
  'plank-adduttori': [pubmed(29891614, 'Studio (2019): esercizi per gli adduttori e problemi all’inguine nel calcio')],
  'rematore-piegato-elastico': [BENT_ROW],
  'apertura-dita-elastico': [
    english(
      'NHS, Mersey and West Lancashire: elastico per le dita (PDF)',
      'https://sthk.merseywestlancs.nhs.uk/leaflets/download/sthk-606efef48b3094.15603317',
    ),
    gripped('aprire le dita contro l’elastico'),
    nicros('wrist-stabilizer-and-finger-extensor-training', 'estensori delle dita'),
  ],
  'face-pull-elastico': [english('Healthline: face pull', 'https://www.healthline.com/health/face-pulls')],
  'allungamento-avambracci': [
    english('Rehab Hero: wrist flexor rock back', 'https://www.rehabhero.ca/exercise/wrist-flexor-rock-back'),
  ],
  'plank-tocco-spalle': [
    english(
      'Physitrack, per fisioterapisti: plank con tocco delle spalle',
      'https://us.physitrack.com/home-exercise-video/straight-arm-plank-with-alternating-shoulder-taps',
    ),
  ],
  'l-sit': [
    english(
      'Tom’s Guide: L-sit completo, senza talloni a terra',
      'https://tomsguide.com/wellness/fitness/how-to-do-l-sit-holds-to-build-core-strength-and-boost-your-stability',
    ),
  ],
  'pronazione-elastico': [
    WRIST_BAND,
    climbingDoctor(
      'a-complete-program-for-climbing-lateral-elbow-pain',
      'solo da giù a su; programma di recupero, da fare con un fisioterapista',
    ),
  ],
  'flessione-polsi-elastico': [WRIST_BAND],
  'tirata-gomiti-terra': [
    english(
      'Men’s Health: lying back press',
      'https://www.yahoo.com/lifestyle/bodyweight-exercise-blow-summer-back-191500088.html',
    ),
  ],
  'scivolate-muro': [
    english(
      'NHS, Wrightington Wigan and Leigh: dolore alla spalla (PDF)',
      'https://wwl.nhs.uk/media/.leaflets/633af11fa8ce86.18327566.pdf',
    ),
  ],
  'plank-braccio-gamba': [
    english(
      'Physitrack, per fisioterapisti: plank con braccio e gamba opposti',
      'https://us.physitrack.com/home-exercise-video/superman---opposite-arms-and-legs',
    ),
  ],
  orso: [english('Peloton: bear plank', 'https://www.onepeloton.com/blog/bear-plank')],
  'squat-una-gamba': [queensland('chair-single-leg-squats', 'squat su una gamba con la sedia')],
  'squat-rana': [
    english('Healthline: sumo squat', 'https://healthline.com/health/fitness-exercise/sumo-squat-exercises'),
  ],
  'piede-alto': [
    english(
      'Hattiesburg Clinic: piede sulla sedia, peso in avanti',
      'https://iris.hattiesburgclinic.com/patadv/exkit/Complete%20Stretching/English/0241000315hip011m_English.html',
    ),
  ],
  'compressione-seduto': [
    english('Rehab Hero: una gamba alla volta', 'https://www.rehabhero.ca/exercise/seated-straight-leg-raise'),
  ],
  'ginocchio-alto-elastico': [
    english(
      'Rehab Hero: marcia con elastico ai piedi',
      'https://www.rehabhero.ca/exercise/isometric-banded-standing-march',
    ),
  ],
  'diagonale-elastico': [
    english(
      'The Prehab Guys: aperture in diagonale',
      'https://library.theprehabguys.com/vimeo-video/diagonal-pull-apart-band/',
    ),
  ],
}

export const sourcesOf = (id: string): readonly Source[] => [...(ITALIAN[id] ?? []), ...(ENGLISH[id] ?? [])]

/** Advice that holds for every exercise of a kind, with where it comes from. */
export interface Advice {
  text: string
  source: Source
}

const STRENGTH: Advice = {
  text: 'Lavora sulla forza almeno 2 volte a settimana.',
  source: {
    label: 'Istituto Superiore di Sanità, EpiCentro',
    url: 'https://www.epicentro.iss.it/attivita_fisica/livelli-consigliati',
  },
}
const STRETCH: readonly Advice[] = [
  {
    text: 'Per diventare più mobile: 20-60 secondi per volta, ripetuti, 2-3 giorni a settimana; tutti i giorni se sei molto rigido.',
    source: SWISS_MOBILITY,
  },
  {
    text: 'Non corregge la postura e da solo non previene gli infortuni. Prima di uno sforzo massimo resta sotto i 60 secondi per muscolo.',
    source: {
      label: 'ACE, sul consenso internazionale di esperti (2025)',
      url: 'https://www.acefitness.org/continuing-education/certified/april-2026/9104/new-expert-guidance-on-stretching-what-belongs-in-your-programs/',
      english: true,
    },
  },
]
const WARM_UP: Advice = {
  text: 'Prima scaldati una decina di minuti: cammina, poi muovi piano le articolazioni. Respira sempre e muoviti senza dolore.',
  source: TUSCANY,
}
const BAND: Advice = {
  text: 'Prima di usarlo guarda l’elastico: con tagli o crepe si butta. Non tirarlo oltre 3 volte la sua lunghezza e non lasciarlo andare quando è teso. Proteggi gli occhi.',
  source: {
    label: 'Performance Health (TheraBand): elastici in sicurezza',
    url: 'https://www.performancehealthacademy.com/elastic-resistance-safety.html',
    english: true,
  },
}
const BELL: Advice = {
  text: 'Se non ti sei mai allenato, la guida ACE parte da pesi più leggeri dei nostri: circa 4-7 kg per le donne e 7-11 kg per gli uomini.',
  source: KETTLEBELLS,
}
const PREGNANCY: Advice = {
  text: 'In gravidanza chiedi prima a un professionista, e dopo il 4° mese evita gli esercizi sulla schiena.',
  source: {
    label: 'AUSL Romagna: attività fisica in gravidanza',
    url: 'https://www.auslromagna.it/argomenti/millegiorni/gravidanza/scheda_attivitafisica_gravidanza_it_print.pdf/@@download/file',
  },
}

/** Climbing: what is known about injuries, and what is not. */
const CLIMBING: Advice = {
  text: 'Negli studi su chi arrampica la forza ha ridotto gli infortuni a spalle e gomiti; allungamento e riscaldamento no. Le prove sono ancora poche.',
  source: {
    label: 'Revisione (2023): infortuni negli arrampicatori adulti',
    url: 'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2023.1269870/full',
    english: true,
  },
}

const ANTAGONISTS: Advice = {
  text: 'Questo esercizio allena muscoli che arrampicando lavorano meno. Che da solo eviti gli infortuni non è dimostrato: gli studi sono pochi.',
  source: {
    label: 'La Crux: allenare gli antagonisti',
    url: 'https://www.lacrux.com/it/formazione/allenamento-antagonista-arrampicata/',
  },
}
/** The exercises a climbing source lists as work for the antagonists. */
const ANTAGONIST_IDS = new Set([
  'estensione-polsi-elastico',
  'apertura-dita-elastico',
  'piegamenti-stretti',
  'rotazione-esterna-elastico',
  'rotazione-interna-elastico',
  'angeli-muro',
])

export function adviceFor(e: Pick<Exercise, 'id' | 'groups' | 'equipment' | 'stretch'>): readonly Advice[] {
  const mobility = e.stretch || e.groups[0] === 'mobilita'
  return [
    WARM_UP,
    ...(e.stretch ? STRETCH : []),
    ...(mobility ? [] : [STRENGTH]),
    ...(e.equipment === 'elastico' ? [BAND] : []),
    ...(e.equipment === 'kettlebell' ? [BELL] : []),
    ...(e.groups.includes('arrampicata') ? [CLIMBING] : []),
    ...(ANTAGONIST_IDS.has(e.id) ? [ANTAGONISTS] : []),
    PREGNANCY,
  ]
}
