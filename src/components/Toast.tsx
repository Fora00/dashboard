import type { ComponentProps } from 'react'

interface Props extends ComponentProps<'div'> {
  error?: boolean
}

/** The one floating pill at the bottom of the screen (.toast in design/ds.css). Its buttons are styled there too. */
export function Toast({ error = false, className = '', ...rest }: Props) {
  return <div role={error ? 'alert' : 'status'} className={`toast ${error ? 'error' : ''} ${className}`} {...rest} />
}

export function ToastClose({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Chiudi" onClick={onClick} className="close">
      <span aria-hidden="true">✕</span>
    </button>
  )
}
