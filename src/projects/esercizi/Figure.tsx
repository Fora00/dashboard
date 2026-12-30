// The exercise drawings: one simple figure, drawn from the joints in exercises.ts. Inline SVG, so it
// works offline and follows the text colour in dark mode.
import { ARM, BELL, bellBall, FLOOR, jointOf, LEG } from './skeleton'
import type { HandPose, Limb, Pose, Position, Pt } from './types'

const pts = (list: readonly Pt[]) => list.map((p) => p.join(',')).join(' ')
/** Equipment colour: bands and kettlebells. */
const BAND = 'text-orange-500 dark:text-orange-400'
const MOVE = 'text-sky-600 dark:text-sky-400'

function Arrow({ from, to }: { from: Pt; to: Pt }) {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0])
  const tip = (d: number): Pt => [to[0] - 6 * Math.cos(a + d), to[1] - 6 * Math.sin(a + d)]
  return (
    <g className={MOVE} strokeWidth="2.5">
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
      <polyline points={pts([tip(0.6), to, tip(-0.6)])} />
    </g>
  )
}

function Bell({ bell }: { bell: { at: Pt; angle?: number } }) {
  const [cx, cy] = bellBall(bell)
  return (
    <g className={BAND}>
      {/* The handle: a ring around the hand, drawn pointing down and turned with the ball. */}
      <path
        d="M-5 8 L-5.5 1 Q-5.5 -3 0 -3 Q5.5 -3 5.5 1 L5 8"
        transform={`translate(${bell.at.join(' ')}) rotate(${(bell.angle ?? 90) - 90})`}
        strokeWidth="3"
      />
      <circle cx={cx} cy={cy} r={BELL.r} fill="currentColor" stroke="none" />
    </g>
  )
}

function Body({ pose }: { pose: Pose }) {
  const { shoulder, hip, head } = pose
  const front = pose.view === 'front'
  // Front view: shoulders and hips have a width; the first limb is the one on the left of the screen.
  const root = (at: Pt, i: number, half: number): Pt => (front ? [at[0] + (i === 0 ? -half : half), at[1]] : at)
  const arm = (l: Limb, i: number) => {
    const from = root(shoulder, i, 13)
    const h = pose.hands?.[i]
    const t = ((h ?? 0) * Math.PI) / 180
    return (
      <>
        <polyline points={pts([from, jointOf(from, l, ARM), l.end])} strokeWidth="6" />
        {h !== undefined && (
          <line
            x1={l.end[0]}
            y1={l.end[1]}
            x2={l.end[0] + 9 * Math.cos(t)}
            y2={l.end[1] + 9 * Math.sin(t)}
            strokeWidth="5"
          />
        )}
      </>
    )
  }
  const leg = (l: Limb, i: number) => {
    const from = root(hip, i, 7)
    const t = ((pose.toes?.[i] ?? 0) * Math.PI) / 180
    const toe: Pt = [l.end[0] + 9 * Math.cos(t), l.end[1] + 9 * Math.sin(t)]
    return (
      <>
        <polyline points={pts([from, jointOf(from, l, LEG), l.end])} strokeWidth="7.5" />
        <line x1={l.end[0]} y1={l.end[1]} x2={toe[0]} y2={toe[1]} strokeWidth="5" />
      </>
    )
  }
  const mid: Pt = [(shoulder[0] + hip[0]) / 2, (shoulder[1] + hip[1]) / 2 + (pose.spine ?? 0) * 2]
  return (
    <>
      {/* The far side, lighter, behind the body. */}
      {!front && (
        <g opacity="0.45">
          {pose.legs[1] && leg(pose.legs[1], 1)}
          {pose.arms[1] && arm(pose.arms[1], 1)}
        </g>
      )}
      {front ? (
        <path
          d={`M${shoulder[0] - 13} ${shoulder[1]} H${shoulder[0] + 13} L${hip[0] + 7} ${hip[1]} H${hip[0] - 7} Z`}
          fill="currentColor"
          strokeWidth="6"
        />
      ) : (
        <path d={`M${shoulder.join(' ')} Q${mid.join(' ')} ${hip.join(' ')}`} strokeWidth="12" />
      )}
      <line x1={shoulder[0]} y1={shoulder[1]} x2={head[0]} y2={head[1]} strokeWidth="5" />
      <circle cx={head[0]} cy={head[1]} r="8.5" fill="currentColor" stroke="none" />
      {pose.legs[0] && leg(pose.legs[0], 0)}
      {front && pose.legs[1] && leg(pose.legs[1], 1)}
      {/* A thin gap keeps the near arm readable over the trunk. */}
      {(front ? pose.arms : pose.arms.slice(0, 1)).map((l, i) => (
        <g key={i}>
          <g className="text-white dark:text-slate-800" strokeWidth="9">
            <polyline
              points={pts([root(shoulder, i, 13), jointOf(root(shoulder, i, 13), l, ARM), l.end])}
              strokeWidth="9"
            />
          </g>
          {arm(l, i)}
        </g>
      ))}
    </>
  )
}

/** Finger roots on the palm and fingertips closed / open, thumb first. */
const FINGERS: readonly { root: Pt; closed: Pt; open: Pt }[] = [
  { root: [80, 98], closed: [90, 47], open: [46, 66] },
  { root: [86, 76], closed: [95, 40], open: [72, 24] },
  { root: [96, 73], closed: [101, 37], open: [97, 14] },
  { root: [106, 75], closed: [107, 40], open: [122, 20] },
  { root: [115, 80], closed: [112, 46], open: [144, 36] },
]

function Hand({ open }: HandPose) {
  const tips = FINGERS.map((f): Pt => [
    f.closed[0] + (f.open[0] - f.closed[0]) * open,
    f.closed[1] + (f.open[1] - f.closed[1]) * open,
  ])
  // The band sits a little below the fingertips.
  const loop = FINGERS.map((f, i): Pt => {
    const tip = tips[i] ?? f.closed
    return [tip[0] + (f.root[0] - tip[0]) * 0.18, tip[1] + (f.root[1] - tip[1]) * 0.18]
  })
  return (
    <>
      <path
        d="M90 134 V112 L82 98 L86 76 L96 73 L106 75 L115 80 L113 104 L109 112 V134 Z"
        fill="currentColor"
        strokeWidth="8"
      />
      {FINGERS.map((f, i) => (
        <polyline key={i} points={pts([f.root, tips[i] ?? f.closed])} strokeWidth="8.5" />
      ))}
      <polygon points={pts(loop)} className={BAND} strokeWidth="3.5" />
      {open > 0.5 && (
        <>
          <Arrow from={[42, 50]} to={[28, 40]} />
          <Arrow from={[152, 28]} to={[166, 18]} />
        </>
      )}
    </>
  )
}

export function Figure({ position, name }: { position: Position; name: string }) {
  const { pose, label } = position
  return (
    <svg
      viewBox="0 0 200 140"
      role="img"
      aria-label={`${name}: ${label}`}
      data-testid="exercise-figure"
      className="h-auto w-full text-slate-700 dark:text-slate-200"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {pose.view === 'hand' ? (
        <Hand {...pose} />
      ) : (
        <>
          {/* Lying down, seen from above: a mat, or the figure would look upright. */}
          {pose.above && (
            <rect x="22" y="4" width="156" height="133" rx="8" fill="currentColor" stroke="none" opacity="0.1" />
          )}
          {!pose.above && <line x1="12" y1={FLOOR + 3} x2="188" y2={FLOOR + 3} strokeWidth="1.5" opacity="0.35" />}
          {pose.seat && (
            <path
              d={`M${pose.seat[0] - 14} ${FLOOR + 3} V${pose.seat[1]} H${pose.seat[0] + 14} V${FLOOR + 3}`}
              strokeWidth="3"
              opacity="0.35"
            />
          )}
          {pose.wall !== undefined && (
            <line x1={pose.wall} y1="8" x2={pose.wall} y2={FLOOR + 3} strokeWidth="3" opacity="0.35" />
          )}
          <Body pose={pose} />
          {pose.bands?.map((b, i) => (
            <polyline key={i} points={pts(b)} className={BAND} strokeWidth="3.5" />
          ))}
          {pose.bells?.map((b, i) => (
            <Bell key={i} bell={b} />
          ))}
          {pose.arrows?.map(([from, to], i) => (
            <Arrow key={i} from={from} to={to} />
          ))}
        </>
      )}
    </svg>
  )
}
