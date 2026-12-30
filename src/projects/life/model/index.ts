// Pure logic for the Life project (spec: docs/HANDOFF-life.md). No React, no
// Dexie: validation/normalization of the imported week, the import-preview
// diff, week/day keys, the Things URL, the Markdown export and the import
// link codec. Mutations live in src/lib/lifeSync.ts.
//
// One file per concern; this barrel is the public API (import from
// './model' / '../life/model'). Relative imports inside carry `.ts` so
// scripts/life-link.ts runs under native Node without a resolver hook.

export { LIFE_CAPS, THINGS_WHEN_KEYWORDS } from './constants.ts'
export {
  buildMonthReport,
  buildMonthMarkdown,
  addMonths,
  monthOf,
  monthRange,
  type MonthReport,
  type MonthHabit,
  type MonthHabitWeek,
} from './month.ts'
export {
  toLifeHabit,
  habitTag,
  isoWeek,
  isoWeekLabel,
  mondaysOf,
  type LifeHabit,
  type HabitExperiment,
} from './habits.ts'
export { weekExportFileName, monthExportFileName } from './exportFiles.ts'
export { monthProposals, proposalsMarkdown, VERDICT_IT, type MonthProposal } from './monthProposals.ts'
export { dayKey, isDateKey, parseDayKey, isMondayKey, addDays, weekKey, weekDays, daysBetween } from './dates.ts'
export { parseWeekJson, parseChoresJson, validatePlan, type ParseResult } from './validate.ts'
export { SCREEN_IDS, SCREEN_QUESTIONS } from './screenTime.ts'
export { MAX_APPS, MAX_APP_ROWS, missingApps, parseApps, serializeApps, type AppUsage } from '../../../lib/appUsage.ts'
export { derivedCheckinId, withCheckinIds } from './checkinIds.ts'
export { entryId, isEnergy, validateAnswer } from './entries.ts'
export { summarizeWeek, nextCheckin, type PlaybookSummary, type CheckinStatus, type WeekSummary } from './summary.ts'
export { ATTENTION_KEYS, isAttentionKey, weekEngines } from './attention.ts'
export {
  ATTENTION_COLOR,
  ATTENTION_SHORT,
  attentionBars,
  attentionLabel,
  attentionLine,
  attentionSegments,
  engineExportLines,
  weekAttention,
  type AttentionBar,
  type AttentionSegment,
  type WeekAttention,
} from './attentionView.ts'
export {
  engineHistoryByWeek,
  engineHistoryWire,
  healthWeeks,
  historyShares,
  isoWeekMonday,
  mondayIsoWeek,
  normalizeEngineWeek,
  parseEngineHistoryJson,
  planEngineHistoryImport,
  talkWeeks,
  validateEngineHistory,
  type EngineHistory,
  type EngineHistoryPlan,
  type EngineHistoryResult,
  type EngineHistoryWeek,
} from './engineHistory.ts'
export { diffPlans, type ListDiff, type PlanDiff } from './diff.ts'
export { pastTrackers, type PastTracker } from './pastTrackers.ts'
export {
  thingsItems,
  buildThingsUrl,
  isIosLike,
  canReturnFromThings,
  lifeReturnUrl,
  type ThingsTodo,
  type ThingsUrlOptions,
} from './things.ts'
export { buildExportMarkdown } from './export.ts'
export {
  dayFocusId,
  parseFocusLines,
  freeSlots,
  freeLateSlots,
  freeUrgentSlots,
  focusStreaks,
  openYesterday,
  isLateSlot,
  isUrgentSlot,
  LATE_FIRST_SLOT,
  splitLate,
  splitUrgent,
  URGENT_FIRST_SLOT,
} from './dayFocus.ts'
export { isNote, openNotes, notesMarkdown } from './notes.ts'
export { summarizeUpgrades, upgradesForExport, isUpgrade, type UpgradeSummary } from './upgrades.ts'
export {
  choreEntryId,
  choreRef,
  choresByWeek,
  isChore,
  planChoreImport,
  sortChores,
  cancelChoreValue,
  cancelledLast,
  isCancelled,
  summarizeChores,
  visibleChores,
  toggleChoreValue,
  type ChoreImportPlan,
  type ChoresSummary,
} from './chores.ts'
export { fenceFor, extractJsonFence } from './fence.ts'
export { summarizeSavedEvents, type SavedEventsNextWeek } from './events.ts'
export { summarizeMealsWeek, type MealsWeek, type MealsDay } from './meals.ts'
export {
  summarizeLearningWeek,
  describeLearningActivity,
  type LearningWeek,
  type LearningCourseWeek,
} from './learning.ts'
export { encodeImportLink, decodeImportParam } from './importLink.ts'
export { encodeDayFocusLink, parseDayFocusJson, decodeDayFocusParam, type DayFocusPlan } from './dayFocusLink.ts'
export {
  ENGINES,
  ICEBERG_LAYERS,
  ENGINE_SCORE_MIN,
  ENGINE_SCORE_MAX,
  TREND_ARROW,
  buildEnginesMarkdown,
  emptyEngine,
  engineId,
  engineLabel,
  engineTrend,
  hasIceberg,
  icebergCounts,
  isEngineKey,
  isEngineScore,
  isMonthKey,
  habitsByEngine,
  normalizeIceberg,
  planLead,
  stepScore,
  type EngineHabit,
  type EngineKey,
  type EngineRow,
  type IcebergInput,
  type IcebergLayer,
  type Trend,
} from './engines.ts'
