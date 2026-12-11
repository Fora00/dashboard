import { describe, expect, it } from 'vitest'
import { renderWithFallback } from './pdfRetry'

describe('renderWithFallback', () => {
  it('renders at the asked dpi when it works', async () => {
    const seen: number[] = []
    const r = await renderWithFallback(250, 150, async (d) => (seen.push(d), d * 2))
    expect(r).toEqual({ value: 500, dpi: 250 })
    expect(seen).toEqual([250])
  })
  it('retries once at the fallback dpi', async () => {
    const seen: number[] = []
    const r = await renderWithFallback(300, 150, async (d) => {
      seen.push(d)
      if (d > 150) throw new Error('canvas too large')
      return 'ok'
    })
    expect(r).toEqual({ value: 'ok', dpi: 150 })
    expect(seen).toEqual([300, 150])
  })
  it('throws the first error when the retry fails too', async () => {
    let n = 0
    await expect(
      renderWithFallback(200, 150, async () => {
        throw new Error(n++ ? 'second' : 'first')
      }),
    ).rejects.toThrow('first')
    expect(n).toBe(2)
  })
  it('does not retry without a lower fallback', async () => {
    let n = 0
    const fail = async () => {
      n++
      throw new Error('x')
    }
    await expect(renderWithFallback(150, 150, fail)).rejects.toThrow('x')
    await expect(renderWithFallback(200, undefined, fail)).rejects.toThrow('x')
    expect(n).toBe(2)
  })
})
