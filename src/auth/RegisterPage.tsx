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
  name: z.string().trim().min(1, 'Podaj imię albo nazwę, którą zobaczą inni lektorzy.'),
  email: z.string().trim().min(1, 'Podaj adres e-mail.'),
  inviteCode: z.string().optional(),
  password: z.string().min(10, 'Hasło musi mieć od 10 do 128 znaków.').max(128, 'Hasło musi mieć od 10 do 128 znaków.'),
})
type Form = z.infer<typeof schema>

export function RegisterPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const site = useSite()
  const [message, setMessage] = useState<string>()
  const { register, handleSubmit, formState, setError } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async (form) => {
    setMessage(undefined)
    try {
      const me = await apiFetch<MeResponse>('/api/auth/register', { method: 'POST', json: form })
      queryClient.clear()
      queryClient.setQueryData(meKey, me)
      navigate(safeNext(params.get('dalej')), { replace: true })
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length > 0) {
        for (const [field, text] of Object.entries(e.errors)) {
          if (field === 'name' || field === 'email' || field === 'password' || field === 'inviteCode') setError(field, { message: text })
        }
      } else {
        setMessage(e instanceof ApiError ? e.detail : 'Nie udało się założyć konta. Spróbuj ponownie.')
      }
    }
  })

  return (
    <div className={styles.tlo}>
      <div>
        <Link to="/" className={styles.logo}><Logo /></Link>
        <div className={styles.karta}>
          <h1>Załóż konto</h1>
          <p className={ui.male}>Plan Free: 1 lekcja w tygodniu, bez karty płatniczej.</p>
          <form onSubmit={onSubmit} noValidate>
            {(site?.inviteRequired || formState.errors.inviteCode) && (
              <Field label="Kod zaproszenia" autoComplete="off" {...register('inviteCode')} error={formState.errors.inviteCode?.message} />
            )}
            <Field label="Imię" autoComplete="given-name" {...register('name')} error={formState.errors.name?.message} />
            <Field label="E-mail" type="email" autoComplete="email" {...register('email')} error={formState.errors.email?.message} />
            <Field label="Hasło" type="password" autoComplete="new-password" {...register('password')} error={formState.errors.password?.message} />
            {message && <p role="alert" className={ui.komunikat}>{message}</p>}
            <button type="submit" className={ui.przycisk} disabled={formState.isSubmitting}>Załóż konto</button>
            <p className={ui.male}>O tym, jakie dane przechowujemy, przeczytasz w <Link to="/prywatnosc">polityce prywatności</Link>.</p>
          </form>
          <p className={styles.zmiana}>Masz już konto? <Link to={`/zaloguj${params.size ? `?${params}` : ''}`}>Zaloguj się</Link></p>
        </div>
      </div>
    </div>
  )
}
