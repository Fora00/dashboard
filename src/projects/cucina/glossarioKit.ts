// Shared by the three glossary pages (Glossario, GlossarioEntry, GlossarioConfronto).

export const MAX_COMPARE = 3

export const CHIP = 'min-h-10 rounded-lg border px-3 text-sm font-medium'
// Selected is never told by the colour alone: a ✓ in front.
export const CHIP_ON =
  "before:content-['✓_'] border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
export const CHIP_OFF =
  'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'

/** Macros of a food, in display order; `color` is the bar on the entry page. */
export const BAR_PARTS: { key: 'protein' | 'carbs' | 'fat' | 'fiber'; label: string; color: string }[] = [
  { key: 'protein', label: 'Proteine', color: 'bg-rose-500' },
  { key: 'carbs', label: 'Carboidrati', color: 'bg-amber-500' },
  { key: 'fat', label: 'Grassi', color: 'bg-sky-500' },
  { key: 'fiber', label: 'Fibre', color: 'bg-emerald-500' },
]
