import type { HeadsContent } from '../types'

/** Every head is its own lazy chunk, precached like the rest: it works offline. */
export async function loadContent(): Promise<HeadsContent> {
  const [ideas, history, business, dilemmas] = await Promise.all([
    import('./ideas'),
    import('./history'),
    import('./business'),
    import('./dilemmas'),
  ])
  return { cards: [...ideas.IDEAS, ...history.HISTORY, ...business.BUSINESS], dilemmas: dilemmas.DILEMMAS }
}
