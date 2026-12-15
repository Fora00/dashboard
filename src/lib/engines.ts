import type { CloudSync } from './cloudSync'
import { sync as boardgameIdeas } from './boardgameIdeasSync'
import { sync as bookIdeas } from './bookIdeasSync'
import { sync as climbing } from './climbSync'
import { sync as customEvents } from './customEventsSync'
import { sync as cucinaNotes } from './cucinaNotesSync'
import { sync as eventInterest } from './eventInterestSync'
import { sync as eventInterestProfile } from './eventInterestProfileSync'
import { sync as eventMarks } from './eventMarksSync'
import { sync as giftIdeas } from './giftIdeasSync'
import { sync as places } from './placesSync'
import { sync as climbWishlist } from './climbWishlistSync'
import { sync as tarocchi } from './tarocchiSync'
import { sync as habits } from './habitSync'
import { startLearningSync, sync as learning } from './learningSync'
import { sync as life } from './lifeSync'
import { sync as links } from './linksSync'
import { sync as mealDiary } from './mealDiarySync'
import { sync as money } from './moneySync'
import { sync as projectPrefs } from './projectPrefsSync'
import { sync as shop } from './shopSync'
import { sync as siti } from './sitiSync'
import { sync as todo } from './todoSync'
import { startTransferSync, transferStatus } from './transferSync'
import { sync as trips } from './tripsSync'

// C4: THE list of sync engines. Every other list derives from it: the app-wide
// start (App.tsx), sync health and the Settings data view (syncHealth.ts), the
// sync switch's project -> engines map (enginesFor, switchableProjectIds), the
// private-data removal (privateData.ts), backup restore (backup.ts) and the
// sync kick after an invite (projectInvites.ts). A new synced project adds ONE
// line here (docs/NEW_PROJECT.md); engines.test.ts checks it against the
// registry and the delete_my_cloud_copy RPC.
//
// Import direction: this file imports the *Sync.ts wrappers; it must never be
// imported by them (directly or through a module they import), or the graph
// gets a cycle. syncSwitch.ts stays independent of it (pure, tested alone).

/** Whose cloud rows an engine's tables hold, when they are private:
 *  'owner' = owner-only tables (gated by is_owner()); 'user' = each user's own
 *  rows (Learning, per user since L23). Omitted = shared with guests
 *  (project_members / shop_area_members) or not private (project_prefs).
 *  Private engines' tables are what "remove private data from this device"
 *  clears (privateData.ts); the same split is the scope of the "Elimina dal
 *  cloud" RPC (delete_my_cloud_copy, mirrored by syncSwitch.cloudDeleteAllowed). */
export type PrivateScope = 'owner' | 'user'

export interface SyncEngine {
  /** Shown in the sync health strip and the Settings data view. */
  label: string
  /** Where tapping a problem goes. */
  path: string
  sync: CloudSync
  privateScope?: PrivateScope
  /** Custom start (defaults to sync.start). Returns a stop function. */
  start?: () => () => void
}

/** Every cloudSync engine, in start order (project_prefs last, as before C4:
 *  the other engines wait on its pull through the sync switch anyway). */
export const engines: readonly SyncEngine[] = [
  { label: 'Shop list', path: '/shop-list', sync: shop },
  { label: 'To-do', path: '/todo', sync: todo },
  { label: 'Climbing', path: '/climbing', sync: climbing },
  { label: 'Habits', path: '/habits', sync: habits },
  { label: 'Book ideas', path: '/book-ideas', sync: bookIdeas },
  { label: 'Boardgame ideas', path: '/boardgame-ideas', sync: boardgameIdeas },
  { label: 'Links', path: '/links', sync: links },
  { label: 'Life', path: '/life', sync: life, privateScope: 'owner' },
  { label: 'Learning', path: '/learning', sync: learning, privateScope: 'user', start: startLearningSync },
  { label: 'Meal diary', path: '/meal-diary', sync: mealDiary, privateScope: 'owner' },
  { label: 'Soldi', path: '/soldi', sync: money, privateScope: 'owner' },
  { label: 'Siti', path: '/siti', sync: siti, privateScope: 'owner' },
  { label: 'Idee regalo', path: '/gift-ideas', sync: giftIdeas, privateScope: 'owner' },
  { label: 'Posti da provare', path: '/places', sync: places },
  { label: 'Vie da fare', path: '/climb-wishlist', sync: climbWishlist, privateScope: 'owner' },
  { label: 'Tarocchi', path: '/tarocchi', sync: tarocchi, privateScope: 'owner' },
  { label: 'Trips', path: '/trips', sync: trips },
  { label: 'Events', path: '/events', sync: customEvents, privateScope: 'owner' },
  { label: 'Events', path: '/events', sync: eventMarks, privateScope: 'owner' },
  { label: 'Event interests', path: '/events', sync: eventInterest, privateScope: 'owner' },
  { label: 'Interest profile', path: '/events/interests', sync: eventInterestProfile, privateScope: 'owner' },
  { label: 'Note di Cucina', path: '/cucina/glossario', sync: cucinaNotes, privateScope: 'owner' },
  { label: 'Home layout', path: '/settings', sync: projectPrefs },
]

/** Background syncs that are not cloudSync engines (no outbox, no switch):
 *  started with the engines, never in the switch lists. */
const extraStarters: readonly (() => () => void)[] = [
  // Local Transfer: uploads files queued offline (Supabase Storage).
  startTransferSync,
]

/** What the sync health strip watches: a label, where a tap goes, and a
 *  status in cloudSync's shape. */
export interface HealthSource {
  label: string
  path: string
  sync: Pick<CloudSync, 'getStatus' | 'subscribe'>
}

/** Every engine plus the extra syncs that report a status (D5: Local
 *  Transfer's Storage uploads and removals). Health only: retry/discard and
 *  the sync switch stay with `engines`. */
export const healthSources: readonly HealthSource[] = [
  ...engines,
  { label: 'Local Transfer', path: '/local-transfer', sync: transferStatus },
]

/** Start every engine and extra starter (call while a session exists).
 *  Returns one stop function for all of them. */
export function startAllSync(): () => void {
  const stops = [...engines.map((e) => (e.start ?? e.sync.start)()), ...extraStarters.map((start) => start())]
  return () => {
    for (const stop of stops) stop()
  }
}

/** Every engine of one project (the sync switch's unit: one choice per
 *  project id, e.g. the four 'events' engines). projectPrefs (always on) is
 *  never listed. */
export function enginesFor(projectId: string): CloudSync[] {
  const out: CloudSync[] = []
  for (const e of engines) {
    if (e.sync.projectId === projectId && !e.sync.alwaysOn && !out.includes(e.sync)) out.push(e.sync)
  }
  return out
}

/** Project ids that have a switchable sync engine, in engines order. */
export function switchableProjectIds(): string[] {
  const out: string[] = []
  for (const e of engines) {
    if (!e.sync.alwaysOn && !out.includes(e.sync.projectId)) out.push(e.sync.projectId)
  }
  return out
}
