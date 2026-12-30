import { describe, expect, it } from 'vitest'
import { moneyOutput } from './moneyCli'

// What `npm run sync` shows of greenbooks-sync.sh (RV12): invented output.

describe('moneyOutput', () => {
  const stdout =
    'Conto test   12   345.67   [open]\nSoldi: 1 mese cambiato, in coda.\nTransazioni: 2 mesi cambiati, in coda.\n'
  it.each([
    [
      'the queue lines, never the sums',
      stdout,
      '',
      false,
      ['Soldi: 1 mese cambiato, in coda.', 'Transazioni: 2 mesi cambiati, in coda.'],
    ],
    [
      'the errors, with the values masked',
      'money-link: failed (non-blocking)\n',
      'Transazioni: errore: line 3: amount "12.345" must be euros with at most 2 decimals\n',
      false,
      [
        'money-link: failed (non-blocking)',
        'Transazioni: errore: line 3: amount "…" must be euros with at most 2 decimals',
      ],
    ],
    [
      'the last error when the script itself stopped',
      'Conto 1.23\n',
      "uno\ncp: 'x y': No such file\n",
      true,
      ['cp: "…": No such file'],
    ],
    ['nothing else when it went well', 'Conto 1.23\n', 'npm warn qualcosa\n', false, []],
  ])('%s', (_name, out, err, failed, want) => {
    expect(moneyOutput(out, err, failed)).toEqual(want)
  })
})
