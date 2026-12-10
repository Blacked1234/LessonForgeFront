import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { apiFetch } from '../../api/client'
import { ApiError } from '../../api/errors'
import { Field } from '../../ui/Field'
import ui from '../../ui/ui.module.css'
import styles from './Edit.module.css'

/** Sesja wygasła w trakcie edycji: logowanie bez opuszczania strony, żeby nie zgubić zmian. */
export function ReloginDialog({ open, onLoggedIn, onClose }: { open: boolean; onLoggedIn: () => void; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(undefined)
    try {
      await apiFetch('/api/auth/login', { method: 'POST', json: { email, password } })
      setPassword('')
      onLoggedIn()
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Nie udało się zalogować.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.nakladka} />
        <Dialog.Content className={styles.okno}>
          <Dialog.Title asChild><h2>Sesja wygasła</h2></Dialog.Title>
          <Dialog.Description className={ui.male}>Twoje zmiany są bezpieczne w tym oknie. Zaloguj się, a zapiszemy je od razu.</Dialog.Description>
          <form onSubmit={submit}>
            <Field label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Field label="Hasło" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p role="alert" className={ui.komunikat}>{error}</p>}
            <div className={styles.akcje}>
              <button type="button" className={ui.link} onClick={onClose}>Nie teraz</button>
              <button type="submit" className={ui.przycisk} disabled={busy}>Zaloguj i zapisz</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
