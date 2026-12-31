import { expect, it } from 'vitest'
import type { LearningCourseWeek } from './index'
import { buildExportMarkdown } from './index'

const plan = {
  version: 1 as const,
  week: '2026-10-19',
  focus: [],
  rules: [],
  tasks: [],
  trackers: [],
  sundayCheck: [],
  checkins: [],
}
const lab: LearningCourseWeek = {
  courseId: 'lab',
  title: 'Lab',
  emoji: '🎓',
  noProgress: false,
  percent: 20,
  done: 1,
  total: 5,
  quiz: 1,
  quizCorrect: 1,
  cards: 0,
  practice: 0,
  reviews: 2,
  days: ['2026-10-20'],
  next: { moduleId: 'm1', title: 'Module m1', percent: 50 },
}
const none = { percent: null, done: null, total: null, next: null }

it.each([
  [
    'progress',
    lab,
    '🎓 Lab: 20% overall (1/5) · this week: 1 quiz (1 right) · 2 reviewed on 1 day\n  - next: Module m1 (50%)',
  ],
  [
    'content not here',
    { ...lab, ...none },
    '🎓 Lab: progress not available (course not on this device) · this week: 1 quiz',
  ],
  ['no progress to show', { ...lab, ...none, noProgress: true }, '🎓 Lab: this week: 1 quiz'],
])('Learning goes into the week export: %s', (_, course, line) => {
  const learning = { courses: [course], active: true }
  const events = { events: [], favouriteCategories: [] }
  expect(buildExportMarkdown(plan, [], undefined, [], events, learning)).toContain(`## Learning\n\n- ${line}`)
})

it('old callers without Learning still work', () => {
  expect(buildExportMarkdown(plan, [])).not.toContain('## Learning')
})
