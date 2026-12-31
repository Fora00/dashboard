// Pure helpers for the events page (project 12). No React, no Dexie.
//
// One file per concern; this barrel is the public API (import from './model').
// - taxonomy.ts: categories, areas, rings (ids/labels: ../shared/vocabulary.ts)
// - load.ts: fetching events.json, safe scraped URLs
// - dates.ts: one event's days and times, labels, "new since last visit"
// - dayGroups.ts: day / week / series / Saved groupings of the list
// - things.ts: an event as a Things to-do

export {
  AREAS,
  CATEGORIES,
  DEFAULT_CATEGORIES,
  areaLabel,
  areaOf,
  areaRank,
  categoryLabel,
  categoryOf,
  inCategory,
  isKidsEvent,
  isSpot,
  ringRank,
} from './taxonomy.ts'
export {
  fetchEventsFile,
  isValidEvent,
  readEventsText,
  safeHttpUrl,
  withCurrentTags,
  type FetchOutcome,
} from './load.ts'
export {
  TZ,
  cadenceLabel,
  dayLabel,
  formatInDay,
  formatRange,
  happensBetween,
  hasTime,
  isLongRunning,
  isNew,
  isOngoingNow,
  isOver,
  isSparseSeries,
  listingDay,
  localDay,
  nextDateLabel,
  nextRealDate,
  nextSeriesDay,
  realDates,
  relativeTime,
  romeDate,
  shortDay,
  startedRank,
  weekStart,
  whenText,
} from './dates.ts'
export {
  compareInDay,
  groupByDay,
  groupByWeek,
  isFlatGroup,
  isoWeekNumber,
  savedGroups,
  seriesGroups,
  weekLabel,
  type DayGroup,
  type WeekGroup,
} from './dayGroups.ts'
export { buildThingsAddUrl } from './things.ts'
