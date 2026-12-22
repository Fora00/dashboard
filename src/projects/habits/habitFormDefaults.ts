import type {
  Habit,
  HabitAppLimit,
  HabitDirection,
  HabitGraceScope,
  HabitKind,
  HabitLevelTarget,
  HabitMeasure,
  HabitMoneyLimit,
  HabitSocial,
  HabitSport,
  HabitVerdict,
} from '../../lib/db'
import type { EngineKey } from '../../lib/lifeEngines'
import { shiftDayKey } from './habitStats'
import { CHAT_REACH_PIENO, cleanLevelTarget } from '../../lib/habitCaps'
import { countUnit, habitLevelKind, type HabitLevelKind } from './habitLevels'

/** Everything the habit form edits, as plain strings and numbers. */
export interface HabitFormValues {
  name: string
  emoji: string
  why: string
  direction: HabitDirection
  perDay: number
  grace: number
  graceScope: HabitGraceScope
  social: HabitSocial | undefined
  anchor: string
  normal: string
  floor: string
  /** Minimo and Pieno as typed (HB1): the quantity ("10", "1,5") and its unit ("pagine"). Blank value = no measure. */
  minimoValue: string
  minimoUnit: string
  pienoValue: string
  pienoUnit: string
  /** HB1c: the Minimo of a multi-tap habit in taps a day (1..perDay-1) and of a weekly habit in done days a
   *  week (1..target-1); 0 = not set. Only the one(s) that fit the habit's kind are saved (withLevels): a
   *  multi-tap weekly habit (HB1d, 'taps-week') saves both. */
  minimoTaps: number
  minimoDays: number
  /** How a "don't" habit's limit is counted (extension 2026-12-02): slips a day or a week (the limit is
   *  `grace`), or a quantity (the Minimo fields). Only read when direction is 'avoid' and no measure. */
  avoidLimit: AvoidLimit
  /** Meal-diary habits: the Minimo in entries a day (1..measureMealMin-1); 0 = not set. */
  minimoMeal: number
  /** Money habits: the Minimo, % over the pro-rated budget still held (5 / 10 / 20); 0 = not set. */
  minimoPct: number
  /** Filled from the typed fields on submit (withLevels); what addHabit/updateHabit store. */
  minimo?: HabitLevelTarget | undefined
  pieno?: HabitLevelTarget | undefined
  target: number
  kind: HabitKind
  cycleStart: string
  cycleEnd: string
  verdict: HabitVerdict | undefined
  /** The Life Engine this habit feeds; undefined = untagged. */
  engine: EngineKey | undefined
  /** How the habit is checked: undefined = by hand; 'app-limits' = against the Sunday apps answer;
   *  'money' = against the Soldi monthly totals; 'meal-diary' = ticked by the meal diary (a habit to do). */
  measure: HabitMeasure | undefined
  /** Daily minutes per app (measure 'app-limits'); blank rows are dropped on save. */
  measureLimits: HabitAppLimit[]
  /** Spending categories and monthly limits in cents (measure 'money'; null = the Soldi budget); blank rows dropped. */
  measureMoney: HabitMoneyLimit[]
  /** Pieno of a count-based measure, a count a day: entries in the meal diary (measure 'meal-diary') or people
   *  reached in the chats (measure 'chat-reach', default 4), 1-10. */
  measureMealMin: number
  /** HB-AUTO2: the sport of a 'sessions' habit (Notion: Arrampicata / Corsa). */
  measureSport: HabitSport
  /** HB-AUTO B2: "Nota (perché)" of an edit, kept with the change in the habit's history; never a habit field. */
  changeNote?: string
}

export const CYCLE_DAYS = 28

export type AvoidLimit = 'day' | 'week' | 'amount'

/** The Minimo choices of a money habit, in % over the pro-rated budget (owner 2026-12-02). */
export const MONEY_PCT_CHOICES = [5, 10, 20] as const
/** The Minimo choices of an app-limits habit, in extensions a week (its grace). */
export const APPS_MINIMO_CHOICES = [1, 2, 3, 4, 5] as const

/** A typed level: "1,5" or "1.5" and a unit; a blank, zero or unreadable quantity is no level. Pure. */
export function parseLevelInput(value: string, unit: string): HabitLevelTarget | undefined {
  const t = value.trim().replace(',', '.')
  if (!t) return undefined
  return cleanLevelTarget({ value: Number(t), unit })
}

/** The unit stored with a Minimo in taps / days (HB1c): a label for old clients and the raw row. */
export const TAPS_UNIT = 'tocchi'
export const DAYS_UNIT = 'giorni'
export const MEAL_UNIT = 'voci'
export const PEOPLE_UNIT = 'persone'

type KindInput = Pick<HabitFormValues, 'direction' | 'measure' | 'perDay' | 'target' | 'avoidLimit'> &
  Partial<Pick<HabitFormValues, 'pienoValue' | 'pienoUnit'>>

/** The kind of the habit the form describes (habitLevels.ts habitLevelKind): a "don't" habit's kind comes
 *  from the form's limit choice, not from the stored rows, so the form decides it. Pure. */
export function formLevelKind(v: KindInput): HabitLevelKind {
  if (v.measure) return habitLevelKind({ measure: v.measure })
  if (v.direction === 'avoid')
    return v.avoidLimit === 'day' ? 'slips-day' : v.avoidLimit === 'amount' ? 'amount' : 'slips-week'
  // UP1: a weekly habit with a Pieno quantity typed is 'qty-week' (the quantity is optional for it).
  const pieno = v.pienoValue !== undefined ? parseLevelInput(v.pienoValue, v.pienoUnit ?? '') : undefined
  return habitLevelKind({ perDay: v.perDay, target: v.target, pieno })
}

/** The form values with minimo / pieno (and, for a "don't" habit, grace / graceScope) filled from the fields
 *  that fit the habit's kind (formLevelKind): taps, days, entries or % for counted Minimi (their Pieno is
 *  implicit: none stored), the limit in grace for slips and app extensions, the typed quantity for an amount
 *  limit or a daily single habit. Pass this to addHabit / updateHabit. */
export function withLevels(v: HabitFormValues): HabitFormValues {
  const none = { minimo: undefined, pieno: undefined }
  switch (formLevelKind(v)) {
    case 'taps':
      return {
        ...v,
        ...none,
        ...(v.minimoTaps >= 1 ? { minimo: { value: v.minimoTaps, unit: TAPS_UNIT, scope: 'taps' } } : {}),
      }
    case 'taps-week':
      // HB1d: both Minimi in one jsonb, the days a week as an extra key (none with target 1).
      return {
        ...v,
        ...none,
        ...(v.minimoTaps >= 1
          ? {
              minimo: {
                value: v.minimoTaps,
                unit: TAPS_UNIT,
                scope: 'taps',
                ...(v.target > 1 && v.minimoDays >= 1 ? { weekDays: v.minimoDays } : {}),
              },
            }
          : {}),
      }
    case 'week':
      return {
        ...v,
        ...none,
        ...(v.minimoDays >= 1 ? { minimo: { value: v.minimoDays, unit: DAYS_UNIT, scope: 'week' } } : {}),
      }
    case 'qty-week': {
      // UP1: quantities for the day, the days a week as an extra key of the Minimo (none with target 1).
      const minimo = parseLevelInput(v.minimoValue, v.minimoUnit)
      return {
        ...v,
        pieno: parseLevelInput(v.pienoValue, v.pienoUnit),
        minimo:
          minimo && v.target > 1 && v.minimoDays >= 1 && v.minimoDays < v.target
            ? { ...minimo, weekDays: v.minimoDays }
            : minimo,
      }
    }
    case 'count':
      return {
        ...v,
        ...none,
        ...(v.minimoMeal >= 1 && v.measure !== 'sessions'
          ? {
              minimo: {
                value: v.minimoMeal,
                unit: v.measure === 'chat-reach' ? PEOPLE_UNIT : MEAL_UNIT,
                scope: 'taps',
              },
            }
          : {}),
      }
    case 'money':
      return { ...v, ...none, ...(v.minimoPct >= 1 ? { minimo: { value: v.minimoPct, unit: '%', scope: 'pct' } } : {}) }
    case 'apps':
      return { ...v, ...none, graceScope: 'week' }
    case 'slips-day':
      return { ...v, ...none, graceScope: 'day' }
    case 'slips-week':
      return { ...v, ...none, graceScope: 'week' }
    case 'amount':
      return { ...v, ...none, graceScope: 'week', grace: 0, minimo: parseLevelInput(v.minimoValue, v.minimoUnit) }
    case 'qty':
      return {
        ...v,
        minimo: parseLevelInput(v.minimoValue, v.minimoUnit),
        pieno: parseLevelInput(v.pienoValue, v.pienoUnit),
      }
  }
}

/** Why the form's levels can't be saved yet (owner 2026-12-02: precise levels are required), or null.
 *  Per kind (HB1c, formLevelKind): a multi-tap habit needs its Minimo in taps (1..perDay-1); a weekly habit
 *  its Minimo in days (1..target-1; none with target 1, nothing fits below it); a multi-tap weekly habit
 *  (HB1d) both, taps first; a daily single habit Pieno
 *  and Minimo as number + unit, Minimo below Pieno when the unit is the same. "Don't" habits: counted in
 *  slips, the limit is the grace chips (0 = none, always valid); an amount limit needs its quantity.
 *  Measured habits: app limits need the extensions still held (1..), money the % over budget, the meal
 *  diary its Minimo in entries (1..Pieno-1; none when Pieno is 1). Re-run on every edit, so changing
 *  perDay, target or the meal entries re-validates the Minimo (2 taps with perDay now 2 is refused). Pure. */
export function levelsProblem(
  v: KindInput &
    Pick<
      HabitFormValues,
      | 'grace'
      | 'measureMealMin'
      | 'minimoTaps'
      | 'minimoDays'
      | 'minimoMeal'
      | 'minimoPct'
      | 'minimoValue'
      | 'minimoUnit'
      | 'pienoValue'
      | 'pienoUnit'
    >,
): string | null {
  const kind = formLevelKind(v)
  if (kind === 'slips-day' || kind === 'slips-week') return null
  if (kind === 'apps') return v.grace >= 1 ? null : 'Serve il Minimo: quante estensioni a settimana tengono ancora.'
  if (kind === 'money')
    return v.minimoPct >= 1 ? null : 'Serve il Minimo: fino a quanto oltre il budget (5%, 10% o 20%).'
  if (kind === 'count') {
    // Sessions: Pieno is always 1 session, no Minimo.
    const pieno = v.measure === 'sessions' ? 1 : v.measureMealMin
    if (pieno <= 1) return null
    const unit = countUnit(v.measure, 2)
    if (v.minimoMeal < 1) return `Serve il Minimo: quante ${unit} al giorno bastano (da 1 a ${pieno - 1}).`
    if (v.minimoMeal >= pieno) return `Il Minimo deve essere sotto le ${pieno} ${unit} del Pieno.`
    return null
  }
  if (kind === 'taps' || kind === 'taps-week') {
    if (v.minimoTaps < 1) return `Serve il Minimo: quanti tocchi al giorno bastano (da 1 a ${v.perDay - 1}).`
    if (v.minimoTaps >= v.perDay) return `Il Minimo deve essere sotto i ${v.perDay} tocchi del Pieno.`
    if (kind === 'taps') return null
  }
  // A weekly habit, multi-tap, with a quantity or neither (HB1d, UP1: both Minimi are required).
  if (kind === 'week' || kind === 'taps-week' || kind === 'qty-week') {
    if (v.target > 1) {
      if (v.minimoDays < 1) return `Serve il Minimo: quanti giorni a settimana bastano (da 1 a ${v.target - 1}).`
      if (v.minimoDays >= v.target) return `Il Minimo deve essere sotto i ${v.target} giorni del Pieno.`
    }
    if (kind !== 'qty-week') return null
  }
  const minimo = parseLevelInput(v.minimoValue, v.minimoUnit)
  if (kind === 'amount') return minimo ? null : 'Serve il limite con un numero (es. 1 caffè).'
  const pieno = parseLevelInput(v.pienoValue, v.pienoUnit)
  if (!pieno) return 'Serve il Pieno con numero e unità (es. 30 min).'
  if (!pieno.unit.trim()) return 'Serve l’unità del Pieno (min, pagine, km…).'
  if (!minimo) return 'Serve il Minimo con numero e unità (es. 10 min).'
  if (!minimo.unit.trim()) return 'Serve l’unità del Minimo.'
  if (minimo.unit.trim().toLowerCase() === pieno.unit.trim().toLowerCase() && minimo.value >= pieno.value)
    return 'Il Minimo deve essere più piccolo del Pieno.'
  return null
}

/** The limit choice of a stored "don't" habit (habitLevelKind). */
export function avoidLimitOf(habit: Habit): AvoidLimit {
  const kind = habitLevelKind(habit)
  return kind === 'slips-day' ? 'day' : kind === 'amount' ? 'amount' : 'week'
}

export function toForm(habit: Habit): HabitFormValues {
  return {
    name: habit.name,
    emoji: habit.emoji,
    why: habit.why ?? '',
    direction: habit.direction ?? 'do',
    perDay: habit.perDay ?? 1,
    grace: habit.grace ?? 0,
    graceScope: habit.graceScope ?? 'week',
    social: habit.social,
    anchor: habit.anchor ?? '',
    normal: habit.normal ?? '',
    floor: habit.floor ?? '',
    // A count Minimo (taps / days) has its own field: the quantity fields stay blank for it.
    minimoValue: habit.minimo && !habit.minimo.scope ? String(habit.minimo.value) : '',
    minimoUnit: habit.minimo && !habit.minimo.scope ? habit.minimo.unit : '',
    pienoValue: habit.pieno ? String(habit.pieno.value) : '',
    pienoUnit: habit.pieno?.unit ?? '',
    minimoTaps: habit.minimo?.scope === 'taps' ? habit.minimo.value : 0,
    // HB1d: a multi-tap weekly habit keeps its days Minimo next to the taps one (weekDays).
    minimoDays:
      habit.minimo?.scope === 'week'
        ? habit.minimo.value
        : habit.minimo?.scope === 'taps' || (habit.minimo && !habit.minimo.scope)
          ? (habit.minimo.weekDays ?? 0)
          : 0,
    avoidLimit: avoidLimitOf(habit),
    minimoMeal:
      (habit.measure === 'meal-diary' || habit.measure === 'chat-reach') && habit.minimo?.scope === 'taps'
        ? habit.minimo.value
        : 0,
    minimoPct: habit.minimo?.scope === 'pct' ? habit.minimo.value : 0,
    target: habit.target ?? 7,
    kind: habit.kind ?? 'forever',
    cycleStart: habit.cycleStart ?? '',
    cycleEnd: habit.cycleEnd ?? '',
    verdict: habit.verdict,
    engine: habit.engine,
    measure: habit.measure,
    measureLimits: habit.measureLimits ?? [],
    measureMoney: habit.measureMoney ?? [],
    measureMealMin: habit.measureMealMin ?? (habit.measure === 'chat-reach' ? CHAT_REACH_PIENO : 1),
    measureSport: habit.measureSport ?? 'climb',
  }
}

/** A blank new habit: a 4-week cycle starting today. */
export function newForm(today: string, kind: HabitKind): HabitFormValues {
  return {
    name: '',
    emoji: '',
    why: '',
    direction: 'do',
    perDay: 1,
    grace: 0,
    graceScope: 'week',
    social: undefined,
    anchor: '',
    normal: '',
    floor: '',
    minimoValue: '',
    minimoUnit: '',
    pienoValue: '',
    pienoUnit: '',
    minimoTaps: 0,
    minimoDays: 0,
    avoidLimit: 'week',
    minimoMeal: 0,
    minimoPct: 0,
    target: 7,
    kind,
    cycleStart: today,
    cycleEnd: shiftDayKey(today, CYCLE_DAYS - 1),
    verdict: undefined,
    engine: undefined,
    measure: undefined,
    measureLimits: [],
    measureMoney: [],
    measureMealMin: 1,
    measureSport: 'climb',
  }
}

/** Starting points for the cycles chosen for 1 November. Pure fills: the user edits them. */
/** Starting points for the habits to avoid (kept unless a slip is marked). */
export const AVOID_PRESETS: { label: string; values: Partial<HabitFormValues> }[] = [
  {
    label: '📱 Don’t extend phone time',
    values: {
      name: 'Don’t extend phone time',
      emoji: '📱',
      direction: 'avoid',
      why: 'time back for what I choose',
      anchor: 'when the limit pops up: put it down and stand up',
      floor: 'five minutes more',
      normal: 'stop at the limit',
      target: 7,
      perDay: 1,
      grace: 2,
      graceScope: 'day',
    },
  },
  {
    label: '📵 No phone in the bathroom',
    values: {
      name: 'No phone in the bathroom',
      emoji: '📵',
      direction: 'avoid',
      why: 'time back, a quiet minute',
      anchor: 'phone charges in the hall',
      floor: '',
      normal: '',
      target: 7,
      perDay: 1,
    },
  },
  {
    label: '☕ No coffee',
    values: {
      name: 'No coffee',
      emoji: '☕',
      direction: 'avoid',
      why: 'better sleep',
      anchor: 'herbal tea instead',
      floor: '',
      normal: '',
      target: 7,
      perDay: 1,
    },
  },
  {
    label: '🍬 No solitary sweets',
    values: {
      name: 'No solitary sweets',
      emoji: '🍬',
      direction: 'avoid',
      why: 'eat for hunger, not for a feeling',
      anchor: 'when the urge comes: name the feeling, wait 20 minutes',
      floor: '',
      normal: '',
      target: 7,
      perDay: 1,
    },
  },
]

/** More ideas by area, one tap to start from. Small on purpose: each has a floor. */
export const IDEAS: { area: string; items: { label: string; values: Partial<HabitFormValues> }[] }[] = [
  {
    area: '🫀 Body',
    items: [
      {
        label: '🧗 Climb',
        values: {
          name: 'Climb',
          emoji: '🧗',
          why: 'what I would miss',
          anchor: 'a slot in the calendar',
          normal: 'a session',
          floor: 'show up and warm up',
          target: 1,
        },
      },
      {
        label: '🧘 Stretch',
        values: {
          name: 'Stretch',
          emoji: '🧘',
          why: 'a body that feels good',
          anchor: 'after brushing teeth',
          normal: '10 minutes',
          floor: 'one stretch',
          target: 7,
        },
      },
      {
        label: '💧 Water',
        values: {
          name: 'Water',
          emoji: '💧',
          why: 'energy and fewer headaches',
          anchor: '1 L bottle on the desk, filled the night before',
          normal: '4 glasses',
          floor: 'two glasses',
          target: 7,
          perDay: 4,
        },
      },
      {
        label: '⚖️ Weigh in',
        values: {
          name: 'Weigh in',
          emoji: '⚖️',
          why: 'a number, no verdict',
          anchor: 'before the shower',
          normal: 'write it down',
          floor: 'step on the scale',
          target: 1,
        },
      },
    ],
  },
  {
    area: '🧠 Mind',
    items: [
      {
        label: '📖 Read',
        values: {
          name: 'Read',
          emoji: '📖',
          why: 'it fills me up',
          social: 'alone',
          anchor: 'book on the pillow',
          normal: '20 pages',
          floor: 'one page',
          target: 7,
        },
      },
      {
        label: '✍️ One true sentence',
        values: {
          name: 'One true sentence',
          emoji: '✍️',
          why: 'thinking by writing',
          anchor: 'after coffee',
          normal: 'a paragraph',
          floor: 'one sentence',
          target: 7,
        },
      },
      {
        label: '🎨 Draw',
        values: {
          name: 'Draw',
          emoji: '🎨',
          why: 'play, no output',
          anchor: 'sketchbook in the bag',
          normal: 'a page',
          floor: 'one line',
          target: 3,
        },
      },
    ],
  },
  {
    area: '👥 People',
    items: [
      {
        label: '📞 Call someone',
        values: {
          name: 'Call someone',
          emoji: '📞',
          why: 'water the trees',
          social: 'person',
          anchor: 'on the walk home',
          normal: 'a real call',
          floor: 'a voice note',
          target: 2,
        },
      },
      {
        label: '🎲 See friends',
        values: {
          name: 'See friends',
          emoji: '🎲',
          why: 'the people who make effort',
          social: 'person',
          anchor: 'a standing evening',
          normal: 'an evening out',
          floor: 'a coffee',
          target: 1,
        },
      },
    ],
  },
  {
    area: '🏡 Home',
    items: [
      {
        label: '🧹 Tidy 10 minutes',
        values: {
          name: 'Tidy 10 minutes',
          emoji: '🧹',
          why: 'a calmer room, a calmer head',
          anchor: 'before dinner',
          normal: '10 minutes',
          floor: 'one surface',
          target: 4,
        },
      },
      {
        label: '🍳 Cook',
        values: {
          name: 'Cook',
          emoji: '🍳',
          why: 'cooking made us human',
          anchor: 'after work',
          normal: 'a real meal',
          floor: 'one fresh thing',
          target: 3,
        },
      },
    ],
  },
]

export const AVOID_IDEAS: { label: string; values: Partial<HabitFormValues> }[] = [
  {
    label: '📱 No scrolling in bed',
    values: {
      name: 'No scrolling in bed',
      emoji: '📱',
      direction: 'avoid',
      why: 'sleep',
      anchor: 'phone charges in the hall; a book instead',
      floor: 'five minutes',
      normal: 'none',
      target: 7,
      perDay: 1,
    },
  },
  {
    label: '🌙 No screens after 22:30',
    values: {
      name: 'No screens after 22:30',
      emoji: '🌙',
      direction: 'avoid',
      why: 'sleep',
      anchor: 'read or journal instead',
      floor: 'a film with someone',
      normal: 'none',
      target: 7,
      perDay: 1,
    },
  },
  {
    label: '🛒 No impulse buying',
    values: {
      name: 'No impulse buying',
      emoji: '🛒',
      direction: 'avoid',
      why: 'money for what I choose',
      anchor: 'wait 24 hours, put it in the list',
      floor: 'one small thing under 10 €',
      normal: 'none',
      target: 7,
      perDay: 1,
    },
  },
]

export const PRESETS: { label: string; values: Partial<HabitFormValues> }[] = [
  {
    label: '💬 Write to people',
    values: {
      name: 'Write to people',
      emoji: '💬',
      why: 'friends are the trees of my garden',
      social: 'person',
      anchor: 'after lunch',
      normal: 'a real message to someone I care about',
      floor: 'one message to one person',
      target: 7,
    },
  },
  {
    label: '🏃 Move',
    values: {
      name: 'Move',
      emoji: '🏃',
      why: 'I move with what I would miss',
      social: undefined,
      anchor: '3 slots set on Sunday in the calendar',
      normal: '2 run/walks + 1 climb a week',
      floor: 'a 10-minute walk',
      target: 3,
    },
  },
  {
    label: '📓 Journal',
    values: {
      name: 'Journal',
      emoji: '📓',
      why: 'it is the habit that faces the feeling',
      social: 'alone',
      anchor: 'after dinner, journal on the table',
      normal: 'a page',
      floor: 'date + one line',
      target: 7,
    },
  },
]
