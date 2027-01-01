import { projectLinks } from '../../lib/projectLinks'
import { isInvitable, projects } from '../../lib/projects'

// What a guest can be given (project_members); isInvitable() mirrors public.shareable_projects in SQL.
export const shareable = projects.filter(isInvitable)

// Everything with a link to hand out. Learning has its own per-course links (LearningInvites.tsx).
export const LEARNING_ID = 'learning'
export const linkable = projects.filter((p) => p.id !== LEARNING_ID && projectLinks(p).length > 0)
