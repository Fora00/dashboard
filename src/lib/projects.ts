// Project registry — the dashboard home renders this list.
// To add a new project: add an entry here, create src/projects/<id>/,
// and register its route in App.tsx.

import type { AreaId } from './areas'

// Content column width from lg (1024px) up; below lg every page is the same
// single max-w-3xl column. narrow = max-w-3xl centred (capture pages used
// one-handed), wide = up to max-w-6xl (dense / reading pages), full = up to
// 96rem (multi-column dashboards on a desktop monitor). See navModel.ts.
export type ProjectLayout = 'narrow' | 'wide' | 'full'

export interface ProjectMeta {
  id: string
  name: string
  // Plain-text fallback (share messages, unknown icon name).
  emoji: string
  // Home section; see areas.ts.
  area: AreaId
  // Lucide icon name; must exist in components/projectIcons.ts.
  icon: string
  // Sub-colour dot on the icon tile (hex).
  color: string
  description: string
  path: string
  status: 'live' | 'planned'
  // Shown on the home grid only to the signed-in owner.
  ownerOnly?: boolean
  // Shared per item, not per project (Learning: per course, learning_course_grants): on the home grid for the
  // owner and for a guest holding at least one grant; hidden signed out like ownerOnly (the route still works,
  // local-first). Still invitable (isInvitable), with its own per-course links on /sharing.
  grantGated?: boolean
  // Public: local-only public data, usable by anyone with the plain link — no
  // login, no invite. Never offered as a grantable project on /sharing.
  public?: boolean
  // A small self-contained tool: listed only on /strumenti (not on Home or in the
  // sidebar), works offline and signed out, shareable by plain link.
  tool?: boolean
  // Content width at lg+ (see ProjectLayout). Omitted = 'narrow'.
  layout?: ProjectLayout
}

// Projects that are never granted through project_members, for reasons the
// flags above don't capture: settings is device-only.
const NOT_INVITABLE = new Set(['settings'])

// Whether /sharing can grant this project to a guest and it can have a
// per-project invite link (#/join/p/<token>). MUST match the seeded rows of
// public.shareable_projects (supabase/migrations/20260930150000_project_invites.sql);
// a new synced project inserts its own row there (docs/NEW_PROJECT.md step 5).
/** Whether the home grid (and sidebar, palette, Settings switches) lists `p` for this viewer. */
export function isPermitted(p: ProjectMeta, viewer: { owner: boolean | undefined; learningGrants: boolean }): boolean {
  if (viewer.owner) return true
  if (p.ownerOnly) return false
  if (p.grantGated) return viewer.learningGrants
  return true
}

export function isInvitable(p: ProjectMeta): boolean {
  return p.status === 'live' && !p.ownerOnly && !p.public && !NOT_INVITABLE.has(p.id)
}

export const projects: ProjectMeta[] = [
  {
    id: 'strumenti',
    name: 'Strumenti',
    emoji: '🧰',
    area: 'utility',
    icon: 'wrench',
    color: '#64748b',
    description: 'Piccoli strumenti che funzionano offline e senza account.',
    path: '/strumenti',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'local-transfer',
    name: 'Local Transfer',
    emoji: '📁',
    area: 'utility',
    icon: 'folder-sync',
    color: '#0ea5e9',
    description: 'Tieni i file qui, anche offline.',
    path: '/local-transfer',
    status: 'live',
    layout: 'narrow',
    tool: true,
  },
  {
    id: 'zine',
    name: 'Zine',
    emoji: '✂️',
    area: 'utility',
    icon: 'scissors',
    color: '#ec4899',
    description: 'Editor di zine A5 da fotocopia: impagina, stampa o scarica il PDF.',
    path: '/zine',
    status: 'live',
    layout: 'full',
    public: true,
    tool: true,
  },
  {
    id: 'spirit-island',
    name: 'Spirit Island',
    emoji: '🏝️',
    area: 'svago',
    icon: 'mountain-snow',
    color: '#0891b2',
    description: 'Calcola il punteggio della partita, secondo il regolamento.',
    path: '/giochi/spirit-island', // inside Giochi: this entry stays above it, projectForPath takes the first match
    status: 'live',
    layout: 'narrow',
    public: true,
    tool: true,
  },
  {
    id: 'cucina',
    name: 'Cucina',
    emoji: '🍳',
    area: 'casa',
    icon: 'carrot',
    color: '#f97316',
    description: 'Ricette, dispensa, alimenti di stagione e tecniche.',
    path: '/cucina',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'esercizi',
    name: 'Esercizi',
    emoji: '🤸',
    area: 'sport',
    icon: 'person-standing',
    color: '#e11d48',
    description: 'Esercizi a corpo libero, con elastici e kettlebell: disegni, passaggi e muscoli.',
    path: '/esercizi',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'habits',
    name: 'Habits',
    emoji: '✅',
    area: 'organizzazione',
    icon: 'flame',
    color: '#22c55e',
    description: 'Le abitudini di ogni giorno, con le serie. Solo per te.',
    path: '/habits',
    status: 'live',
    layout: 'narrow',
    ownerOnly: true,
  },
  {
    id: 'tarocchi',
    name: 'Tarocchi',
    emoji: '🔮',
    area: 'svago',
    icon: 'sparkles',
    color: '#7c3aed',
    description: 'Arcani Maggiori: scegli la stesa, pesca, leggi. Con il diario delle letture. Solo per te.',
    path: '/tarocchi',
    status: 'live',
    layout: 'narrow',
    ownerOnly: true,
  },
  {
    id: 'giochi',
    name: 'Giochi da tavolo',
    emoji: '🎲',
    area: 'svago',
    icon: 'dice-5',
    color: '#ca8a04',
    description: 'Storico e statistiche delle tue partite, dall’export di BG Stats.',
    path: '/giochi',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'heads',
    name: 'Heads',
    emoji: '🧠',
    area: 'svago',
    icon: 'brain',
    color: '#0d9488',
    description: 'In prova: quattro schede e un dilemma al giorno, in inglese. Resta su questo dispositivo.',
    path: '/heads',
    status: 'live',
    layout: 'narrow',
    ownerOnly: true,
  },
  {
    id: 'links',
    name: 'Links',
    emoji: '🔗',
    area: 'utility',
    icon: 'link',
    color: '#3b82f6',
    description: 'Link da leggere dopo, condivisi con gli ospiti invitati.',
    path: '/links',
    status: 'live',
    layout: 'wide',
  },
  {
    id: 'viaggi',
    name: 'Viaggi',
    emoji: '🧳',
    area: 'sport',
    icon: 'map-pinned',
    color: '#8b5cf6',
    description: 'Guide di viaggio da leggere camminando, anche offline. Il tuo programma resta sul dispositivo.',
    path: '/viaggi',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'events',
    name: 'Events',
    emoji: '📍',
    area: 'sport',
    icon: 'map-pin',
    color: '#f59e0b',
    description: 'Eventi pubblici tra Trentino, Bolzano e Verona, per interesse.',
    path: '/events',
    status: 'live',
    layout: 'wide',
    public: true,
  },
  {
    id: 'meal-diary',
    name: 'Meal Diary',
    emoji: '🍽️',
    area: 'casa',
    icon: 'apple',
    color: '#ef4444',
    description: 'Cosa hai mangiato, giorno per giorno. Solo per te.',
    path: '/meal-diary',
    status: 'live',
    layout: 'wide',
    ownerOnly: true,
  },
  {
    id: 'life',
    name: 'Life',
    emoji: '🧭',
    area: 'organizzazione',
    icon: 'compass',
    color: '#a855f7',
    description: 'Questa settimana: focus, abitudini, domande della domenica. Solo per te.',
    path: '/life',
    status: 'live',
    layout: 'full',
    ownerOnly: true,
  },
  {
    id: 'money',
    name: 'Soldi',
    emoji: '💶',
    area: 'organizzazione',
    icon: 'wallet',
    color: '#0284c7',
    description: 'Entrate, uscite e messo da parte, anno per anno (da GreenBooks). Solo per te.',
    path: '/soldi',
    status: 'live',
    layout: 'wide',
    ownerOnly: true,
  },
  {
    id: 'learning',
    name: 'Learning',
    emoji: '🎓',
    area: 'organizzazione',
    icon: 'graduation-cap',
    color: '#8b5cf6',
    description: 'Corsi con lezioni, quiz, carte e pratica a voce. Si condividono uno per uno.',
    path: '/learning',
    status: 'live',
    layout: 'narrow',
    grantGated: true,
  },
  {
    id: 'siti',
    name: 'Siti',
    emoji: '🌐',
    area: 'utility',
    icon: 'globe',
    color: '#10b981',
    description: 'Tutti i siti che pubblichi da GitHub (Pages) e quelli aggiunti a mano. Solo per te.',
    path: '/siti',
    status: 'live',
    layout: 'wide',
    ownerOnly: true,
  },
  {
    id: 'settings',
    name: 'Settings',
    emoji: '⚙️',
    area: 'utility',
    icon: 'settings',
    color: '#475569',
    description: 'Spazio, sincronizzazione e dati di questo dispositivo.',
    path: '/settings',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'sharing',
    name: 'Sharing',
    emoji: '👥',
    area: 'utility',
    icon: 'share-2',
    color: '#14b8a6',
    description: 'Invita ospiti via email e scegli quali progetti possono usare.',
    path: '/sharing',
    status: 'live',
    layout: 'wide',
    ownerOnly: true,
  },
]
