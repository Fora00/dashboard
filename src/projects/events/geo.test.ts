import { describe, expect, it } from 'vitest'
import { NEAR_MINUTES, driveLabel, driveMinutes, isNear, outsideSourceCities, tooFarForCategory } from './distance'
import { travelFrom, travelLabel } from './travel'
import { DEFAULT_ZONES, inZones, isSourceHome, zoneOf } from './zones'

describe('distance from Rovereto', () => {
  it('knows towns, ignoring case, accents and parenthesised suffixes', () => {
    expect(driveMinutes('Trento')).toBe(25)
    expect(driveMinutes('Baselga di Piné')).toBe(50)
    expect(driveMinutes('Peschiera del Garda (VR)')).toBe(75)
  })
  it('has no answer for unknown or generic places', () => {
    expect(driveMinutes('Trentino')).toBeNull()
    expect(isNear({ city: 'Online' })).toBe(false)
  })
  it('near means at most as far as Baselga di Pinè', () => {
    expect(NEAR_MINUTES).toBe(50)
    expect(isNear({ city: 'Baselga di Pinè' })).toBe(true)
    expect(isNear({ city: 'Bedollo' })).toBe(false)
  })
  it('labels the time', () => {
    expect(driveLabel('Padova')).toBe('1 h 40')
    expect(driveLabel('Rovereto')).toBe('')
  })
  it('theatre is only worth about an hour; an unknown town is kept', () => {
    expect(tooFarForCategory({ city: 'Trento', category: 'theatre' })).toBe(false)
    expect(tooFarForCategory({ city: 'Verona', category: 'theatre' })).toBe(true)
    expect(tooFarForCategory({ city: 'Padova', category: 'concerts' })).toBe(false)
    expect(tooFarForCategory({ city: 'Trentino', category: 'theatre' })).toBe(false)
  })
  it('keeps Ludimus to Trento, Rovereto and Piné, and leaves other sources alone', () => {
    for (const city of ['Trento', 'Baselga di Piné', 'Baselga di Pinè'])
      expect(outsideSourceCities({ source: 'ludimus', city })).toBe(false)
    for (const city of ['Arco', 'Trentino']) expect(outsideSourceCities({ source: 'ludimus', city })).toBe(true)
    expect(outsideSourceCities({ source: 'comune-trento', city: 'Arco' })).toBe(false)
  })
})

describe('travel hint', () => {
  it('looks a town up and picks the nearer origin', () => {
    expect(travelFrom('Bolzano')).toEqual({ origin: 'Trento', minutes: 45 })
    expect(travelFrom('verona (VR)')).toEqual({ origin: 'Rovereto', minutes: 65 })
    expect(travelFrom('Ala')?.origin).toBe('Rovereto')
    expect(travelFrom('Pergine Valsugana')?.origin).toBe('Trento')
  })
  it('has no hint for Trento, Rovereto, online or unknown towns', () => {
    for (const city of ['Trento', 'Rovereto', 'Online', 'Atlantide', '']) {
      expect(travelFrom(city)).toBeNull()
      expect(travelLabel({ city })).toBe('')
    }
  })
})

describe('zones', () => {
  it('Trento and Rovereto are the default; no zone picked = every zone', () => {
    expect(DEFAULT_ZONES).toEqual(['trento', 'rovereto'])
    expect(inZones({ city: 'Trento' }, DEFAULT_ZONES)).toBe(true)
    expect(inZones({ city: 'Pergine Valsugana' }, DEFAULT_ZONES)).toBe(false)
    expect(inZones({ city: 'Padova', area: 'veneto' }, [])).toBe(true)
  })
  it('groups Trentino towns by valley, ignoring accents and spelling', () => {
    expect(zoneOf({ city: 'Baselga di Piné' })).toBe('trento-dintorni')
    expect(zoneOf({ city: 'Revò' })).toBe('valli-nord')
    expect(zoneOf({ city: 'Riva del Garda' })).toBe('sud')
    expect(zoneOf({ city: 'Borgo Valsugana' })).toBe('valsugana')
  })
  it('puts unknown Trentino places in altro and other regions by their area', () => {
    expect(zoneOf({ city: 'Trentino' })).toBe('altro')
    expect(zoneOf({ city: 'Padova', area: 'veneto' })).toBe('veneto')
    expect(zoneOf({ city: 'Bologna', area: 'emilia-romagna' })).toBe('lontano')
  })
  it('keeps Ludimus in Piné as a default place', () => {
    expect(isSourceHome({ source: 'ludimus', city: 'Baselga di Piné' })).toBe(true)
    expect(isSourceHome({ source: 'ludimus', city: 'Arco' })).toBe(false)
  })
})
