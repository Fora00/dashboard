// Rendering one PDF sheet can throw on an iPhone (canvas too large, out of memory: getContext or toBlob
// give nothing back). Retry once at a lower resolution instead of failing the whole PDF (pure, tested).

/** Lower resolution for the one retry of a sheet that failed to render. */
export const FALLBACK_DPI = 150

/** Runs `render(dpi)`; if it throws and `fallback` is lower, runs it once more at `fallback`. Returns the
 *  value and the dpi it was made at. A second failure (or no lower fallback) throws the first error. */
export async function renderWithFallback<T>(
  dpi: number,
  fallback: number | undefined,
  render: (dpi: number) => Promise<T>,
): Promise<{ value: T; dpi: number }> {
  try {
    return { value: await render(dpi), dpi }
  } catch (err) {
    if (fallback == null || fallback >= dpi) throw err
    try {
      return { value: await render(fallback), dpi: fallback }
    } catch {
      throw err
    }
  }
}
