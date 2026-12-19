import type { HabitMeasure } from '../../lib/db'
import { CHAT_REACH_MINIMO, CHAT_REACH_PIENO } from '../../lib/habitCaps'
import type { HabitFormValues } from './habitFormDefaults'

// How a habit is checked ("Verifica" in the form): one row per kind. A new kind = one row here, plus its own
// fields, if any, in HabitFormCheck.tsx. Pure.

interface HabitCheckKind {
  /** undefined = ticked by hand. */
  measure: HabitMeasure | undefined
  label: string
  /** What it does, shown under the chips. */
  hint: string
  /** The direction it forces: count-based checks mark a habit to do, the others count slips. None by hand. */
  direction?: 'do' | 'avoid'
}

export const CHECK_KINDS: readonly HabitCheckKind[] = [
  { measure: undefined, label: '✋ a mano', hint: 'Conta solo quello che segni.' },
  {
    measure: 'meal-diary',
    label: '🍽 diario pasti',
    direction: 'do',
    hint: 'Si segna da sola: niente spunte a mano. Conta le voci del diario pasti di ogni giorno (solo quante, mai cosa). Senza voci il giorno resta vuoto, cioè non fatto; riposi solo da 🏖 Vacanza o pausa.',
  },
  {
    measure: 'sessions',
    label: '🧗🏃 sessioni Notion',
    direction: 'do',
    hint: 'Si segna da sola dalle sessioni in Notion: niente spunte a mano. Un giorno con una sessione fatta (Done) = fatto, 2 o più = Over; senza sessioni resta vuoto, riposi solo da 🏖 Vacanza o pausa. Conta da oggi: i giorni prima restano come erano.',
  },
  {
    measure: 'chat-reach',
    label: '💬 chat',
    direction: 'do',
    hint: 'Si segna da sola dalle chat (persone che cerchi tu): niente spunte a mano. Conta le persone a cui scrivi in una chat 1:1 ferma da almeno 24 ore (solo quante, mai chi). Oggi si segna appena arrivi al Minimo. Conta da oggi: i giorni prima restano come erano.',
  },
  {
    measure: 'app-limits',
    label: '📱 limiti app',
    direction: 'avoid',
    hint: 'Si segna da sola: niente spunte a mano. Ogni giorno misurato sull’iPhone (tempo schermo da ~/life) conta le estensioni: una ogni 15 min oltre il limite giornaliero di un’app. 0 = tenuto, 1 o più = scivolone; oggi e i giorni senza dati restano vuoti. La tolleranza vale per le estensioni.',
  },
  {
    measure: 'money',
    label: '💶 spese',
    direction: 'avoid',
    hint: 'Abitudine complessa: la domenica le spese di Soldi per categoria (speso finora nel mese) si confrontano con la quota del limite mensile (limite × giorni passati / giorni del mese). Tutte dentro = ok; una oltre = mancata. Le spunte restano come riserva; senza un import recente la settimana resta da verificare.',
  },
]

export const checkKind = (measure: HabitMeasure | undefined): HabitCheckKind =>
  CHECK_KINDS.find((k) => k.measure === measure) ?? CHECK_KINDS[0]!

/** The form after picking a check: it may force the direction, and with it the fields that no longer apply. */
export function withMeasure(prev: HabitFormValues, measure: HabitMeasure | undefined): HabitFormValues {
  // Chats start at Minimo 2 / Pieno 4 people (owner, HB-AUTO2), editable; the meal diary at one entry.
  const counts =
    measure === 'chat-reach' && prev.measure !== 'chat-reach'
      ? { measureMealMin: CHAT_REACH_PIENO, minimoMeal: CHAT_REACH_MINIMO }
      : measure === 'meal-diary' && prev.measure === 'chat-reach'
        ? { measureMealMin: 1, minimoMeal: 0 }
        : {}
  const next = { ...prev, measure, ...counts }
  const { direction } = checkKind(measure)
  if (direction === 'do') return { ...next, direction, grace: 0 }
  if (direction === 'avoid') return { ...next, direction, target: 7, perDay: 1 }
  return next
}

/** The form after picking "Da fare" / "Da evitare": a check that belongs to the other direction goes back to by hand. */
export function withDirection(prev: HabitFormValues, direction: 'do' | 'avoid'): HabitFormValues {
  const avoid = direction === 'avoid'
  return {
    ...prev,
    direction,
    target: avoid ? 7 : prev.target,
    perDay: avoid ? 1 : prev.perDay,
    grace: avoid ? prev.grace : 0,
    measure: checkKind(prev.measure).direction === direction ? prev.measure : undefined,
  }
}
