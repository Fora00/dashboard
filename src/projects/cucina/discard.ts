import { confirm } from '../../lib/confirm'

/** True when the form can close: nothing was typed, or the owner agrees to lose it. */
export async function mayDiscard(changed: boolean): Promise<boolean> {
  return !changed || confirm({ title: 'Scartare le modifiche?', confirmLabel: 'Scarta', danger: true })
}
