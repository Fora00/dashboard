import { ImportRedirect } from './projects/import/ImportRedirect'
import { lazy, useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { rememberRoute } from './lib/lastRoute'
import { Layout } from './components/Layout'
import { startAllSync } from './lib/engines'
import { useAuth } from './lib/useAuth'
import { Home } from './projects/home/Home'

// Each project page is its own chunk (the home grid stays eager): visitors only
// download what they open. The PWA precaches every chunk, so pages still work
// offline; a chunk that fails to load lands in Layout's ErrorBoundary.
const page = <T extends Record<string, React.ComponentType>>(load: () => Promise<T>, name: keyof T & string) =>
  lazy(() => load().then((m) => ({ default: m[name] as React.ComponentType })))
const Heads = page(() => import('./projects/heads/Heads'), 'Heads')
const Viaggi = page(() => import('./projects/viaggi/Viaggi'), 'Viaggi')
const TripPage = page(() => import('./projects/viaggi/TripPage'), 'TripPage')
const Giochi = page(() => import('./projects/giochi/Giochi'), 'Giochi')
const SpiritIsland = page(() => import('./projects/spirit-island/SpiritIsland'), 'SpiritIsland')
const Tarocchi = page(() => import('./projects/tarocchi/Tarocchi'), 'Tarocchi')
const MealDiary = page(() => import('./projects/meal-diary/MealDiary'), 'MealDiary')
const Habits = page(() => import('./projects/habits/Habits'), 'Habits')
const HabitsImport = page(() => import('./projects/habits/HabitsImport'), 'HabitsImport')
const HabitsVacations = page(() => import('./projects/habits/HabitsVacations'), 'HabitsVacations')
const HabitsHistory = page(() => import('./projects/habits/HabitsHistory'), 'HabitsHistory')
const HabitPage = page(() => import('./projects/habits/HabitPage'), 'HabitPage')
const Events = page(() => import('./projects/events/Events'), 'Events')
const Shows = page(() => import('./projects/events/Shows'), 'Shows')
const EventInterests = page(() => import('./projects/events/Interests'), 'Interests')
const JoinProject = page(() => import('./projects/join/JoinProject'), 'JoinProject')
const Life = page(() => import('./projects/life/Life'), 'Life')
const LifeEditor = page(() => import('./projects/life/LifeEditor'), 'LifeEditor')
const LifeToday = page(() => import('./projects/life/LifeToday'), 'LifeToday')
const LifeImport = page(() => import('./projects/life/LifeImport'), 'LifeImport')
const LifeTimeline = page(() => import('./projects/life/timeline/LifeTimeline'), 'LifeTimeline')
const LifePeriods = page(() => import('./projects/life/periods/LifePeriods'), 'LifePeriods')
const YearPixels = page(() => import('./projects/life/year/YearPixels'), 'YearPixels')
const Insieme = page(() => import('./projects/life/insieme/Insieme'), 'Insieme')
const Learning = page(() => import('./projects/learning/Learning'), 'Learning')
const Money = page(() => import('./projects/money/Money'), 'Money')
const MoneyCategoryPage = page(() => import('./projects/money/MoneyCategoryPage'), 'MoneyCategoryPage')
const MoneyBalances = page(() => import('./projects/money/MoneyBalances'), 'MoneyBalances')
const MoneyRecurring = page(() => import('./projects/money/MoneyRecurring'), 'MoneyRecurring')
const MoneyPayees = page(() => import('./projects/money/MoneyPayees'), 'MoneyPayees')
const MoneySearch = page(() => import('./projects/money/MoneySearch'), 'MoneySearch')
const MoneyCompare = page(() => import('./projects/money/MoneyCompare'), 'MoneyCompare')
const Siti = page(() => import('./projects/siti/Siti'), 'Siti')
const SitiImport = page(() => import('./projects/siti/SitiImport'), 'SitiImport')
const SitePreview = page(() => import('./projects/siti/SitePreview'), 'SitePreview')
const ImportHub = page(() => import('./projects/import/ImportHub'), 'ImportHub')
const Links = page(() => import('./projects/links/Links'), 'Links')
const Strumenti = page(() => import('./projects/strumenti/Strumenti'), 'Strumenti')
const Cucina = page(() => import('./projects/cucina/Cucina'), 'Cucina')
const Calendario = page(() => import('./projects/cucina/Stagione'), 'Calendario')
const Glossario = page(() => import('./projects/cucina/Glossario'), 'Glossario')
const GlossarioEntry = page(() => import('./projects/cucina/GlossarioEntry'), 'GlossarioEntry')
const GlossarioConfronto = page(() => import('./projects/cucina/GlossarioConfronto'), 'GlossarioConfronto')
const Dispensa = page(() => import('./projects/cucina/Dispensa'), 'Dispensa')
const Ingredienti = page(() => import('./projects/cucina/Ingredienti'), 'Ingredienti')
const Ricettario = page(() => import('./projects/cucina/Ricettario'), 'Ricettario')
const Ricetta = page(() => import('./projects/cucina/Ricetta'), 'Ricetta')
const Tecniche = page(() => import('./projects/cucina/Tecniche'), 'Tecniche')
const Manuale = page(() => import('./projects/cucina/Manuale'), 'Manuale')
const SchedaManuale = page(() => import('./projects/cucina/SchedaManuale'), 'SchedaManuale')
const Lezione = page(() => import('./projects/cucina/Tecniche'), 'Lezione')
const Esercizi = page(() => import('./projects/esercizi/Esercizi'), 'Esercizi')
const Esercizio = page(() => import('./projects/esercizi/Esercizio'), 'Esercizio')
const EserciziSets = page(() => import('./projects/esercizi/SetList'), 'SetList')
const EserciziSet = page(() => import('./projects/esercizi/SetPage'), 'SetPage')
const EserciziWorkout = page(() => import('./projects/esercizi/workout/Workout'), 'Workout')
const EserciziRun = page(() => import('./projects/esercizi/workout/RunPage'), 'RunPage')
const EserciziHistory = page(() => import('./projects/esercizi/workout/HistoryPage'), 'HistoryPage')
const Zine = page(() => import('./projects/zine/Zine'), 'Zine')
const LocalTransfer = page(() => import('./projects/local-transfer/LocalTransfer'), 'LocalTransfer')
const Settings = page(() => import('./projects/settings/Settings'), 'Settings')
const Sharing = page(() => import('./projects/sharing/Sharing'), 'Sharing')

// Hash-based routing so deep links work on GitHub Pages without a server.
export default function App() {
  const session = useAuth()
  // Key on the user id, not the session object: token refreshes swap the
  // session identity and would otherwise re-subscribe + full-pull every time.
  const userId = session?.user?.id

  // Run cloud sync app-wide whenever someone is signed in.
  useEffect(() => {
    if (!userId) return
    // One list of engines (lib/engines.ts); returns the stop for all of them.
    return startAllSync()
  }, [userId])

  // events.json, from whatever page the app opens on (projects/events/refresh.ts).
  useEffect(() => {
    let gone = false
    let stop = () => {}
    void import('./projects/events/refresh')
      .then((m) => {
        if (!gone) stop = m.startEventsRefresh()
      })
      .catch(() => {})
    return () => {
      gone = true
      stop()
    }
  }, [])

  return (
    <HashRouter>
      <RememberRoute />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/strumenti" element={<Strumenti />} />
          <Route path="/local-transfer" element={<LocalTransfer />} />
          <Route path="/esercizi" element={<Esercizi />} />
          <Route path="/esercizi/:id" element={<Esercizio />} />
          <Route path="/esercizi/set" element={<EserciziSets />} />
          <Route path="/esercizi/set/:id" element={<EserciziSet />} />
          <Route path="/esercizi/allenamento" element={<EserciziWorkout />} />
          <Route path="/esercizi/allenamento/in-corso" element={<EserciziRun />} />
          <Route path="/esercizi/allenamento/storico" element={<EserciziHistory />} />
          <Route path="/cucina" element={<Cucina />} />
          <Route path="/cucina/glossario" element={<Glossario />} />
          <Route path="/cucina/glossario/confronta" element={<GlossarioConfronto />} />
          <Route path="/cucina/glossario/:id" element={<GlossarioEntry />} />
          <Route path="/cucina/calendario" element={<Calendario />} />
          <Route path="/cucina/dispensa" element={<Dispensa />} />
          <Route path="/cucina/ingredienti" element={<Ingredienti />} />
          <Route path="/cucina/ricettario" element={<Ricettario />} />
          <Route path="/cucina/ricettario/:id" element={<Ricetta />} />
          <Route path="/cucina/manuale" element={<Manuale />} />
          <Route path="/cucina/manuale/:id" element={<SchedaManuale />} />
          <Route path="/cucina/tecniche" element={<Tecniche />} />
          <Route path="/cucina/tecniche/:id" element={<Lezione />} />
          <Route path="/zine" element={<Zine />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/habits/import" element={<HabitsImport />} />
          <Route path="/habits/vacanze" element={<HabitsVacations />} />
          <Route path="/habits/storico" element={<HabitsHistory />} />
          {/* Static /habits/import, /vacanze and /storico rank above this param route (and is listed first). */}
          <Route path="/habits/:id" element={<HabitPage />} />
          <Route path="/meal-diary" element={<MealDiary />} />
          <Route path="/tarocchi" element={<Tarocchi />} />
          <Route path="/heads" element={<Heads />} />
          <Route path="/viaggi" element={<Viaggi />} />
          <Route path="/viaggi/:id" element={<TripPage />} />
          <Route path="/giochi" element={<Giochi />} />
          <Route path="/giochi/spirit-island" element={<SpiritIsland />} />
          <Route path="/spirit-island" element={<Navigate to="/giochi/spirit-island" replace />} />
          <Route path="/links" element={<Links />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/shows" element={<Shows />} />
          <Route path="/events/interests" element={<EventInterests />} />
          <Route path="/learning/*" element={<Learning />} />
          <Route path="/life" element={<Life />} />
          <Route path="/life/oggi" element={<LifeToday />} />
          <Route path="/life/import" element={<LifeImport />} />
          <Route path="/life/edit" element={<LifeEditor />} />
          <Route path="/life/timeline" element={<LifeTimeline />} />
          <Route path="/life/periodi" element={<LifePeriods />} />
          <Route path="/life/anno" element={<YearPixels />} />
          <Route path="/life/insieme" element={<Insieme />} />
          <Route path="/soldi" element={<Money />} />
          <Route path="/soldi/import" element={<ImportRedirect kind="money" />} />
          <Route path="/soldi/categoria/:name" element={<MoneyCategoryPage />} />
          <Route path="/soldi/patrimonio" element={<MoneyBalances />} />
          <Route path="/soldi/patrimonio/import" element={<ImportRedirect kind="balances" />} />
          <Route path="/soldi/transazioni/import" element={<ImportRedirect kind="transactions" />} />
          <Route path="/soldi/ricorrenti" element={<MoneyRecurring />} />
          <Route path="/soldi/beneficiari" element={<MoneyPayees />} />
          <Route path="/soldi/confronta" element={<MoneyCompare />} />
          <Route path="/soldi/cerca" element={<MoneySearch />} />
          <Route path="/siti" element={<Siti />} />
          <Route path="/siti/import" element={<SitiImport />} />
          <Route path="/siti/:id/anteprima" element={<SitePreview />} />
          <Route path="/import" element={<ImportHub />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/sharing" element={<Sharing />} />
          <Route path="/join/p/:token" element={<JoinProject />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

/** Keeps the current route for the next launch (lib/lastRoute.ts). */
function RememberRoute() {
  const { pathname, search } = useLocation()
  useEffect(() => rememberRoute(pathname + search), [pathname, search])
  return null
}
