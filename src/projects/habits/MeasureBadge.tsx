import type { Habit } from '../../lib/db'
import { isAutomatic } from './habitAutomatic'

const CHIP =
  'inline-flex items-center gap-1 rounded-full border border-violet-300 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:border-violet-700 dark:text-violet-300'

/** "🔬 complessa": a habit checked against data (Habit.measure set); "🍽 diario pasti" for one ticked by the
 *  meal diary; "🧗 Notion" / "🏃 Notion" for Notion sessions and "💬 chat" for chats reached (HB-AUTO2);
 *  "🤖 automatica" in front for a habit marked by data alone (habitAutomatic.ts; money stays "complessa"
 *  only). Same chip style as the engine tag. */
export function MeasureBadge({
  habit,
  className = '',
}: {
  habit: Pick<Habit, 'measure' | 'measureSport'>
  className?: string
}) {
  if (!habit.measure) return null
  const [icon, text, title] = badgeOf(habit)
  const badge = (
    <span data-testid="habit-measure" title={title} className={`${CHIP} ${className}`}>
      <span aria-hidden>{icon}</span>
      {text}
    </span>
  )
  if (!isAutomatic(habit)) return badge
  return (
    <>
      <span
        data-testid="habit-automatic"
        title="Si segna da sola dai dati: niente spunte a mano"
        className={`${CHIP} ${className}`}
      >
        <span aria-hidden>🤖</span>
        automatica
      </span>
      {badge}
    </>
  )
}

/** Icon, words and tooltip of the second chip. */
function badgeOf(habit: Pick<Habit, 'measure' | 'measureSport'>): [string, string, string] {
  switch (habit.measure) {
    case 'meal-diary':
      return ['🍽', 'diario pasti', 'Si segna dai giorni con voci nel diario pasti']
    case 'money':
      return ['🔬', 'complessa', 'Abitudine complessa: verificata dai dati (spese)']
    case 'sessions':
      return habit.measureSport === 'run'
        ? ['🏃', 'Notion', 'Si segna dalle sessioni di corsa fatte in Notion']
        : ['🧗', 'Notion', 'Si segna dalle sessioni di arrampicata fatte in Notion']
    case 'chat-reach':
      return ['💬', 'chat', 'Si segna dalle persone che cerchi tu nelle chat (solo quante, mai chi)']
    default:
      return ['🔬', 'complessa', 'Abitudine complessa: verificata dai dati (limiti app)']
  }
}
