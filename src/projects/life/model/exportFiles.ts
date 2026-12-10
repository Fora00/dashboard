// File names of the Life exports saved as files (OF3). They match the names
// ~/life keeps (`_sync/dashboard/YYYY/`), so the Life launcher can file an
// AirDropped export without renaming it.
import { isoWeek } from './habits.ts'

/** "2026-W50_07-12_export.md" for the week starting on `monday`. */
export function weekExportFileName(monday: string): string {
  const { year, week } = isoWeek(monday)
  return `${year}-W${String(week).padStart(2, '0')}_${monday.slice(8, 10)}-${monday.slice(5, 7)}_export.md`
}

/** "2026-12_month-export.md" for the month 'YYYY-MM'. */
export function monthExportFileName(month: string): string {
  return `${month}_month-export.md`
}
