import { lazy, type ReactElement } from 'react'
import type { SoloId } from '../lib/soloProject'

const Esercizi = lazy(() => import('../projects/esercizi/Esercizi').then((m) => ({ default: m.Esercizi })))
const Esercizio = lazy(() => import('../projects/esercizi/Esercizio').then((m) => ({ default: m.Esercizio })))
const SetList = lazy(() => import('../projects/esercizi/SetList').then((m) => ({ default: m.SetList })))
const SetPage = lazy(() => import('../projects/esercizi/SetPage').then((m) => ({ default: m.SetPage })))
const Workout = lazy(() => import('../projects/esercizi/workout/Workout').then((m) => ({ default: m.Workout })))
const RunPage = lazy(() => import('../projects/esercizi/workout/RunPage').then((m) => ({ default: m.RunPage })))
const HistoryPage = lazy(() =>
  import('../projects/esercizi/workout/HistoryPage').then((m) => ({ default: m.HistoryPage })),
)
const SpiritIsland = lazy(() =>
  import('../projects/spirit-island/SpiritIsland').then((m) => ({ default: m.SpiritIsland })),
)
const Giochi = lazy(() => import('../projects/giochi/Giochi').then((m) => ({ default: m.Giochi })))
const Viaggi = lazy(() => import('../projects/viaggi/Viaggi').then((m) => ({ default: m.Viaggi })))
const TripPage = lazy(() => import('../projects/viaggi/TripPage').then((m) => ({ default: m.TripPage })))
const Zine = lazy(() => import('../projects/zine/Zine').then((m) => ({ default: m.Zine })))
const Events = lazy(() => import('../projects/events/Events').then((m) => ({ default: m.Events })))
const Shows = lazy(() => import('../projects/events/Shows').then((m) => ({ default: m.Shows })))
const Interests = lazy(() => import('../projects/events/Interests').then((m) => ({ default: m.Interests })))
const Glossario = lazy(() => import('../projects/cucina/Glossario').then((m) => ({ default: m.Glossario })))
const GlossarioEntry = lazy(() =>
  import('../projects/cucina/GlossarioEntry').then((m) => ({ default: m.GlossarioEntry })),
)
const GlossarioConfronto = lazy(() =>
  import('../projects/cucina/GlossarioConfronto').then((m) => ({ default: m.GlossarioConfronto })),
)
const Calendario = lazy(() => import('../projects/cucina/Stagione').then((m) => ({ default: m.Calendario })))
const Tecniche = lazy(() => import('../projects/cucina/Tecniche').then((m) => ({ default: m.Tecniche })))
const Lezione = lazy(() => import('../projects/cucina/Tecniche').then((m) => ({ default: m.Lezione })))

/** The only routes a solo app has: the same paths as in App.tsx, so the project's own links work unchanged. It opens on the first one. */
export const SOLO_ROUTES: Record<SoloId, { path: string; element: ReactElement }[]> = {
  esercizi: [
    { path: '/esercizi', element: <Esercizi /> },
    { path: '/esercizi/:id', element: <Esercizio /> },
    { path: '/esercizi/set', element: <SetList /> },
    { path: '/esercizi/set/:id', element: <SetPage /> },
    { path: '/esercizi/allenamento', element: <Workout /> },
    { path: '/esercizi/allenamento/in-corso', element: <RunPage /> },
    { path: '/esercizi/allenamento/storico', element: <HistoryPage /> },
  ],
  'spirit-island': [{ path: '/giochi/spirit-island', element: <SpiritIsland /> }],
  giochi: [{ path: '/giochi', element: <Giochi /> }],
  viaggi: [
    { path: '/viaggi', element: <Viaggi /> },
    { path: '/viaggi/:id', element: <TripPage /> },
  ],
  zine: [{ path: '/zine', element: <Zine /> }],
  events: [
    { path: '/events', element: <Events /> },
    { path: '/events/shows', element: <Shows /> },
    { path: '/events/interests', element: <Interests /> },
  ],
  // Foods and techniques only (owner, 2026-12-30): no recipes, pantry or manual.
  cucina: [
    { path: '/cucina/glossario', element: <Glossario /> },
    { path: '/cucina/glossario/confronta', element: <GlossarioConfronto /> },
    { path: '/cucina/glossario/:id', element: <GlossarioEntry /> },
    { path: '/cucina/calendario', element: <Calendario /> },
    { path: '/cucina/tecniche', element: <Tecniche /> },
    { path: '/cucina/tecniche/:id', element: <Lezione /> },
  ],
}
