import { HabitLegend } from './HabitLegend'

// What habitJudge.ts does, in words: change the two together.
const RULES: [string, string][] = [
  [
    'Il giorno',
    'Minimo (🌱) è la versione più piccola che conta, Pieno (✅) quella normale, Over (⚡) un di più. Tutti e tre valgono come fatto. In un’abitudine a più tocchi il giorno è fatto all’ultimo tocco, o al Minimo se l’hai impostato.',
  ],
  [
    'La settimana',
    'Va da lunedì a domenica e si giudica quando è finita: prima è in corso, mai mancata. È rispettata se arrivi ai giorni chiesti, al minimo se arrivi solo ai giorni del Minimo. Nelle abitudini da N volte a settimana un giorno 🌱 vale mezzo.',
  ],
  [
    'Prima e ultima settimana',
    'Se un’abitudine inizia o finisce a metà settimana, chiede in proporzione ai giorni che restano. Un esperimento preparato in anticipo parte dal suo primo giorno.',
  ],
  ['Il mese', 'È la somma delle sue settimane: quelle che iniziano di lunedì in quel mese.'],
  [
    'Dati mancanti',
    'Le abitudini automatiche (📵 🧗 🏃 💬) leggono i dati dal Mac. Se i dati di un giorno non sono arrivati, il giorno e la settimana sono «da verificare»: non contano come mancati e non spezzano la serie. 🧗 e 🏃 intanto puoi segnarle tu: la tua spunta vale finché arrivano i dati di quel giorno, poi vincono i dati.',
  ],
  [
    'Riposo e pausa',
    'Un giorno di riposo è neutro e vince sui dati di quel giorno. Una settimana tutta di riposo non ha giudizio: non allunga e non spezza la serie. Tanto riposo però può voler dire evitare: per questo l’app ti avvisa.',
  ],
  [
    'Abitudini da evitare',
    'Sono tenute finché non segni uno scivolone. La tolleranza può essere al giorno (basta un giorno oltre il limite e la settimana è mancata) o a settimana. Per le app contano le estensioni, per le altre i giorni con uno scivolone. Un giorno in cui non hai segnato nessuna abitudine non prova niente.',
  ],
  [
    'Serie',
    'Giorni di fila, o settimane di fila per le abitudini da N a settimana. Se archivi un’abitudine e poi la ripristini, i giorni in archivio non si giudicano e la serie riparte da zero.',
  ],
  [
    'Mai saltare due volte',
    'Dopo un giorno vuoto il riquadro diventa ambra: oggi basta il minimo, tieni premuto per 🌱. Un vuoto dice qualcosa dell’impostazione, non di te.',
  ],
  ['Da quando', 'Queste regole valgono da lunedì 4 gennaio 2027. Le settimane prima tengono il giudizio che avevano.'],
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
            <b>⋯ in alto</b>: Scadenze, Categorie, Vacanze e Storico.
          </li>
        </ul>
      </section>

      <HabitLegend />
    </div>
  )
}
