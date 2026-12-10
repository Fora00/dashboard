import { useState } from 'react'
import { readJSON, writeJSON } from '../../../lib/safeStorage'
import { parseDayKey } from '../model'
import { useToday } from '../../../lib/useToday'

// --- Collapsible sections (per-device UI preference, guarded localStorage) --
// Every section starts open except Rules and Playbook (folded, LF2). The
// Sunday check is special: its default depends on the day (open on Sunday) and
// on the answers (open while partly answered), so only an explicit choice made
// THIS week (sundayWeek matches the current week key) overrides that default —
// next week it falls back to the default again. Read-only history
// pages never read or write this: they always render fully expanded (see
// CollapsibleSection's readOnly branch).

const SECTIONS_KEY = 'dashboard:life-sections'

export type SectionId =
  | 'playbook'
  | 'focus'
  | 'trackers'
  | 'recap'
  | 'rules'
  | 'checkins'
  | 'things'
  | 'food'
  | 'learning'
  | 'upgrades'
  | 'notes'
  | 'screen'
  | 'export'

interface SectionsState {
  playbook: boolean
  focus: boolean
  trackers: boolean
  recap: boolean
  rules: boolean
  checkins: boolean
  things: boolean
  food: boolean
  learning: boolean
  upgrades: boolean
  notes: boolean
  screen: boolean
  export: boolean
  sundayWeek: string | null
  sundayOpen: boolean
}

/** Stored before LF2 (no `v`): its playbook/rules choices are dropped once, so both start folded. */
const SECTIONS_VERSION = 2

const DEFAULT_SECTIONS: SectionsState = {
  playbook: false,
  focus: true,
  trackers: true,
  recap: true,
  rules: false,
  checkins: true,
  things: true,
  food: true,
  learning: true,
  upgrades: true,
  notes: true,
  screen: true,
  export: true,
  sundayWeek: null,
  sundayOpen: false,
}

function isBool(v: unknown): v is boolean {
  return typeof v === 'boolean'
}

export function sanitizeSections(raw: unknown): SectionsState {
  if (typeof raw !== 'object' || raw === null) return DEFAULT_SECTIONS
  const r = raw as Record<string, unknown>
  const current = r.v === SECTIONS_VERSION
  return {
    playbook: current && isBool(r.playbook) ? r.playbook : DEFAULT_SECTIONS.playbook,
    focus: isBool(r.focus) ? r.focus : DEFAULT_SECTIONS.focus,
    trackers: isBool(r.trackers) ? r.trackers : DEFAULT_SECTIONS.trackers,
    recap: isBool(r.recap) ? r.recap : DEFAULT_SECTIONS.recap,
    rules: current && isBool(r.rules) ? r.rules : DEFAULT_SECTIONS.rules,
    checkins: isBool(r.checkins) ? r.checkins : DEFAULT_SECTIONS.checkins,
    things: isBool(r.things) ? r.things : DEFAULT_SECTIONS.things,
    food: isBool(r.food) ? r.food : DEFAULT_SECTIONS.food,
    learning: isBool(r.learning) ? r.learning : DEFAULT_SECTIONS.learning,
    upgrades: isBool(r.upgrades) ? r.upgrades : DEFAULT_SECTIONS.upgrades,
    notes: isBool(r.notes) ? r.notes : DEFAULT_SECTIONS.notes,
    screen: isBool(r.screen) ? r.screen : DEFAULT_SECTIONS.screen,
    export: isBool(r.export) ? r.export : DEFAULT_SECTIONS.export,
    sundayWeek: typeof r.sundayWeek === 'string' ? r.sundayWeek : null,
    sundayOpen: isBool(r.sundayOpen) ? r.sundayOpen : DEFAULT_SECTIONS.sundayOpen,
  }
}

function store(s: SectionsState) {
  writeJSON(SECTIONS_KEY, { ...s, v: SECTIONS_VERSION })
}

/** The Sunday check's default: open on Sunday (dow 0), and any day while it is
 *  partly answered (some answers, not all). Pure. */
export function sundayDefaultOpen(dow: number, answered: number, questions: number): boolean {
  return dow === 0 || (answered > 0 && answered < questions)
}

/** Section open/closed state for the week screen. Storage access goes through
 * safeStorage (a blocked or malformed store behaves like an empty one).
 * `sunday` = answered / questions of the week's Sunday check. */
export function useSections(week: string, readOnly: boolean, sunday: { answered: number; questions: number }) {
  // Read-only history never persists or reads localStorage.
  const [sections, setSections] = useState<SectionsState>(() =>
    readOnly ? DEFAULT_SECTIONS : readJSON(SECTIONS_KEY, sanitizeSections, DEFAULT_SECTIONS),
  )

  function toggleSection(id: SectionId) {
    setSections((s) => {
      const next = { ...s, [id]: !s[id] }
      if (!readOnly) store(next)
      return next
    })
  }

  const dow = parseDayKey(useToday()).getDay()
  const byDefault = sundayDefaultOpen(dow, sunday.answered, sunday.questions)
  // Only an explicit choice made THIS week overrides the default.
  const sundayOpen = readOnly ? true : sections.sundayWeek === week ? sections.sundayOpen : byDefault

  function toggleSunday() {
    setSections((s) => {
      const currentOpen = s.sundayWeek === week ? s.sundayOpen : byDefault
      const next = { ...s, sundayWeek: week, sundayOpen: !currentOpen }
      store(next)
      return next
    })
  }

  return { sections, sundayOpen, toggleSection, toggleSunday }
}
