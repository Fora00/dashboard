// The Learning home: Oggi (continue + Ripasso), search across courses, then every course by area (UR1: one tap each).
import { useState } from 'react'
import { EmptyState } from '../../../components/EmptyState'
import { FOCUS_RING_FIELD } from '../../../components/focus'
import { PageHeader } from '../../../components/PageHeader'
import { sync } from '../../../lib/learningSync'
import { courseMetas } from '../courses/registry'
import { CourseList } from './CourseRows'
import { OfflineDownload } from './OfflineDownload'
import { SearchResults } from './SearchResults'
import { TodayBlock } from './TodayBlock'
import { useLoadCourses } from './useLoadCourses'
import { useVisibleCourses } from './useVisibleCourses'
import { CourseLoading } from '../ui/CourseLoading'

export function HomePage() {
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  // A guest sees only her granted courses (engine/access.ts); signed out and the owner see them all.
  const { access, metas, vocab } = useVisibleCourses()
  const ready = useLoadCourses(
    metas.map((m) => m.id),
    searching,
  )
  return (
    <div>
      <PageHeader sync={sync} emoji="🎓" title="Learning" />
      {!access ? (
        <CourseLoading />
      ) : courseMetas.length === 0 ? (
        <EmptyState emoji="🎓" title="Nessun corso" />
      ) : metas.length === 0 && !vocab ? (
        <EmptyState
          emoji="🔒"
          title="Nessun corso condiviso con te"
          hint="Chiedi un link d'invito: i corsi condivisi compaiono qui."
        />
      ) : (
        <div className="flex flex-col gap-5">
          <TodayBlock />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca in tutti i corsi"
            aria-label="Cerca in tutti i corsi"
            className={`min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-800 ${FOCUS_RING_FIELD}`}
          />
          {searching ? <SearchResults query={query} ready={ready} /> : <CourseList />}
        </div>
      )}
      <div className="mt-8">
        <OfflineDownload settled={ready >= metas.length} />
      </div>
    </div>
  )
}
