import { describe, expect, it } from 'vitest'
import { EXERCISES } from './exercises'
import { bandText, canDo, equipmentText, gearSummary, sanitizeGear, NO_GEAR, weightText, type Gear } from './gear'

const home: Gear = { loops: ['corto'], hardness: { lungo: [], corto: ['medio', 'duro'] }, bells: [12, 16, 20] }
const w = { start: 12, note: 'Nota.' }

describe('gear', () => {
  it('nothing chosen shows everything, no equipment leaves bodyweight', () => {
    expect(EXERCISES.every((e) => canDo(null, e))).toBe(true)
    const left = EXERCISES.filter((e) => canDo(NO_GEAR, e))
    expect(left.length).toBeGreaterThan(0)
    expect(left.every((e) => e.equipment === 'corpo')).toBe(true)
  })
  it('a short loop opens some band exercises, a long one all', () => {
    const bands = EXERCISES.filter((e) => e.equipment === 'elastico')
    const short = bands.filter((e) => canDo(home, e))
    expect(short.length).toBeGreaterThan(0)
    expect(short.length).toBeLessThan(bands.length)
    expect(bands.every((e) => canDo({ ...NO_GEAR, loops: ['lungo'] }, e))).toBe(true)
  })
  it('only band exercises have a loop length and a hardness', () => {
    for (const e of EXERCISES) {
      if (e.shortLoop) expect(e.equipment, e.id).toBe('elastico')
      expect(Boolean(e.band), e.id).toBe(e.equipment === 'elastico')
    }
    expect(equipmentText({ equipment: 'elastico', shortLoop: true })).toBe('Elastico: anello lungo o corto')
  })
  it('the weight follows what the person has', () => {
    expect(weightText(w, null)).toBe('Comincia con circa 12 kg. Nota.')
    expect(weightText(w, home)).toBe('Comincia con 12 kg, più avanti 16 e 20. Nota.')
    expect(weightText({ ...w, start: 8 }, home)).toContain('più leggero è da 12 kg, più degli 8')
    expect(weightText({ ...w, max: 12 }, home)).toBe('Comincia con 12 kg. Nota.')
    expect(weightText({ ...w, max: 12 }, { ...NO_GEAR, bells: [20] })).toContain('troppo pesanti')
  })
  it('the band follows what the person has and fits the exercise', () => {
    expect(bandText({ band: 'medio' }, null)).toBe('Comincia con uno medio.')
    expect(bandText({ band: 'medio', shortLoop: true }, home)).toBe('Comincia con quello medio, più avanti duro.')
    expect(bandText({ band: 'leggero', shortLoop: true }, home)).toContain('più morbido è medio')
    // The short bands do not count where only a long one fits.
    expect(bandText({ band: 'medio' }, home)).toBe('Comincia con uno medio.')
  })
  it('summary and stored value', () => {
    expect(gearSummary(home)).toBe('elastico corto (medio e duro), kettlebell 12, 16 e 20 kg')
    expect(gearSummary(NO_GEAR)).toBe('solo corpo libero')
    expect(sanitizeGear({ loops: ['corto', 'x'], bells: [20, 12, 13] })).toEqual({
      ...NO_GEAR,
      loops: ['corto'],
      bells: [12, 20],
    })
    expect(sanitizeGear('x')).toBeNull()
    expect(sanitizeGear(home)).toEqual(home)
  })
})
