// Types and class helpers shared by the Sharing page and its subcomponents.

export interface Guest {
  email: string
  // project_members rows (project ids).
  memberships: string[]
  // learning_course_grants: the Learning courses (and 'vocabolario') she may use.
  courses: string[]
}

/** A Learning per-course invite link (learning_invites). */
export interface LearningInvite {
  id: string
  token: string
  courses: string[]
}

// Card look without Card's padding, for divided row lists.
export const listBox =
  'divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/50'
