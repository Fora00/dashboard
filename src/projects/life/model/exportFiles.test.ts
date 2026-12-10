import { describe, expect, it } from 'vitest'
import { monthExportFileName, weekExportFileName } from './exportFiles'

describe('export file names', () => {
  it('names a week like ~/life does', () => {
    expect(weekExportFileName('2026-11-16')).toBe('2026-W47_16-11_export.md')
    expect(weekExportFileName('2026-12-07')).toBe('2026-W50_07-12_export.md')
  })
  it('uses the ISO year near New Year', () => {
    expect(weekExportFileName('2026-12-28')).toBe('2026-W53_28-12_export.md')
    expect(weekExportFileName('2024-12-30')).toBe('2025-W01_30-12_export.md')
  })
  it('names a month', () => {
    expect(monthExportFileName('2026-11')).toBe('2026-11_month-export.md')
  })
})
