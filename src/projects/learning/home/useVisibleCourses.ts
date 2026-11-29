import { useMemo } from 'react'
import { useCourseAccess } from '../../../lib/learningAccess'
import { canSee, type CourseAccess } from '../engine/access'
import { courseMetas, type CourseMeta } from '../courses/registry'
import { VOCAB_COURSE_ID } from '../vocab/progress'

export interface VisibleCourses {
  /** undefined while the viewer's access is unknown (lists then show nothing yet). */
  access: CourseAccess | undefined
  /** The courses this viewer sees, registry order (all of them signed out and for the owner). */
  metas: CourseMeta[]
  /** Whether Vocabolario is visible (granted as its own item). */
  vocab: boolean
}

/** The Learning home lists (areas, an area's rows, search, offline download) filtered by the viewer's grants. */
export function useVisibleCourses(): VisibleCourses {
  const access = useCourseAccess()
  return useMemo(
    () => ({
      access,
      metas: courseMetas.filter((m) => canSee(access, m.id)),
      vocab: canSee(access, VOCAB_COURSE_ID),
    }),
    [access],
  )
}
