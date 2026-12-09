import { forwardRef, useId, type InputHTMLAttributes } from 'react'
import ui from './ui.module.css'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

/** Pole formularza z etykietą i błędem powiązanym przez aria-describedby. */
export const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, error, ...input }, ref) {
  const id = useId()
  return (
    <div className={ui.pole}>
      <label htmlFor={id}>{label}</label>
      <input id={id} ref={ref} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-blad` : undefined} {...input} />
      {error && <span id={`${id}-blad`} className={ui.bladPola}>{error}</span>}
    </div>
  )
})
