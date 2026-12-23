import { HabitLegend } from './HabitLegend'

const RULES: [string, string][] = [
  [
    'Minimo, Pieno, Over',
    'Ogni abitudine ha fino a tre livelli, ognuno con valore e unità precisi (si impostano nel modulo): Minimo (🌱) è la versione più piccola che conta ancora, nel giorno peggiore; Pieno (✅) è il giorno normale, e un tocco semplice sul riquadro; Over (⚡) è più del Pieno, con una quantità facoltativa nella stessa unità (tieni premuto il riquadro, 1,5 va bene). Tutti e tre contano come fatti; il Minimo vale sempre e l’Over è un di più. Un’abitudine da evitare non ha Over. Un’abitudine a più tocchi può andare in Over quando il giorno è completo.',
  ],
  [
    'Giorni di riposo: un controllo',
    'Il riposo è neutro, ma tanto riposo può voler dire evitare. Prima di segnarne uno, l’app ti avvisa al terzo della settimana, a due di fila o subito dopo un giorno vuoto, e propone il minimo. I riepiloghi Settimana e Mese segnalano le abitudini con molti riposi. Chiediti: sto evitando qualcosa, o mi serve una pausa?',
  ],
  [
    'Più tocchi al giorno',
    'Un’abitudine da N tocchi al giorno (acqua, pasti) si riempie mentre tocchi: il riquadro mostra a che punto sei e il giorno è fatto a N. Meno tocchi sono un progresso, non uno stato. Il Minimo conta comunque come fatto da solo.',
  ],
  [
    'La Board delle vittorie',
    'La Board è un’idea di SpoonFed: un quaderno a quadretti dove ogni volta che fai un’abitudine, anche in piccolo, si colora una casella numerata con il totale di sempre. Può solo crescere: giorni saltati, riposi e giorni vuoti non si disegnano mai, quindi niente viene tolto. Più grande il numero, più grande la casella. Guarda il misto di colori: quali abitudini hai curato e quali hai trascurato.',
  ],
  [
    'Tolleranza',
    'Un’abitudine da evitare può avere una tolleranza: quanti scivoloni a settimana sono ammessi (per esempio 2 per “non estendere il tempo al telefono”). È lo specchio dell’obiettivo settimanale: un tetto invece di un minimo. Gli scivoloni nella tolleranza non spezzano la serie e non fanno mancare la settimana, e si vedono in ambra; il successivo conta. Si azzera ogni lunedì. Oppure impostala al giorno: ogni tocco è uno scivolone, fino a N al giorno la giornata è tenuta, il successivo è uno scivolone vero.',
  ],
  [
    'Abitudini da evitare',
    'Un’abitudine da evitare è tenuta ogni giorno, a meno che tu non segni uno scivolone: tocca il riquadro quando succede e di’ perché. Come le altre ha un minimo, che qui è un limite: il massimo che ti concedi in un giorno storto (un caffè, prima di mezzogiorno). Entro il limite è tenuta (🌱), oltre è uno scivolone. Serie = giorni tenuti. Contano solo i giorni in cui hai usato l’app (almeno un’abitudine segnata), così un registro fermo non sembra una serie perfetta. Uno scivolone è un dato; mai due di fila.',
  ],
  [
    'Riposo o saltato',
    'Un giorno di riposo è voluto (stanchezza, malattia, viaggio, già previsto): è neutro, non è mai una mancanza e non spezza la serie. Saltato vuol dire che non è successo. Tutti e due possono avere un motivo, con un tocco.',
  ],
  [
    'Regola dei due giorni',
    'Mai saltare due volte. Dopo un giorno vuoto o saltato il riquadro lo ricorda, in ambra (niente rosso, niente contatore): basta il minimo. Solo per le abitudini quotidiane.',
  ],
  [
    'Volte a settimana',
    'Un’abitudine da N volte a settimana si giudica sulla settimana: contano giorni qualsiasi, l’anello si riempie verso N e la serie conta le settimane riuscite.',
  ],
  [
    'Serie',
    'Giorni di fila (settimane per le abitudini da N a settimana). Il numero che conta sono i giorni fatti: una serie di 0 dopo 141 giorni fatti sono sempre 141 giorni. Guarda le serie la domenica, non ogni giorno.',
  ],
  [
    'Ciclo',
    'Ogni abitudine è un ciclo: inizio, fine (4 settimane), un verdetto (su, resta, giù, chiusa). Poche abitudini per sempre (2–3), le altre sono esperimenti che puoi chiudere senza sensi di colpa. Con più di 3 aperte non se ne finisce nessuna. Giudica un’abitudine a 8–10 settimane, non alla terza.',
  ],
  [
    'Niente recuperi, niente vergogna',
    'Dopo un vuoto si torna al minimo e si sceglie un solo gesto per questa settimana. Un vuoto dice qualcosa dell’impostazione, non è un giudizio su di te.',
  ],
]

/** The rules behind the page, the Spock test and the colour legend. */
export function HabitRules() {
  return (
    <div className="space-y-5 text-sm">
      <section aria-label="Test di Spock" className="rounded-xl border border-amber-300/60 bg-amber-300/5 p-3">
        <h3 className="font-medium">🖖 Il test di Spock</h3>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Quando salto, mi chiedo cosa direi a un amico, o lo leggo come un dato:{' '}
          <em>un problema di sistema, non un difetto di carattere</em>. Poi riprogetto il sistema, non me.
        </p>
        <p className="mt-2 font-medium">Tre righe prima di sfogarmi, e la correzione entro dieci minuti:</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-slate-600 dark:text-slate-300">
          <li>Come sto? Una parola.</li>
          <li>Cos’è successo? Solo i fatti. Nell’app: il motivo che tocchi su un riposo o un giorno saltato.</li>
          <li>
            Cosa mancava nell’impostazione (ancora, energia, piano), e come si corregge? Nell’app, da “Apri dettaglio”:
            sposta l’ancora, riduci il minimo o archivia l’abitudine.
          </li>
        </ol>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Non ogni motivo per saltare è una scusa: a volte il corpo ha bisogno di riposo. Chiediti: sto evitando
          qualcosa, o mi serve una pausa? Se è una pausa, prendila e tieni il minimo. Settimana e Mese raccolgono i
          motivi, così la domenica leggi cosa si ripete.
        </p>
      </section>

      <section aria-label="Regole">
        <h3 className="mb-2 font-medium">Regole</h3>
        <dl className="space-y-2.5">
          {RULES.map(([term, text]) => (
            <div key={term}>
              <dt className="font-medium">{term}</dt>
              <dd className="text-slate-600 dark:text-slate-300">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Viste">
        <h3 className="mb-2 font-medium">Viste</h3>
        <ul className="space-y-1 text-slate-600 dark:text-slate-300">
          <li>
            <b>Oggi</b>: i riquadri. Tocca = Pieno, tieni premuto = Minimo, Over, riposo o saltato, ⋯ = scheda rapida.
          </li>
          <li>
            <b>Settimana</b> e <b>Mese</b>: tutte le abitudini una accanto all’altra, con conteggi, motivi e test di
            Spock.
          </li>
          <li>
            <b>⋯ in alto</b>: Scadenze, Board e Categorie.
          </li>
        </ul>
      </section>

      <HabitLegend />
    </div>
  )
}
