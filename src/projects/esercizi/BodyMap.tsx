// The body outline, front and back, with the muscles coloured: full = primary, light = secondary.
// Tapping a muscle is a shortcut: the same choice is always there as text (labels or the muscle select).
import { MUSCLE_LABELS, type Muscle } from './types'

type Side = 'front' | 'back'

/** Half a body (left of the screen), mirrored around x = 50. */
const OUTLINE =
  'M50 6 C43 6 40 11 41 18 C41 23 43 26 45 28 L45 33 C40 36 32 36 28 40 C24 45 24 54 22 64 C20 74 17 84 14 98 L12 108 C11 113 16 115 18 110 L22 98 C26 86 29 76 31 66 C33 76 34 84 33 94 C31 104 31 114 33 128 C34 140 34 148 34 158 C34 172 37 184 38 198 L35 206 C35 209 44 209 45 206 L46 190 C47 176 46 166 47 154 L50 116 Z'

const SHAPES: Record<Side, Partial<Record<Muscle, string>>> = {
  front: {
    trapezio: 'M45 31 L49 36 L36 38 C39 36 43 34 45 31 Z',
    spalle: 'M35 39 C28 39 26 45 26 53 C30 52 33 48 35 44 Z',
    petto: 'M49 41 L37 41 C35 46 33 50 34 55 C39 60 46 59 49 55 Z',
    bicipiti: 'M26 55 C30 54 32 51 32 54 C32 61 30 67 28 71 L23 69 C23 64 24 59 26 55 Z',
    avambracci: 'M22 72 L27 74 C25 82 22 89 20 95 L16 94 C17 86 19 79 22 72 Z',
    addome: 'M49 60 L42 61 C41 72 42 84 44 95 L49 99 Z',
    obliqui: 'M40 61 L34 58 C35 68 36 78 35 88 L42 94 C40 83 39 72 40 61 Z',
    'flessori-anca': 'M35 92 L47 101 L46 110 C41 107 36 102 34 97 Z',
    quadricipiti: 'M34 101 C37 106 40 109 42 111 C44 124 45 138 44 148 L36 147 C35 133 32 117 34 101 Z',
    tibiali: 'M36 154 L44.5 154 C45.5 165 45 176 43 187 L39.5 187 C37 176 35.5 165 36 154 Z',
    adduttori: 'M43.5 111 L49 115 C48.5 125 47.5 134 46 142 C46 130 45 120 43.5 111 Z',
  },
  back: {
    trapezio: 'M49 30 L46 32 C43 36 39 38 35 39 C40 46 45 56 49 68 Z',
    spalle: 'M33 39 C28 40 26 45 26 53 C29 51 32 47 34 43 Z',
    cuffia: 'M36 43 L43 54 C39 57 35 56 32 53 C33 50 35 47 36 43 Z',
    dorsali: 'M33 57 C37 60 41 59 44 58 L48 70 L44 83 C39 78 34 68 33 57 Z',
    tricipiti: 'M26 55 C29 54 31 51 31 54 C31 61 30 66 28 70 L23 69 C23 64 24 59 26 55 Z',
    'estensori-dita': 'M22 72 L27 74 C25 82 22 89 20 95 L16 94 C17 86 19 79 22 72 Z',
    lombari: 'M49 72 L45 85 L46 95 L49 97 Z',
    glutei: 'M49 99 L40 93 C34 97 32 105 34 113 C39 118 46 117 49 113 Z',
    femorali: 'M34 117 C39 120 44 120 48 117 C47 130 46 141 45 150 L36 150 C35 138 34 128 34 117 Z',
    polpacci: 'M36 155 L46 155 C47 166 46 175 44 182 L39 182 C36 173 35 164 36 155 Z',
  },
}

function Half({ side, primary, secondary, onPick }: Props & { side: Side }) {
  return (
    <>
      <path d={OUTLINE} className="fill-slate-200 dark:fill-slate-700" />
      {(Object.entries(SHAPES[side]) as [Muscle, string][]).map(([m, d]) => (
        <path
          key={m}
          d={d}
          data-muscle={m}
          onClick={onPick && (() => onPick(m))}
          className={`${onPick ? 'cursor-pointer' : ''} ${
            primary.includes(m)
              ? 'fill-rose-600 dark:fill-rose-500'
              : secondary.includes(m)
                ? 'fill-rose-300 dark:fill-rose-300/60'
                : 'fill-slate-300 dark:fill-slate-600'
          }`}
        >
          <title>{MUSCLE_LABELS[m]}</title>
        </path>
      ))}
    </>
  )
}

interface Props {
  primary: readonly Muscle[]
  secondary: readonly Muscle[]
  onPick?: ((m: Muscle) => void) | undefined
}

export function BodyMap(props: Props) {
  const names = [...props.primary, ...props.secondary].map((m) => MUSCLE_LABELS[m]).join(', ')
  return (
    <div className="mx-auto grid max-w-sm grid-cols-2 gap-4" data-testid="body-map">
      {(['front', 'back'] as const).map((side) => (
        <figure key={side}>
          <svg
            viewBox="8 2 84 210"
            role="img"
            aria-label={`Corpo visto ${side === 'front' ? 'davanti' : 'da dietro'}${names ? `. Evidenziati: ${names}` : ''}`}
            className="h-auto w-full"
          >
            <Half side={side} {...props} />
            <g transform="matrix(-1 0 0 1 100 0)">
              <Half side={side} {...props} />
            </g>
          </svg>
          <figcaption className="text-center text-xs text-slate-500 dark:text-slate-400">
            {side === 'front' ? 'Davanti' : 'Dietro'}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

/** Muscles that have a place on the outline (tested: all of them). */
export const DRAWN_MUSCLES: ReadonlySet<string> = new Set([...Object.keys(SHAPES.front), ...Object.keys(SHAPES.back)])
