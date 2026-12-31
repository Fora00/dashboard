import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// The one countdown of the project: the timer on an exercise (Timer.tsx) and the guided workout (workout/RunPage.tsx).

export const clock = (ms: number): string => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Milliseconds left until `endAt` (null = not running: 0). Counted from timestamps, so it stays right when the screen
 *  locks or the tab sleeps. `onEnd` runs once per `endAt`, also when the end passed while the page was hidden. */
export function useCountdown(endAt: number | null, onEnd: () => void): number {
  const [now, setNow] = useState(() => Date.now())
  const end = useRef(onEnd)
  useEffect(() => {
    end.current = onEnd
  })
  // Layout: the first tick comes before the paint, so a new countdown never flashes the old time.
  useLayoutEffect(() => {
    if (endAt === null) return
    const tick = () => {
      const at = Date.now()
      setNow(at)
      if (at < endAt) return
      stop()
      end.current()
    }
    const timer = setInterval(tick, 200)
    const stop = () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
    document.addEventListener('visibilitychange', tick)
    tick()
    return stop
  }, [endAt])
  return endAt === null ? 0 : Math.max(0, endAt - now)
}

let audio: AudioContext | null = null

/** Call inside a tap (Avvia, Comincia…): iOS lets a page sound only after one. Without sound the end is still shown. */
export function allowSound(): void {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
  } catch {
    // No sound here.
  }
}

/** A short beep and a vibration, where the device can. */
export function ring(): void {
  navigator.vibrate?.([200, 100, 200])
  if (audio?.state !== 'running') return
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.value = 880
  volume.gain.value = 0.2
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 0.4)
}

/** The page with the timer is gone. */
export function endSound(): void {
  void audio?.close().catch(() => {})
  audio = null
}
