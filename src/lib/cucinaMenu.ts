import type { CucinaRecipe } from './db'

/** In the Menu now (CU14). On its own, with no database import: recipes.ts stays pure. */
export const inMenu = (r: Pick<CucinaRecipe, 'menuFrom' | 'menuTo'>): boolean =>
  r.menuFrom !== null && r.menuTo === null
