import * as Popover from '@radix-ui/react-popover'
import { useRef, useState } from 'react'
import ui from '../../ui/ui.module.css'
import styles from './Edit.module.css'

const hints = ['więcej pracy w parach', 'krócej', 'bez ruchu po sali', 'wersja online', 'trudniej']

/** „Wygeneruj od nowa”: uwaga lektora, szybkie podpowiedzi i informacja o limicie poprawek. */
export function RegeneratePopover({ label, title, note: subtitle, remaining, disabled, onSubmit }: {
  label: string; title: string; note: string; remaining: number; disabled: boolean; onSubmit: (note: string) => Promise<string | undefined>
}) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const sending = useRef(false)

  async function submit() {
    if (sending.current) return // podwójne kliknięcie: jedno żądanie, jedna poprawka z limitu
    sending.current = true
    const problem = await onSubmit(note.trim())
    sending.current = false
    if (problem) setError(problem)
    else { setOpen(false); setNote(''); setError(undefined) }
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild><button type="button" disabled={disabled}>{label}</button></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={styles.popover} align="end" sideOffset={6} aria-label={title}>
          <h4>{title}</h4>
          <div className={ui.male}>{subtitle}</div>
          <label>Co zmienić?
            <textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="np. Moja grupa nie lubi chodzić po sali" />
          </label>
          <div className={styles.szybkie}>
            {hints.map((h) => <button key={h} type="button" onClick={() => setNote((n) => (n.trim() ? `${n.trim()}, ${h}` : h))}>{h}</button>)}
          </div>
          {error && <p role="alert" className={ui.bladPola}>{error}</p>}
          <div className={styles.akcje}>
            <span className={ui.male}>{remaining > 0 ? `Zużyje 1 z ${remaining} pozostałych poprawek` : 'Wykorzystano limit poprawek tej lekcji'}</span>
            <button type="button" className={ui.przycisk} disabled={remaining <= 0} onClick={() => void submit()}>Przygotuj nową wersję</button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
