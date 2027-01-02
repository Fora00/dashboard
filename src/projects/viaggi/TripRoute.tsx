import { useState } from 'react'
import { Button } from '../../components/Button'
import { MUTED } from '../../components/text'
import { ExternalLink } from './ExternalLink'
import type { Trip, TripPlace } from './trips'

const at = (p: TripPlace) => `${p.lat},${p.lon}`
const placeUrl = (p: TripPlace) => `https://www.google.com/maps/search/?api=1&query=${at(p)}`

const letter = (i: number) => String.fromCharCode(65 + i)

/** Walking directions through the places (Google Maps takes at most 9 between the two ends). */
function walkUrl(places: TripPlace[]) {
  const points = places.map(at)
  const q = new URLSearchParams({
    api: '1',
    travelmode: 'walking',
    origin: points[0] ?? '',
    destination: points.at(-1) ?? '',
    waypoints: points.slice(1, -1).join('|'),
  })
  return `https://www.google.com/maps/dir/?${q}`
}

function PlaceEntry({ place, mark }: { place: TripPlace; mark: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-rose-700 text-sm font-semibold text-white">
        {mark}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{place.title}</h3>
        {place.walk && <p className={MUTED}>{place.walk} min a piedi dalla tappa prima</p>}
        <p>{place.text}</p>
        {place.recheck && <p className="text-sm text-amber-800 dark:text-amber-200">⚠️ {place.recheck}</p>}
        <ExternalLink href={placeUrl(place)}>Apri in Maps</ExternalLink>
      </div>
    </li>
  )
}

/** The walk on a map drawn offline, then its stops in order; Google Maps only for the live directions. */
export function TripRoute({ route }: { route: Trip['route'] }) {
  const [zoomed, setZoomed] = useState(false)
  const { map, stops, extras } = route
  const box = zoomed ? map.center : [0, 0, map.width, map.height]
  // Pins and lines keep their size on the screen at both zooms.
  const unit = box[2] / 360
  const pins = [...stops.map((p, i) => ({ p, mark: String(i + 1) })), ...extras.map((p, i) => ({ p, mark: letter(i) }))]
  return (
    <div>
      <p>{route.about}</p>
      <svg
        viewBox={box.join(' ')}
        role="img"
        aria-label="Mappa del percorso a piedi, con le tappe numerate come nell’elenco"
        className="mt-3 w-full rounded-lg bg-slate-100 dark:bg-slate-800"
      >
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={map.streets} strokeWidth={1.5 * unit} className="stroke-slate-300 dark:stroke-slate-600" />
          <path d={map.mainStreets} strokeWidth={3 * unit} className="stroke-slate-300 dark:stroke-slate-600" />
          <path d={map.walks[0]} strokeWidth={3 * unit} className="stroke-sky-600 dark:stroke-sky-400" />
          <path
            d={map.walks[1]}
            strokeWidth={3 * unit}
            strokeDasharray={`${5 * unit} ${5 * unit}`}
            className="stroke-rose-600 dark:stroke-rose-400"
          />
        </g>
        {pins.map(({ p, mark }) => (
          <g
            key={mark}
            transform={`translate(${(p.lon - map.west) * map.xPerDegree} ${(map.north - p.lat) * map.yPerDegree}) scale(${unit})`}
          >
            <circle r={zoomed ? 10 : 7} className="fill-rose-700 stroke-white" strokeWidth={1.5} />
            <text textAnchor="middle" dy="0.35em" fontSize={zoomed ? 12 : 9} fontWeight={700} className="fill-white">
              {mark}
            </text>
          </g>
        ))}
      </svg>
      <p className={`mt-1 ${MUTED}`}>
        Linea continua: fino a pranzo. Tratteggiata: dopo pranzo. Funziona anche senza rete. © OpenStreetMap
        contributors
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button onClick={() => setZoomed(!zoomed)}>{zoomed ? 'Tutta la città' : 'Ingrandisci il centro'}</Button>
        <ExternalLink href={walkUrl(stops.slice(0, route.lunch))}>Indicazioni: mattina</ExternalLink>
        <ExternalLink href={walkUrl([...stops.slice(route.lunch - 1), ...stops.slice(0, 1)])}>
          Indicazioni: pomeriggio
        </ExternalLink>
      </div>
      <ol className="mt-4 space-y-4">
        {stops.map((p, i) => (
          <PlaceEntry key={p.title} place={p} mark={String(i + 1)} />
        ))}
      </ol>
      <p className="mt-3">Poi di nuovo in stazione: {route.backWalk} min a piedi.</p>
      <h3 className="mt-5 mb-3 font-semibold">Se avanza tempo, o se piove</h3>
      <ul className="space-y-4">
        {extras.map((p, i) => (
          <PlaceEntry key={p.title} place={p} mark={letter(i)} />
        ))}
      </ul>
    </div>
  )
}
