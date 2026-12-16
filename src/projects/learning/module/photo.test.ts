import { describe, expect, it } from 'vitest'
import { fitPhoto as fitWithin, MAX_PHOTO_SIDE } from './photo'

describe('fitWithin', () => {
  it('scales the long side down to the max, keeping the aspect ratio', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: MAX_PHOTO_SIDE, height: 1200 })
  })

  it('never upscales and guards bad sizes', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(0, 100)).toEqual({ width: 0, height: 0 })
    expect(fitWithin(Number.NaN, 100)).toEqual({ width: 0, height: 0 })
  })
})
