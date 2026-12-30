import { CHIP_BASE, CHIP_TONE, STATE_CELL, STATE_ICON, UNVERIFIED_CELL } from './habitStates'

const DAYS = [
  ['done', 'Pieno: la versione piena (conta come fatto)'],
  ['floor', 'Minimo: il valore minimo (conta come fatto)'],
  ['over', 'Over: oltre il pieno, con la quantità se la segni; i tocchi in più contano come Over (un bonus)'],
  ['skip', 'Riposo: voluto, mai un mancato'],
  ['fail', 'Mancato (può avere il motivo del vuoto)'],
  ['missed', 'Mancato, non segnato: un giorno passato di un’abitudine quotidiana lasciato vuoto'],
  ['empty', 'Vuoto: niente segnato (oggi, o un’abitudine non quotidiana)'],
] as const

/** The week chips at the end of a calendar row (same look as habitCalendarData's chips). */
const CHIPS = [
  ['hit', '✓', 'Settimana verificata e rispettata'],
  ['miss', '≥2 ✕', 'Settimana mancata: almeno N estensioni dimostrate dai dati'],
  ['progress', '2/5', 'Settimana in corso: il giudizio arriva quando finisce'],
  ['minimo', '1/3 🌱', 'Settimana tenuta al minimo: sotto l’obiettivo, ma almeno i giorni del Minimo'],
  ['unverified', '?', 'Settimana da verificare: mancano i dati, non è una mancanza'],
] as const

const TILE = [
  [
    'bg-emerald-400',
    'Abitudini quotidiane: un anello di sette segmenti, uno per giorno da lunedì a domenica (quello spesso è oggi)',
  ],
  ['bg-emerald-400', 'Abitudini settimanali, anello verde: l’obiettivo della settimana è raggiunto'],
  ['bg-lime-400', 'Abitudini settimanali, anello lime: la settimana è tenuta al minimo (i giorni del Minimo)'],
  ['bg-amber-400', 'Abitudini settimanali, anello ambra: la settimana è ancora in corso'],
  ['bg-amber-300/40', 'Riquadro ambra: ieri è rimasta vuota, oggi basta il minimo (tieni premuto)'],
] as const

/** Cosa significano colori e icone. Usata under the tiles and the calendar. */
export function HabitLegend() {
  return (
    <details className="mt-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
      <summary className="cursor-pointer font-medium">Legenda: colori e icone</summary>
      <ul className="mt-2 space-y-1.5">
        {DAYS.map(([state, label]) => (
          <li key={state} className="flex items-center gap-2">
            <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${STATE_CELL[state]}`}>
              {state === 'empty' ? '' : STATE_ICON[state]}
            </span>
            {label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span
            data-testid="legend-unverified"
            className={`flex size-6 shrink-0 items-center justify-center rounded-full ${UNVERIFIED_CELL}`}
          />
          Da verificare: i dati di quel giorno non sono ancora arrivati dal Mac; né fatto né mancato
        </li>
        {CHIPS.map(([tone, text, label]) => (
          <li key={tone} className="flex items-center gap-2">
            <span data-testid="legend-chip" className={`${CHIP_BASE} min-w-11 shrink-0 ${CHIP_TONE[tone]}`}>
              {text}
            </span>
            {label}
          </li>
        ))}
        {TILE.map(([swatch, label]) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`ml-1.5 size-3 shrink-0 rounded-full ${swatch}`} />
            <span className="ml-1.5">{label}</span>
          </li>
        ))}
        <li>
          Tocco su un riquadro = Pieno oggi. Tieni premuto = Minimo, Over (con la quantità, facoltativa), riposo o
          saltato. ⋯ = scheda rapida; “Apri dettaglio” porta a statistiche, calendario e impostazioni.
        </li>
        <li>
          La serie è in giorni (o settimane per le abitudini “N volte a settimana”); i giorni di riposo non la spezzano.
        </li>
      </ul>
    </details>
  )
}
