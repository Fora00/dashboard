import type { ComponentProps } from 'react'
import { FOCUS_RING } from './focus'

export type ButtonVariant = 'primary' | 'ghost' | 'danger'

// Look: .btn in design/ds.css. The sizes stay utilities, so the ones a caller adds sort with them as before.
// Exported as plain class strings too, so non-React UI (the Zine editor builds its DOM by hand) uses the
// exact same look: buttonClass(), ICON_BUTTON.
const BUTTON_BASE = 'btn min-h-10 min-w-10 px-3.5 text-sm'

const styles: Record<ButtonVariant, string> = { primary: '', ghost: 'secondary', danger: 'danger' }

/** The <Button> classes for a variant, for markup built outside React. */
export function buttonClass(variant: ButtonVariant = 'primary'): string {
  return `${BUTTON_BASE} ${styles[variant]}`
}

/** Square 40px icon-only button (header actions, sheet close). */
export const ICON_BUTTON = `flex size-10 shrink-0 items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 active:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:active:bg-slate-700 ${FOCUS_RING}`

interface Props extends ComponentProps<'button'> {
  variant?: ButtonVariant
}

export function Button({ variant = 'primary', className = '', ...rest }: Props) {
  return <button className={`${buttonClass(variant)} ${className}`} {...rest} />
}
