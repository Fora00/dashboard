// The 22 Major Arcana (Rider-Waite-Smith order: Strength 8, Justice 11), with
// Italian meanings written into the app: no AI, no network. Images are the
// 1909 Pamela Colman Smith illustrations (public domain), from Wikimedia
// Commons, in public/tarocchi/<NN>.webp (precached by the service worker).

export type YesNo = 'sì' | 'no' | 'forse'

export interface TarotCard {
  /** 0..21, also the image file number. */
  id: number
  roman: string
  name: string
  keywords: string[]
  upright: string
  reversed: string
  /** The answer in a Sì o no spread when the card comes out upright. */
  yesNo: YesNo
}

export const CARDS: readonly TarotCard[] = [
  {
    id: 0,
    roman: '0',
    name: 'Il Matto',
    keywords: ['inizio', 'libertà', 'salto nel vuoto'],
    upright:
      'Un nuovo inizio, fatto con leggerezza e fiducia. Invita a partire anche senza sapere tutto, ad accogliere l’imprevisto e a seguire la curiosità.',
    reversed:
      'Imprudenza o paura di partire. Attenzione a scelte avventate, oppure al contrario a un blocco che ti tiene fermo per troppa cautela.',
    yesNo: 'sì',
  },
  {
    id: 1,
    roman: 'I',
    name: 'Il Bagatto',
    keywords: ['volontà', 'abilità', 'azione'],
    upright:
      'Hai già gli strumenti che servono. È il momento di agire, concentrare la volontà e trasformare un’idea in qualcosa di concreto.',
    reversed:
      'Energie disperse o talento non usato. Può indicare manipolazione, promesse vuote o la tentazione di fare il furbo invece di fare bene.',
    yesNo: 'sì',
  },
  {
    id: 2,
    roman: 'II',
    name: 'La Papessa',
    keywords: ['intuizione', 'silenzio', 'mistero'],
    upright:
      'Ascolta l’intuito e ciò che non è ancora detto. Non tutto va risolto subito: alcune risposte arrivano nel silenzio e nell’attesa.',
    reversed:
      'Ignori la voce interiore o tieni segreti che pesano. Troppa chiusura, oppure informazioni nascoste che verranno a galla.',
    yesNo: 'forse',
  },
  {
    id: 3,
    roman: 'III',
    name: 'L’Imperatrice',
    keywords: ['abbondanza', 'cura', 'creatività'],
    upright:
      'Fertilità in senso ampio: progetti che crescono, piacere, cura di sé e degli altri. Un periodo generoso, in cui le cose fioriscono se le nutri.',
    reversed:
      'Creatività bloccata o cura sbilanciata: dai troppo agli altri e poco a te, o viceversa. Ritrova il contatto con il corpo e con ciò che ti nutre.',
    yesNo: 'sì',
  },
  {
    id: 4,
    roman: 'IV',
    name: 'L’Imperatore',
    keywords: ['struttura', 'autorità', 'stabilità'],
    upright:
      'Ordine, regole, responsabilità. Costruisci basi solide, prendi in mano la situazione e dai una forma chiara a ciò che vuoi.',
    reversed:
      'Rigidità o controllo eccessivo, oppure mancanza di disciplina. Un’autorità che soffoca, o il bisogno di darti tu delle regole.',
    yesNo: 'sì',
  },
  {
    id: 5,
    roman: 'V',
    name: 'Il Papa',
    keywords: ['tradizione', 'insegnamento', 'valori'],
    upright:
      'La strada già tracciata, un maestro, un’istituzione. Imparare da chi sa, appoggiarsi a valori condivisi, scegliere il percorso riconosciuto.',
    reversed:
      'Mettere in discussione le regole e le convenzioni. Può essere ribellione sana o dogmatismo da cui liberarsi: trova la tua via.',
    yesNo: 'forse',
  },
  {
    id: 6,
    roman: 'VI',
    name: 'Gli Amanti',
    keywords: ['scelta', 'unione', 'valori'],
    upright:
      'Una relazione importante o una scelta che parla di ciò che conta davvero per te. Armonia, attrazione, allineamento tra cuore e decisioni.',
    reversed:
      'Disarmonia, indecisione o una scelta fatta contro i propri valori. Squilibrio in una relazione, o paura di impegnarsi.',
    yesNo: 'sì',
  },
  {
    id: 7,
    roman: 'VII',
    name: 'Il Carro',
    keywords: ['determinazione', 'vittoria', 'direzione'],
    upright:
      'Avanzare con decisione tenendo insieme forze opposte. Successo grazie alla volontà e al controllo: sai dove vuoi andare.',
    reversed:
      'Perdita di direzione o di controllo. Spingi in troppe direzioni, oppure la fretta ti fa sbandare: fermati e ritrova la rotta.',
    yesNo: 'sì',
  },
  {
    id: 8,
    roman: 'VIII',
    name: 'La Forza',
    keywords: ['coraggio', 'pazienza', 'gentilezza'],
    upright:
      'Forza interiore, non bruta. Domare le paure e gli istinti con calma e compassione, verso gli altri e verso di te.',
    reversed:
      'Insicurezza, dubbio, energia bassa. Oppure lasciarsi travolgere dagli impulsi: ritrova fiducia senza forzare.',
    yesNo: 'sì',
  },
  {
    id: 9,
    roman: 'IX',
    name: 'L’Eremita',
    keywords: ['introspezione', 'solitudine', 'ricerca'],
    upright:
      'Un passo indietro per guardarti dentro. Tempo per riflettere, studiare, cercare la tua verità lontano dal rumore.',
    reversed:
      'Isolamento che non fa bene, o al contrario paura di stare da solo con te stesso. Torna a cercare gli altri, o a cercarti.',
    yesNo: 'forse',
  },
  {
    id: 10,
    roman: 'X',
    name: 'La Ruota della Fortuna',
    keywords: ['ciclo', 'cambiamento', 'destino'],
    upright:
      'Le cose girano: un cambiamento, spesso favorevole, che non dipende del tutto da te. Cogli il momento e accetta il movimento.',
    reversed:
      'Una fase sfortunata o la resistenza a un cambiamento inevitabile. Anche questa passerà: lavora su ciò che controlli.',
    yesNo: 'sì',
  },
  {
    id: 11,
    roman: 'XI',
    name: 'La Giustizia',
    keywords: ['equilibrio', 'verità', 'conseguenze'],
    upright:
      'Causa ed effetto, decisioni ponderate, onestà. Ciò che è giusto viene riconosciuto; ti chiede di essere obiettivo e di prenderti le tue responsabilità.',
    reversed:
      'Ingiustizia, parzialità, o non voler vedere le conseguenze delle proprie azioni. Qualcosa è squilibrato e va rimesso in pari.',
    yesNo: 'forse',
  },
  {
    id: 12,
    roman: 'XII',
    name: 'L’Appeso',
    keywords: ['pausa', 'resa', 'nuova prospettiva'],
    upright:
      'Fermarsi e guardare le cose capovolte. Una sospensione utile: lasciare andare il controllo apre a una comprensione nuova.',
    reversed:
      'Stallo, sacrifici inutili, rimandare all’infinito. Oppure il momento di smettere di aspettare e rimettersi in moto.',
    yesNo: 'forse',
  },
  {
    id: 13,
    roman: 'XIII',
    name: 'La Morte',
    keywords: ['fine', 'trasformazione', 'rinascita'],
    upright:
      'Una fine necessaria che fa spazio al nuovo. Non è una morte fisica: è chiudere un capitolo, lasciare andare ciò che è finito.',
    reversed: 'Resistere a un cambiamento che è già in atto. Trattenere ciò che va lasciato rallenta la rinascita.',
    yesNo: 'no',
  },
  {
    id: 14,
    roman: 'XIV',
    name: 'La Temperanza',
    keywords: ['equilibrio', 'misura', 'pazienza'],
    upright:
      'La giusta misura, la via di mezzo. Mescolare gli opposti con calma e pazienza: le cose migliorano con tempo e armonia.',
    reversed: 'Eccessi, squilibrio, fretta. Qualcosa nella tua vita è troppo, o troppo poco: ritrova il ritmo.',
    yesNo: 'sì',
  },
  {
    id: 15,
    roman: 'XV',
    name: 'Il Diavolo',
    keywords: ['attaccamento', 'tentazione', 'catene'],
    upright:
      'Dipendenze, schemi e attaccamenti che ti legano. Le catene spesso sono larghe: riconoscerle è il primo passo per toglierle.',
    reversed:
      'Liberazione da un legame o da un’abitudine, presa di coscienza. Oppure il rischio di ricaderci: tieni gli occhi aperti.',
    yesNo: 'no',
  },
  {
    id: 16,
    roman: 'XVI',
    name: 'La Torre',
    keywords: ['crollo', 'rivelazione', 'scossa'],
    upright:
      'Un cambiamento improvviso che fa crollare ciò che era costruito male. Doloroso, ma libera: dalla rottura arriva la verità.',
    reversed:
      'Un crollo evitato per poco, o rimandato. Paura del cambiamento: meglio smontare con calma che aspettare il fulmine.',
    yesNo: 'no',
  },
  {
    id: 17,
    roman: 'XVII',
    name: 'La Stella',
    keywords: ['speranza', 'guarigione', 'ispirazione'],
    upright:
      'Speranza e fiducia dopo la tempesta. Guarigione, serenità, ispirazione: il futuro torna a sembrare possibile.',
    reversed:
      'Sfiducia, scoraggiamento, ispirazione spenta. La speranza c’è ancora, va solo ritrovata partendo da piccole cose.',
    yesNo: 'sì',
  },
  {
    id: 18,
    roman: 'XVIII',
    name: 'La Luna',
    keywords: ['illusione', 'paura', 'inconscio'],
    upright:
      'Non tutto è come sembra. Paure, sogni, confusione: muoviti con prudenza e ascolta l’intuito più della logica.',
    reversed:
      'La nebbia si dirada: paure che si sciolgono, verità che emergono. Oppure confusione che persiste: non decidere al buio.',
    yesNo: 'no',
  },
  {
    id: 19,
    roman: 'XIX',
    name: 'Il Sole',
    keywords: ['gioia', 'successo', 'chiarezza'],
    upright:
      'Gioia, vitalità, successo. Le cose sono chiare e luminose: è il momento di goderti ciò che hai e mostrarti per quello che sei.',
    reversed:
      'Gioia offuscata o rimandata, ottimismo eccessivo. Il sole c’è ancora dietro le nuvole: ridimensiona le aspettative, non spegnerle.',
    yesNo: 'sì',
  },
  {
    id: 20,
    roman: 'XX',
    name: 'Il Giudizio',
    keywords: ['risveglio', 'chiamata', 'bilancio'],
    upright:
      'Un risveglio, una chiamata a cui rispondere. Fare il bilancio, perdonare e perdonarsi, e rinascere su basi nuove.',
    reversed:
      'Autocritica eccessiva o paura di rispondere alla chiamata. Non ascolti ciò che sai già di dover cambiare.',
    yesNo: 'sì',
  },
  {
    id: 21,
    roman: 'XXI',
    name: 'Il Mondo',
    keywords: ['compimento', 'integrazione', 'viaggio'],
    upright:
      'Un ciclo che si chiude con successo. Senso di pienezza, traguardo raggiunto, armonia: e la porta aperta al prossimo viaggio.',
    reversed: 'Qualcosa resta incompiuto. Manca l’ultimo passo, o fai fatica a chiudere: cosa ti serve per finire?',
    yesNo: 'sì',
  },
]

export const CARD_COUNT = CARDS.length

/** Image of a card, under the app's base path (served offline by the precache). */
export function cardImage(id: number): string {
  return `${import.meta.env.BASE_URL}tarocchi/${String(id).padStart(2, '0')}.webp`
}

/** The answer of a Sì o no card: upright as written, reversed one step weaker (sì → forse → no). */
export function yesNoAnswer(card: TarotCard, reversed: boolean): YesNo {
  if (!reversed) return card.yesNo
  return card.yesNo === 'sì' ? 'forse' : 'no'
}
