// Small helpers of the zine editor: numbers, random, DOM building.

export const MM = 96 / 25.4

export const uid = () => Math.random().toString(36).slice(2, 10)

export const r1 = (n: number) => Math.round(n * 10) / 10

export const r2 = (n: number) => Math.round(n * 100) / 100

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export const seed = () => Math.floor(Math.random() * 1e9)

export function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Kid = Node | string | number | null | undefined | false | Kid[]

export type Attrs = Record<string, unknown> | null

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v)
    else if (k === 'value') (e as HTMLInputElement).value = String(v as string | number)
    else if (k === 'checked') (e as HTMLInputElement).checked = !!v
    else e.setAttribute(k, v === true ? '' : String(v as string | number))
  }
  const flat = (kids as unknown[]).flat(Infinity) as (Node | string | number | null | undefined | false)[]
  for (const k of flat) if (k != null && k !== false) e.append(typeof k === 'object' ? k : String(k))
  return e
}

export const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image()
    i.onload = () => res(i)
    i.onerror = rej
    i.src = src
  })

export const colorVar = (k: string) => (k === 'paper' ? 'var(--paper)' : `var(--c-${k})`)

export const hex2rgb = (hx: string) => {
  const n = parseInt(hx.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}

export const target = <T extends HTMLElement = HTMLInputElement>(e: Event) => e.target as T

export const ctx2d = (c: HTMLCanvasElement) => {
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('canvas 2d non disponibile')
  return ctx
}

export const isTouchDevice = () => navigator.maxTouchPoints > 0
