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
// flags above don't capture. shop-list is gated per area (shop_area_members,
// its own invite links in the list); settings is device-only.
const NOT_INVITABLE = new Set(['shop-list', 'settings'])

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
    description: 'Stash files on this device, offline. Share or sync when online.',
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
    id: 'cucina',
    name: 'Cucina',
    emoji: '🍳',
    area: 'casa',
    icon: 'carrot',
    color: '#f97316',
    description: 'Frutta e verdura di stagione in Trentino, mese per mese.',
    path: '/cucina',
    status: 'live',
    layout: 'narrow',
    public: true,
  },
  {
    id: 'shop-list',
    name: 'Shop List',
    emoji: '🛒',
    area: 'casa',
    icon: 'shopping-cart',
    color: '#f59e0b',
    description: 'Groceries todo list, sharable with whitelisted guests.',
    path: '/shop-list',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'todo',
    name: 'Todo',
    emoji: '📝',
    area: 'organizzazione',
    icon: 'list-checks',
    color: '#0ea5e9',
    description: 'Generic todo list. Works offline, syncs when signed in.',
    path: '/todo',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'climbing',
    name: 'Climbing',
    emoji: '🧗',
    area: 'sport',
    icon: 'mountain-snow',
    color: '#e11d48',
    description: 'Track climbing sessions, sends and grade progress.',
    path: '/climbing',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'habits',
    name: 'Habits',
    emoji: '✅',
    area: 'organizzazione',
    icon: 'flame',
    color: '#22c55e',
    description: 'Daily habit tracker with streaks. Works offline, syncs when signed in.',
    path: '/habits',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'book-ideas',
    name: 'Book Ideas',
    emoji: '📖',
    area: 'svago',
    icon: 'book-open',
    color: '#6366f1',
    description: 'Capture writing ideas for books, with room for notes.',
    path: '/book-ideas',
    status: 'live',
    layout: 'wide',
  },
  {
    id: 'gift-ideas',
    name: 'Idee regalo',
    emoji: '🎁',
    area: 'svago',
    icon: 'gift',
    color: '#e11d48',
    description: 'Idee regalo per persona e occasione: da comprare, comprato, regalato. Owner only.',
    path: '/gift-ideas',
    status: 'live',
    layout: 'narrow',
    ownerOnly: true,
  },
  {
    id: 'places',
    name: 'Posti da provare',
    emoji: '🗺️',
    area: 'svago',
    icon: 'map-pinned',
    color: '#0d9488',
    description: 'Ristoranti, gite e posti da provare, con il pulsante “Scegli tu” per la serata. Condivisibile.',
    path: '/places',
    status: 'live',
    layout: 'narrow',
  },
  {
    id: 'climb-wishlist',
    name: 'Vie da fare',
    emoji: '🎯',
    area: 'sport',
    icon: 'target',
    color: '#f97316',
    description: 'Vie e blocchi che vuoi provare, per posto e grado. Owner only.',
    path: '/climb-wishlist',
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
    description: 'Arcani Maggiori: scegli la stesa, pesca, leggi. Con il diario delle letture. Owner only.',
    path: '/tarocchi',
    status: 'live',
    layout: 'narrow',
    ownerOnly: true,
  },
  {
    id: 'boardgame-ideas',
    name: 'Boardgame Ideas',
    emoji: '🎲',
    area: 'svago',
    icon: 'dice-5',
    color: '#ef4444',
    description: 'Capture board game design ideas, with room for notes.',
    path: '/boardgame-ideas',
    status: 'live',
    layout: 'wide',
  },
  {
    id: 'links',
    name: 'Links',
    emoji: '🔗',
    area: 'utility',
    icon: 'link',
    color: '#3b82f6',
    description: 'Save links to read later, shared with whitelisted guests.',
    path: '/links',
    status: 'live',
    layout: 'wide',
  },
  {
    id: 'trips',
    name: 'Trips',
    emoji: '✈️',
    area: 'sport',
    icon: 'plane',
    color: '#3b82f6',
    description: 'Travel ideas — solo or with friends',
    path: '/trips',
    status: 'live',
    layout: 'wide',
  },
  {
    id: 'events',
    name: 'Events',
    emoji: '📍',
    area: 'sport',
    icon: 'map-pin',
    color: '#f59e0b',
    description: 'Public events around Trentino, Bolzano and Verona, tagged by interest.',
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
    description: 'What you ate, day by day. Synced across your devices. Owner only.',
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
    description: 'This week: focus, habits, Sunday check. Owner only.',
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
    description: 'Entrate, uscite e messo da parte, anno per anno (da GreenBooks). Owner only.',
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
    description:
      'Courses with lessons, quizzes, flashcards and spoken practice. Synced across your devices; shareable per course.',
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
    description: 'Tutti i siti che pubblichi da GitHub (Pages) e quelli aggiunti a mano. Owner only.',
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
    description: 'Storage, sync status and device data.',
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
    description: 'Invite guests by email and choose which projects they can use.',
    path: '/sharing',
    status: 'live',
    layout: 'wide',
    ownerOnly: true,
  },
]
