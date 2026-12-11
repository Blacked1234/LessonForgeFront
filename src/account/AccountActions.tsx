import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import { Field } from '../ui/Field'
import { Modal } from '../ui/Modal'
import ui from '../ui/ui.module.css'
import styles from './AccountPage.module.css'

type Errors = { fields: Record<string, string>; general?: string }

function toErrors(e: unknown): Errors {
  if (!(e instanceof ApiError)) return { fields: {}, general: 'Nie udało się. Spróbuj ponownie.' }
  const fields = e.errors as Record<string, string>
  return Object.keys(fields).length > 0 ? { fields } : { fields: {}, general: e.detail }
}

export function ChangePassword() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [errors, setErrors] = useState<Errors>({ fields: {} })
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setDone(false); setErrors({ fields: {} })
    try {
      await apiFetch('/api/me/password', { method: 'POST', json: { currentPassword: current, newPassword: next } })
      setCurrent(''); setNext(''); setDone(true)
    } catch (err) {
      setErrors(toErrors(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.blok}>
      <h2>Hasło</h2>
      <form className={styles.haslo} onSubmit={submit}>
        <Field label="Obecne hasło" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.fields.currentPassword} />
        <Field label="Nowe hasło" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={errors.fields.newPassword} />
        {errors.general && <p role="alert" className={ui.komunikat}>{errors.general}</p>}
        <div className={styles.akcje}>
          <button type="submit" className={ui.cichy} disabled={busy || !current || !next}>Zmień hasło</button>
          <span className={ui.male} role="status">{done && 'Hasło zmienione. Inne urządzenia zostały wylogowane.'}</span>
        </div>
      </form>
    </section>
  )
}

export function DeleteAccount() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({ fields: {} })
  const [busy, setBusy] = useState(false)

  function close() { setOpen(false); setPassword(''); setErrors({ fields: {} }) }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErrors({ fields: {} })
    try {
      await apiFetch('/api/me/delete', { method: 'POST', json: { password } })
      navigate('/', { replace: true })
      queryClient.clear()
    } catch (err) {
      setErrors(toErrors(err))
      setBusy(false)
    }
  }

  return (
    <section className={styles.blok}>
      <h2>Usunięcie konta</h2>
      <p className={ui.male}>Usuwa kursy, lekcje, bank powtórek i wgrane pliki.</p>
      <div className={styles.akcje}><button type="button" className={ui.link} style={{ color: 'var(--blad)' }} onClick={() => setOpen(true)}>Usuń konto</button></div>
      <Modal alert open={open} onClose={close} title="Usunąć konto?"
        description="Znikną wszystkie Twoje kursy, lekcje, bank powtórek i pliki. Tego nie da się cofnąć. Jeśli chcesz zachować lekcje, najpierw pobierz je jako PDF.">
        <form onSubmit={submit}>
          <Field label="Hasło" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.fields.password} />
          {errors.general && <p role="alert" className={ui.komunikat}>{errors.general}</p>}
          <div className={styles.akcje} style={{ justifyContent: 'flex-end' }}>
            <button type="button" className={ui.link} onClick={close}>Anuluj</button>
            <button type="submit" className={ui.przycisk} style={{ background: busy || !password ? undefined : 'var(--blad)' }} disabled={busy || !password}>Usuń konto na zawsze</button>
          </div>
        </form>
      </Modal>
    </section>
  )
}
