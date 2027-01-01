// Heads (/heads), a trial (ROADMAP "Heads", step 1): the formats of a card and of a dilemma.

/** The working name, as in lib/projects.ts and the route: the page reads it from here. */
export const HEADS_NAME = 'Heads'

export const CARD_HEADS = ['ideas', 'history', 'business'] as const
export type CardHead = (typeof CARD_HEADS)[number]
export const HEAD_LABEL: Record<CardHead | 'dilemmas', string> = {
  ideas: '💡 Ideas',
  history: '🏺 History',
  business: '🏭 Business',
  dilemmas: '⚖️ Dilemmas',
}

/** Where the facts come from: a page or paper really opened on `checked`. */
export interface Source {
  title: string
  url: string
  checked: string
}

export interface HeadsCard {
  /** '<head>-<slug>', never changed: what was kept is stored by id. */
  id: string
  head: CardHead
  /** At most 10 words. */
  headline: string
  /** 2-3 short paragraphs. */
  body: string[]
  tryToday: string
  sources: Source[]
  /** History only: the year it happened, negative = BC. Cards come in this order. */
  year?: number
}

export interface DilemmaChoice {
  id: string
  label: string
  tradeOffs: string
  /** What tends to follow, after the first effect. */
  secondOrder: string
  model: string
}

/** No right answer: every choice has its own trade-offs. */
export interface Dilemma {
  id: string
  title: string
  scene: string[]
  question: string
  choices: DilemmaChoice[]
  sources: Source[]
}

export interface HeadsContent {
  cards: HeadsCard[]
  dilemmas: Dilemma[]
}
