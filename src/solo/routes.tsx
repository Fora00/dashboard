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

/** The only routes a solo app has: the same paths as in App.tsx, so the project's own links work unchanged. */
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
}
