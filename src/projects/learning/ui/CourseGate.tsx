import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState } from '../../../components/EmptyState'
import { useCourseAccess } from '../../../lib/learningAccess'
import { canSee } from '../engine/access'
import { AccessPending } from './AccessPending'

/**
 * Renders a course's pages (or Vocabolario) only for a viewer who may see it: everyone signed out and the owner, a
 * guest only for her granted courses (engine/access.ts). `courseId` defaults to the `:courseId` route param.
 */
export function CourseGate({ courseId, children }: { courseId?: string; children: ReactNode }) {
  const params = useParams()
  const id = courseId ?? params.courseId ?? ''
  const access = useCourseAccess()
  if (!access) return <AccessPending />
  if (!canSee(access, id))
    return (
      <div>
        <EmptyState emoji="🔒" title="Questo corso non è condiviso con te" />
        <Link
          to="/learning"
          className="mt-4 inline-flex min-h-11 items-center text-sm text-slate-500 dark:text-slate-400 underline"
        >
          ← Learning
        </Link>
      </div>
    )
  return children
}
