import type { LifeEngineKey } from './db'

// The seven Life Engines (areas of life): keys and labels, shared by Life (monthly audit,
// life/model/engines.ts) and Habits (the engine a habit feeds).

export const ENGINES = [
  { key: 'physical-health', label: 'Physical Health' },
  { key: 'emotions', label: 'Emotions' },
  { key: 'mind', label: 'Mind' },
  { key: 'relationships', label: 'Relationships' },
  { key: 'career', label: 'Career' },
  { key: 'money', label: 'Money' },
  { key: 'environment', label: 'Environment' },
] as const satisfies readonly { key: LifeEngineKey; label: string }[]

export type EngineKey = LifeEngineKey

export function isEngineKey(v: unknown): v is EngineKey {
  return typeof v === 'string' && ENGINES.some((e) => e.key === v)
}

export function engineLabel(engine: EngineKey): string {
  return ENGINES.find((e) => e.key === engine)?.label ?? engine
}
