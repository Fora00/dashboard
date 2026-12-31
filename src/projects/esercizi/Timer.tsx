import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { MUTED } from '../../components/text'
import { useWakeLock } from '../../lib/useWakeLock'

const STEP = 5
const MIN = 5
const MAX = 600

const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** A short beep and a vibration, where the device can: the context is opened by the tap on Avvia (iOS asks for that). */
function ring(audio: AudioContext | null) {
  navigator.vibrate?.([200, 100, 200])
  if (!audio || audio.state !== 'running') return
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.value = 880
  volume.gain.value = 0.2
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 0.4)
}

interface Props {
  /** Default duration; adjustable while the timer is not running. */
  seconds: number
  /** Count one side, then the other. */
  perSide?: boolean
  /** Name of what is timed, for screen readers. */
  label?: string
}

/** Countdown that counts from timestamps, so it stays right when the screen locks or the tab sleeps. Nothing saved. */
export function Timer({ seconds, perSide = false, label = 'Timer' }: Props) {
  const [duration, setDuration] = useState(seconds)
  const [left, setLeft] = useState(seconds * 1000)
  /** When the running countdown ends; null = not running. */
  const [endAt, setEndAt] = useState<number | null>(null)
  const [side, setSide] = useState<1 | 2>(1)
  const [message, setMessage] = useState('')
  const audio = useRef<AudioContext | null>(null)
  const running = endAt !== null
  useWakeLock(running)

  useEffect(() => () => void audio.current?.close().catch(() => {}), [])

  useEffect(() => {
    if (endAt === null) return
    const tick = () => {
      const rest = endAt - Date.now()
      if (rest > 0) return setLeft(rest)
      clearInterval(timer)
      setEndAt(null)
      ring(audio.current)
      if (perSide && side === 1) {
        setSide(2)
        setLeft(duration * 1000)
        setMessage('Primo lato finito: cambia lato.')
      } else {
        setLeft(0)
        setMessage('Tempo finito.')
      }
    }
    const timer = setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [endAt, duration, perSide, side])

  const reset = (next = duration) => {
    setDuration(next)
    setLeft(next * 1000)
    setEndAt(null)
    setSide(1)
    setMessage('')
  }

  const start = () => {
    try {
      audio.current ??= new AudioContext()
      void audio.current.resume().catch(() => {})
    } catch {
      // No sound here: the end is still shown.
    }
    // From a finished countdown, Avvia starts again from the first side.
    const from = left > 0 ? left : duration * 1000
    if (left <= 0) setSide(1)
    setLeft(from)
    setMessage('')
    setEndAt(Date.now() + from)
  }

  const pause = () => {
    if (endAt === null) return
    setLeft(Math.max(0, endAt - Date.now()))
    setEndAt(null)
  }

  return (
    <div
      role="group"
      aria-label={label}
      className="mt-3 rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-700 dark:bg-slate-800"
    >
      {perSide && <p className={MUTED}>{side === 1 ? 'Primo lato' : 'Secondo lato'}</p>}
      <p role="timer" className="text-5xl font-semibold tabular-nums">
        {clock(left)}
      </p>
      <p aria-live="assertive" className="min-h-6 font-semibold">
        {message}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="ghost"
          aria-label={`${STEP} secondi in meno`}
          disabled={running || duration <= MIN}
          onClick={() => reset(Math.max(MIN, duration - STEP))}
        >
          −{STEP} s
        </Button>
        <Button className="min-w-28" onClick={running ? pause : start}>
          {running ? 'Pausa' : 'Avvia'}
        </Button>
        <Button variant="ghost" onClick={() => reset()}>
          Azzera
        </Button>
        <Button
          variant="ghost"
          aria-label={`${STEP} secondi in più`}
          disabled={running || duration >= MAX}
          onClick={() => reset(Math.min(MAX, duration + STEP))}
        >
          +{STEP} s
        </Button>
      </div>
    </div>
  )
}
