// Rule-based suggestions for one habit, from its own numbers. Pure, no AI: each
// rule is a line from the playbook (anchor, floor, shrink it, never twice,
// up/stay/down, judge at 8-10 weeks) applied to the data. At most a few come
// back, most useful first. An action is a patch the user can apply with a tap.

import type { Habit, HabitDayState } from '../../lib/db'
import { daysBetween, shiftDayKey, type HabitStats } from './habitStats'
import { reasonLabel } from './habitStates'
import { formatQty, habitLevelKind, habitLevels, isDoneState, isWeekDaysKind, minimoDays } from './habitLevels'
import { MAX_PER_DAY } from '../../lib/habitCaps'

export interface Suggestion {
  id: string
  text: string
  /** A change to the habit the user can apply with one tap. */
  action?: { label: string; patch: Partial<Habit> }
}

interface Input {
  habit: Habit
  stats: HabitStats
  states: ReadonlyMap<string, HabitDayState>
  notes: ReadonlyMap<string, string>
  today: string
  /** How many habits are open (not archived), this one included. */
  openCount: number
  /** Over amounts by day (habit_checks.amount, the Pieno unit; taps on a multi-tap habit). Optional:
   *  without it the level rules fall back to a step (see tuneLevels). */
  amounts?: ReadonlyMap<string, number> | undefined
}

const WEEKDAYS = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']
const MAX = 3

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}
/** Whole numbers from 10 up, one decimal below. */
const nice = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10)

/**
 * HB5a: tune the levels from the habit's own numbers. At most one suggestion; null when nothing fits.
 * Only habits ticked by hand and to do (no "don't", no measure: money, app limits, meal diary).
 * - Daily (streakUnit 'days', Pieno with a number): Over on >= 50% of >= 8 done days (last 30) -> raise Pieno
 *   to the usual Over amount (median of the Over amounts); amounts unknown, or not above Pieno -> a step of
 *   about 25% (at least +1 unit). Minimo on >= 60% of >= 8 done days -> lower Pieno halfway to Minimo (same
 *   unit and room between them, else the tip comes without a tap).
 * - Multi-tap, daily ('taps': Pieno is perDay, nothing stored in pieno): only RAISE perDay (median taps of the
 *   Over days, else +1, capped). Lowering stays with the existing 'per-day' rule, so it is not duplicated.
 *   A multi-tap weekly habit ('taps-week') is judged by its weeks: the weekly rules below.
 * - Weekly (target < 7, last 4 complete weeks, 3 of them): days done above the target -> target + 1 (cap 7);
 *   held only at the Minimo -> target = the median days done in those weeks. If that leaves the days Minimo
 *   at or above the new target, it drops one below (cleared when the target is 1).
 */
function tuneLevels(
  habit: Habit,
  stats: HabitStats,
  states: ReadonlyMap<string, HabitDayState>,
  amounts: ReadonlyMap<string, number> | undefined,
  today: string,
): Suggestion | null {
  if (habit.direction === 'avoid' || habit.measure) return null
  const kind = habitLevelKind(habit)
  if (stats.streakUnit === 'days') {
    const { done30, over30, floor30 } = stats
    if (done30 < 8 || (kind !== 'qty' && kind !== 'taps')) return null
    if (over30 * 2 >= done30) {
      const since = shiftDayKey(today, -29)
      const over: number[] = []
      for (const [day, st] of states) {
        const a = amounts?.get(day)
        if (st === 'over' && day >= since && a !== undefined && a > 0) over.push(a)
      }
      const usual = over.length ? median(over) : null
      const why = `⚡ Over in ${over30} giorni fatti su ${done30}`
      if (kind === 'taps') {
        const now = habit.perDay ?? 1
        const next = Math.min(MAX_PER_DAY, usual !== null && Math.round(usual) > now ? Math.round(usual) : now + 1)
        if (next <= now) return null
        return {
          id: 'raise-pieno',
          text: `${why}: alzi il Pieno da ${now} a ${next} tocchi?`,
          action: { label: `Pieno: ${next} tocchi`, patch: { perDay: next } },
        }
      }
      const pieno = habit.pieno
      if (!pieno) return null
      const next =
        usual !== null && usual > pieno.value ? nice(usual) : nice(Math.max(pieno.value * 1.25, pieno.value + 1))
      if (!(next > pieno.value)) return null
      return {
        id: 'raise-pieno',
        text: `${why}: alzi il Pieno da ${formatQty(pieno.value, pieno.unit)} a ${formatQty(next, pieno.unit)}?`,
        action: { label: `Pieno: ${formatQty(next, pieno.unit)}`, patch: { pieno: { ...pieno, value: next } } },
      }
    }
    if (kind === 'qty' && floor30 * 5 >= done30 * 3) {
      const { minimo, pieno } = habitLevels(habit)
      if (pieno?.value === undefined) return null
      const why = `🌱 Minimo in ${floor30} giorni fatti su ${done30}`
      const m = minimo?.value
      const mid =
        m === undefined
          ? null
          : Number.isInteger(m) && Number.isInteger(pieno.value)
            ? Math.round((m + pieno.value) / 2)
            : nice((m + pieno.value) / 2)
      if (m === undefined || mid === null || minimo?.unit !== pieno.unit || !(mid > m && mid < pieno.value))
        return {
          id: 'lower-pieno',
          text: `${why}: il Pieno forse è troppo alto. Lo abbassi, così un giorno pieno è alla portata?`,
        }
      return {
        id: 'lower-pieno',
        text: `${why}: abbassi il Pieno da ${formatQty(pieno.value, pieno.unit)} a ${formatQty(mid, pieno.unit)}?`,
        action: {
          label: `Pieno: ${formatQty(mid, pieno.unit)}`,
          patch: { pieno: { ...habit.pieno, value: mid, unit: pieno.unit ?? '' } },
        },
      }
    }
    return null
  }
  const target = stats.target
  const weeks = stats.lastWeeks.slice(-4)
  if (target >= 7 || weeks.length < 3 || !isWeekDaysKind(kind)) return null
  const above = weeks.filter((w) => w.done > target).length
  if (above >= 3 && target < 7)
    return {
      id: 'raise-days',
      text: `Più di ${target} giorni fatti in ${above} delle ultime ${weeks.length} settimane: alzi l’obiettivo a ${target + 1}× a settimana?`,
      action: { label: `Alza a ${target + 1}× a settimana`, patch: { target: target + 1 } },
    }
  const held = weeks.filter((w) => w.atMinimo)
  if (held.length >= 3) {
    const next = Math.floor(median(held.map((w) => w.done)))
    if (next < 1 || next >= target) return null
    const m = habit.minimo
    const days = minimoDays(habit)
    const patch: Partial<Habit> = { target: next }
    if (m && days !== null && days >= next) {
      if (m.scope === 'week') patch.minimo = next > 1 ? { ...m, value: next - 1 } : undefined
      else patch.minimo = { ...m, weekDays: next > 1 ? next - 1 : undefined }
    }
    return {
      id: 'lower-days',
      text: `🌱 Tenuta solo al Minimo in ${held.length} delle ultime ${weeks.length} settimane: abbassi l’obiettivo da ${target} a ${next}× a settimana?`,
      action: { label: `Abbassa a ${next}× a settimana`, patch },
    }
  }
  return null
}

export function suggest({ habit, stats, states, notes, today, openCount, amounts }: Input): Suggestion[] {
  const out: Suggestion[] = []
  const avoid = habit.direction === 'avoid'
  const weeks = stats.lastWeeks.slice(-4)
  const full = weeks.length >= 3
  const hitRate = weeks.length ? weeks.filter((w) => w.hit).length / weeks.length : null

  // Reasons given in the last 30 days.
  const since = shiftDayKey(today, -29)
  const reasons: Record<string, number> = {}
  for (const [day, note] of notes) if (day >= since) reasons[note] = (reasons[note] ?? 0) + 1
  const [topReason, topN] = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0] ?? ['', 0]

  // Cycle: ended or ending without a verdict.
  if (habit.cycleEnd && !habit.verdict) {
    const left = daysBetween(today, habit.cycleEnd)
    if (left < 0)
      out.push({
        id: 'verdict-late',
        text: `Ciclo finito da ${-left} ${left === -1 ? 'giorno' : 'giorni'}: dai il verdetto. Guarda i numeri e scegli: resta, su, giù o chiusa.`,
      })
    else if (left <= 3)
      out.push({
        id: 'verdict-soon',
        text: `${left === 0 ? 'Il ciclo finisce oggi' : `Il ciclo finisce tra ${left} ${left === 1 ? 'giorno' : 'giorni'}`}. Decidi il verdetto domenica, con i numeri davanti.`,
      })
  }
  // Only a habit on trial: a forever one is not up for judgement.
  if (habit.kind !== 'forever' && habit.cycleStart && daysBetween(habit.cycleStart, today) >= 56 && !habit.verdict) {
    out.push({
      id: 'judge',
      text: 'Otto settimane: è adesso che si giudica un’abitudine, non alla terza. Tienila, cambiala o chiudila.',
    })
  }

  // Two-day rule: a real gap.
  if (!avoid && stats.gap >= 2) {
    out.push({
      id: 'gap',
      text: `${stats.gap} giorni senza. Non è un difetto tuo: ha ceduto l’impostazione. Riduci il minimo, sposta l’ancora o mettila in pausa.`,
    })
  }

  // Reasons point at a fix.
  if (topN >= 3) {
    const fix: Record<string, string> = {
      anchor: 'L’ancora non regge: agganciala a qualcosa che fai già ogni giorno, o rendi visibile il segnale.',
      energy: 'Manca spesso l’energia: anticipala nella giornata, o riduci il minimo.',
      plan: 'Il piano non regge: mettila in calendario con un orario, non solo nelle intenzioni.',
      forgot:
        'Te ne dimentichi: agganciala a un’ancora, o metti l’oggetto in vista (libro sul cuscino, scarpe alla porta).',
      tired: 'La stanchezza torna spesso: anticipala, o riduci il minimo a qualcosa che non costa niente.',
      sick: 'Stare male non è una mancanza: se dura, metti in pausa il ciclo.',
      away: 'I viaggi la interrompono spesso: scrivi un minimo da viaggio.',
    }
    out.push({
      id: `reason-${topReason}`,
      text: `${reasonLabel(topReason)} ×${topN} questo mese. ${fix[topReason] ?? 'Guarda cosa si ripete.'}`,
    })
  }

  // Levels that tune themselves (HB5a). One lever at a time: when one fires, the older target / verdict /
  // taps rules below stay quiet so they never advise the opposite or the same twice.
  const tune = tuneLevels(habit, stats, states, amounts, today)
  if (tune) out.push(tune)

  // A weekday that keeps failing.
  if (!avoid && stats.target === 7) {
    const miss = [0, 0, 0, 0, 0, 0, 0]
    const from = shiftDayKey(today, -55)
    for (let day = from; day < today; day = shiftDayKey(day, 1)) {
      if (day < (habit.cycleStart ?? from)) continue
      const st = states.get(day)
      if (isDoneState(st) || st === 'skip') continue
      miss[(new Date(`${day}T12:00:00`).getDay() + 6) % 7]!++
    }
    const worst = miss.indexOf(Math.max(...miss))
    const rest = (miss.reduce((a, b) => a + b, 0) - miss[worst]!) / 6
    if (miss[worst]! >= 3 && miss[worst]! >= rest * 2) {
      out.push({
        id: 'weekday',
        text: `Si interrompe soprattutto di ${WEEKDAYS[worst]} (${miss[worst]} volte in 8 settimane). Dai a quel giorno un’ancora sua o un minimo più leggero.`,
      })
    }
  }

  // Too hard: shrink. Too easy: go up.
  if (full && hitRate !== null && hitRate <= 0.25 && !avoid && !tune) {
    if (stats.target > 1) {
      out.push({
        id: 'shrink-target',
        text: `Obiettivo raggiunto in ${weeks.filter((w) => w.hit).length} delle ultime ${weeks.length} settimane. Non era abbastanza piccola: punta più in basso per un po’.`,
        action: { label: `Abbassa a ${stats.target - 1}× a settimana`, patch: { target: stats.target - 1 } },
      })
    } else {
      out.push({
        id: 'shrink-floor',
        text: 'Salta anche una volta a settimana: riduci il minimo finché è ridicolo.',
      })
    }
  }
  if (full && hitRate === 1 && !habit.verdict && !tune) {
    out.push({
      id: 'go-up',
      text: 'Obiettivo raggiunto in tutte le ultime settimane. Regola: sali di un livello, o lasciala così senza aggiungere altro. Una leva alla volta.',
      action: { label: 'Verdetto: su', patch: { verdict: 'up' } },
    })
  }

  // Multi-tap: usually one short.
  if ((habit.perDay ?? 1) > 1 && stats.rate30 !== null && stats.rate30 < 0.4 && !tune) {
    out.push({
      id: 'per-day',
      text: `Arrivi di rado a ${habit.perDay} tocchi. Prova con ${Math.max(1, (habit.perDay ?? 2) - 1)} per un mese.`,
      action: {
        label: `Abbassa a ${Math.max(1, (habit.perDay ?? 2) - 1)}× al giorno`,
        patch: { perDay: Math.max(1, (habit.perDay ?? 2) - 1) },
      },
    })
  }

  // Setup is missing pieces.
  if (!habit.anchor?.trim()) {
    out.push({
      id: 'no-anchor',
      text: avoid
        ? 'Scrivi cosa fai invece quando arriva la voglia: con un sostituto è più facile.'
        : 'Manca l’ancora: scrivi dopo cosa, e dove. Le abitudini con un’ancora sopravvivono.',
    })
  }
  if (!habit.floor?.trim()) {
    out.push({
      id: 'no-floor',
      text: avoid
        ? 'Manca il limite: decidi il massimo che ti concedi in un giorno storto, così non è subito uno scivolone.'
        : 'Manca il minimo: nel giorno peggiore non avrai niente di abbastanza piccolo da fare.',
    })
  }
  if (!habit.why?.trim())
    out.push({
      id: 'no-why',
      text: 'Manca il perché: a cosa serve e cosa costa. Senza un prezzo si molla alla prima settimana storta.',
    })

  // Solo habits are the fragile ones.
  if (habit.social === 'alone' && stats.rate30 !== null && stats.rate30 < 0.5 && !avoid) {
    out.push({
      id: 'add-person',
      text: 'Da solo non regge. Le abitudini con una persona tengono: qualcuno può farla con te, o sentirne parlare la domenica?',
    })
  }

  // Too many rest days.
  if (stats.restWeek >= 3)
    out.push({
      id: 'rest-many',
      text: `${stats.restWeek} giorni di riposo questa settimana. Una pausa, o stai evitando qualcosa? Se stai evitando, basta il minimo.`,
    })

  // Too many open.
  if (openCount > 3 && !habit.verdict) {
    out.push({
      id: 'too-many',
      text: `${openCount} abitudini aperte. Oltre 3 non se ne finisce nessuna: chiudine una, o rendi questa un esperimento.`,
      ...(habit.kind === 'forever'
        ? { action: { label: 'Rendila un esperimento', patch: { kind: 'experiment' as const } } }
        : {}),
    })
  }

  // Good news, so it is not only warnings.
  if (out.length === 0 && stats.rate30 !== null && stats.rate30 >= 0.8) {
    out.push({ id: 'steady', text: 'Stabile. Lasciala così: non serve aggiungere altro.' })
  }
  return out.slice(0, MAX)
}
