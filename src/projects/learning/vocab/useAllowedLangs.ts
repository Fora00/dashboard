import { useMemo } from 'react'
import { useCourseAccess } from '../../../lib/learningAccess'
import { visibleLangs } from '../engine/access'
import type { Lang } from './types'

/**
 * The Vocabolario languages the current viewer may see: all four signed out and for the owner, a guest only those
 * of her granted language courses (engine/access.ts visibleLangs). Empty while access is unknown.
 * Own small module so the Learning home row does not pull in the lazy VocabPage chunk.
 */
export function useAllowedLangs(): Lang[] {
  const access = useCourseAccess()
  return useMemo(() => visibleLangs(access), [access])
}
