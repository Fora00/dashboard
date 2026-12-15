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
const BoardgameIdeas = page(() => import('./projects/boardgame-ideas/BoardgameIdeas'), 'BoardgameIdeas')
const BookIdeas = page(() => import('./projects/book-ideas/BookIdeas'), 'BookIdeas')
const GiftIdeas = page(() => import('./projects/gift-ideas/GiftIdeas'), 'GiftIdeas')
const Places = page(() => import('./projects/places/Places'), 'Places')
const ClimbWishlist = page(() => import('./projects/climb-wishlist/ClimbWishlist'), 'ClimbWishlist')
const Tarocchi = page(() => import('./projects/tarocchi/Tarocchi'), 'Tarocchi')
const Climbing = page(() => import('./projects/climbing/Climbing'), 'Climbing')
const MealDiary = page(() => import('./projects/meal-diary/MealDiary'), 'MealDiary')
const Habits = page(() => import('./projects/habits/Habits'), 'Habits')
const HabitsImport = page(() => import('./projects/habits/HabitsImport'), 'HabitsImport')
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
const YearPixels = page(() => import('./projects/life/year/YearPixels'), 'YearPixels')
const Insieme = page(() => import('./projects/life/insieme/Insieme'), 'Insieme')
const Learning = page(() => import('./projects/learning/Learning'), 'Learning')
const Money = page(() => import('./projects/money/Money'), 'Money')
const MoneyImport = page(() => import('./projects/money/MoneyImport'), 'MoneyImport')
const MoneyCategoryPage = page(() => import('./projects/money/MoneyCategoryPage'), 'MoneyCategoryPage')
const MoneyBalances = page(() => import('./projects/money/MoneyBalances'), 'MoneyBalances')
const MoneyBalancesImport = page(() => import('./projects/money/MoneyBalancesImport'), 'MoneyBalancesImport')
const MoneyTxImport = page(() => import('./projects/money/MoneyTxImport'), 'MoneyTxImport')
const MoneyRecurring = page(() => import('./projects/money/MoneyRecurring'), 'MoneyRecurring')
const MoneyPayees = page(() => import('./projects/money/MoneyPayees'), 'MoneyPayees')
const MoneySearch = page(() => import('./projects/money/MoneySearch'), 'MoneySearch')
const Siti = page(() => import('./projects/siti/Siti'), 'Siti')
const SitiImport = page(() => import('./projects/siti/SitiImport'), 'SitiImport')
const SitePreview = page(() => import('./projects/siti/SitePreview'), 'SitePreview')
const ImportHub = page(() => import('./projects/import/ImportHub'), 'ImportHub')
const Links = page(() => import('./projects/links/Links'), 'Links')
const Strumenti = page(() => import('./projects/strumenti/Strumenti'), 'Strumenti')
const Cucina = page(() => import('./projects/cucina/Cucina'), 'Cucina')
const Glossario = page(() => import('./projects/cucina/Glossario'), 'Glossario')
const GlossarioEntry = page(() => import('./projects/cucina/Glossario'), 'GlossarioEntry')
const GlossarioConfronto = page(() => import('./projects/cucina/Glossario'), 'GlossarioConfronto')
const Tecniche = page(() => import('./projects/cucina/Tecniche'), 'Tecniche')
const Lezione = page(() => import('./projects/cucina/Tecniche'), 'Lezione')
const Zine = page(() => import('./projects/zine/Zine'), 'Zine')
const LocalTransfer = page(() => import('./projects/local-transfer/LocalTransfer'), 'LocalTransfer')
const Settings = page(() => import('./projects/settings/Settings'), 'Settings')
const Todo = page(() => import('./projects/todo/Todo'), 'Todo')
const Trips = page(() => import('./projects/trips/Trips'), 'Trips')
const Sharing = page(() => import('./projects/sharing/Sharing'), 'Sharing')
const JoinArea = page(() => import('./projects/shop-list/JoinArea'), 'JoinArea')
const ShopList = page(() => import('./projects/shop-list/ShopList'), 'ShopList')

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

  return (
    <HashRouter>
      <RememberRoute />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/strumenti" element={<Strumenti />} />
          <Route path="/local-transfer" element={<LocalTransfer />} />
          <Route path="/cucina" element={<Cucina />} />
          <Route path="/cucina/glossario" element={<Glossario />} />
          <Route path="/cucina/glossario/confronta" element={<GlossarioConfronto />} />
          <Route path="/cucina/glossario/:id" element={<GlossarioEntry />} />
          <Route path="/cucina/tecniche" element={<Tecniche />} />
          <Route path="/cucina/tecniche/:id" element={<Lezione />} />
          <Route path="/zine" element={<Zine />} />
          <Route path="/shop-list" element={<ShopList />} />
          <Route path="/todo" element={<Todo />} />
          <Route path="/climbing" element={<Climbing />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/habits/import" element={<HabitsImport />} />
          {/* Static /habits/import ranks above this param route (and is listed first). */}
          <Route path="/habits/:id" element={<HabitPage />} />
          <Route path="/meal-diary" element={<MealDiary />} />
          <Route path="/book-ideas" element={<BookIdeas />} />
          <Route path="/gift-ideas" element={<GiftIdeas />} />
          <Route path="/places" element={<Places />} />
          <Route path="/climb-wishlist" element={<ClimbWishlist />} />
          <Route path="/tarocchi" element={<Tarocchi />} />
          <Route path="/boardgame-ideas" element={<BoardgameIdeas />} />
          <Route path="/links" element={<Links />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/shows" element={<Shows />} />
          <Route path="/events/interests" element={<EventInterests />} />
          <Route path="/learning/*" element={<Learning />} />
          <Route path="/life" element={<Life />} />
          <Route path="/life/oggi" element={<LifeToday />} />
          <Route path="/life/import" element={<LifeImport />} />
          <Route path="/life/edit" element={<LifeEditor />} />
          <Route path="/life/timeline" element={<LifeTimeline />} />
          <Route path="/life/anno" element={<YearPixels />} />
          <Route path="/life/insieme" element={<Insieme />} />
          <Route path="/soldi" element={<Money />} />
          <Route path="/soldi/import" element={<MoneyImport />} />
          <Route path="/soldi/categoria/:name" element={<MoneyCategoryPage />} />
          <Route path="/soldi/patrimonio" element={<MoneyBalances />} />
          <Route path="/soldi/patrimonio/import" element={<MoneyBalancesImport />} />
          <Route path="/soldi/transazioni/import" element={<MoneyTxImport />} />
          <Route path="/soldi/ricorrenti" element={<MoneyRecurring />} />
          <Route path="/soldi/beneficiari" element={<MoneyPayees />} />
          <Route path="/soldi/cerca" element={<MoneySearch />} />
          <Route path="/siti" element={<Siti />} />
          <Route path="/siti/import" element={<SitiImport />} />
          <Route path="/siti/:id/anteprima" element={<SitePreview />} />
          <Route path="/import" element={<ImportHub />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/sharing" element={<Sharing />} />
          <Route path="/join/:token" element={<JoinArea />} />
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
