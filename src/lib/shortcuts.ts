// The one list of keyboard shortcuts (Mac / iPad with a keyboard), touch
// gestures and layout tips. The help sheet renders these lists; pages and the
// palette bind the same combos with useHotkey, so the documentation can never
// drift from the behaviour.
// A page shortcut only fires on its own page (scope = project id or 'lists').

export type ShortcutScope = 'global' | 'lists' | 'events' | 'local-transfer'

export interface Shortcut {
  id: string
  combo: string
  label: string
  /** One friendly sentence for the help sheet. */
  description: string
  scope: ShortcutScope
}

export const shortcuts: Shortcut[] = [
  {
    id: 'palette',
    combo: 'mod+k',
    label: 'Cerca progetti, contenuti e azioni',
    description:
      'Apre la ricerca: vai a un progetto, a una ricetta, a un link o alla pagina iniziale, apri o chiudi la barra laterale, mostra questo aiuto.',
    scope: 'global',
  },
  {
    id: 'help',
    combo: '?',
    label: 'Mostra le scorciatoie',
    description: 'Apre questo aiuto.',
    scope: 'global',
  },
  {
    id: 'sidebar',
    combo: '[',
    label: 'Apri o chiudi la barra laterale',
    description: 'Apre o chiude la barra laterale (c’è da 1024px di larghezza).',
    scope: 'global',
  },
  {
    id: 'search',
    combo: '/',
    label: 'Vai alla ricerca',
    description: 'Va al campo per cercare o aggiungere in Events, Links e Habits.',
    scope: 'lists',
  },
  {
    id: 'new',
    combo: 'n',
    label: 'Aggiungi una voce',
    description: 'Aggiunge una voce in quelle stesse pagine.',
    scope: 'lists',
  },
  {
    id: 'events-move',
    combo: 'j',
    label: 'Evento dopo (k = prima, anche le frecce)',
    description: 'Scorre la lista: J avanti, K indietro (vanno bene anche le frecce).',
    scope: 'events',
  },
  {
    id: 'events-clear',
    combo: 'escape',
    label: 'Togli la selezione',
    description: 'Toglie la selezione.',
    scope: 'events',
  },
  {
    id: 'events-range',
    combo: 'shift+click',
    label: 'Seleziona più eventi di fila (in selezione multipla)',
    description: 'In selezione multipla, clic con Maiusc su un evento: seleziona anche quelli in mezzo.',
    scope: 'events',
  },
  {
    id: 'drop',
    combo: 'drag',
    label: 'Trascina i file nella pagina per aggiungerli',
    description: 'Trascina i file dal Finder in un punto qualsiasi della pagina.',
    scope: 'local-transfer',
  },
]

export const scopeTitles: Record<ShortcutScope, string> = {
  global: 'Ovunque',
  lists: 'Liste (Events, Links, Habits)',
  events: 'Events',
  'local-transfer': 'Local Transfer',
}

export interface Gesture {
  id: string
  /** Short name, shown as the chip. */
  gesture: string
  description: string
}

// Touch (iPhone and iPad). Not bound through useHotkey: SwipeableRow & co.
export const gestures: Gesture[] = [
  {
    id: 'swipe-right',
    gesture: 'Scorri a destra',
    description: 'Scorri una riga a destra per segnarla come fatta.',
  },
  {
    id: 'swipe-left',
    gesture: 'Scorri a sinistra',
    description: 'Scorri una riga a sinistra per eliminarla. Compare Annulla.',
  },
  { id: 'tap', gesture: 'Tocca una riga', description: 'Tocca una riga per aprirla.' },
  {
    id: 'search-button',
    gesture: 'Pulsante Cerca',
    description: 'La lente in alto apre la stessa ricerca della scorciatoia.',
  },
  {
    id: 'wide',
    gesture: 'Schermo largo',
    description: 'Da 1024px (iPad in orizzontale, Mac) compare la barra laterale.',
  },
]

export const layoutTips: string[] = [
  'La barra laterale raggruppa i progetti per area.',
  'Un progetto nascosto compare nella barra finché lo tieni aperto.',
  'Sul telefono la stessa lista si apre con ☰. Stelle e ordine delle aree sono in Settings.',
]

export const typingNote = 'Le scorciatoie non partono mentre scrivi in un campo o con una finestra aperta.'

export function shortcutFor(id: string): Shortcut {
  const s = shortcuts.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown shortcut ${id}`)
  return s
}
