import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { MeResponse } from '../api/types'
import { useSite } from '../site/useSite'
import { Field } from '../ui/Field'
import { Logo } from '../ui/Logo'
import ui from '../ui/ui.module.css'
import styles from './AuthLayout.module.css'
import { safeNext } from './safeNext'
import { meKey } from './useMe'

const schema = z.object({
  email: z.string().trim().min(1, 'Podaj adres e-mail.'),
  password: z.string().min(1, 'Podaj hasło.'),
})
type Form = z.infer<typeof schema>

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const site = useSite()
  const [message, setMessage] = useState<string>()
  const { register, handleSubmit, formState } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async (form) => {
    setMessage(undefined)
    try {
      const me = await apiFetch<MeResponse>('/api/auth/login', { method: 'POST', json: form })
      queryClient.clear() // dane poprzedniego konta (np. po wygaśnięciu sesji) nie mogą mignąć nowemu
      queryClient.setQueryData(meKey, me)
      navigate(safeNext(params.get('dalej')), { replace: true })
    } catch (e) {
      setMessage(e instanceof ApiError ? e.detail : 'Nie udało się zalogować. Spróbuj ponownie.')
    }
  })

  return (
    <div className={styles.tlo}>
      <div>
        <Link to="/" className={styles.logo}><Logo /></Link>
        <div className={styles.karta}>
          <h1>Zaloguj się</h1>
          <p className={ui.male}>Wróć do swoich lekcji i kursów.</p>
          <form onSubmit={onSubmit} noValidate>
            <Field label="E-mail" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
            <Field label="Hasło" type="password" autoComplete="current-password" {...register('password')} error={formState.errors.password?.message} />
            {message && <p role="alert" className={ui.komunikat}>{message}</p>}
            <button type="submit" className={ui.przycisk} disabled={formState.isSubmitting}>Zaloguj się</button>
          </form>
          {site?.contactEmail && <p className={`${styles.zmiana} ${ui.male}`}>Nie pamiętasz hasła? Napisz: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></p>}
          <p className={styles.zmiana}>Nie masz konta? <Link to={`/rejestracja${params.size ? `?${params}` : ''}`}>Załóż je za darmo</Link></p>
        </div>
      </div>
    </div>
  )
}
