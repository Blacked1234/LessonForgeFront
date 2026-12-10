import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem, usage } from '../test/api'
import { renderRoute } from '../test/render'
import { safeNext } from './safeNext'

afterEach(() => vi.unstubAllGlobals())

describe('sesja i logowanie', () => {
  it('redirects to login with the original address when there is no session', async () => {
    mockApi({ 'GET /api/me': problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.') })
    const { router } = renderRoute('/pulpit')
    await waitFor(() => expect(router.state.location.pathname).toBe('/zaloguj'))
    expect(router.state.location.search).toBe('?dalej=%2Fpulpit')
    expect(await screen.findByRole('heading', { name: 'Zaloguj się' })).toBeInTheDocument()
  })

  it('shows the backend message for wrong credentials', async () => {
    mockApi({ 'POST /api/auth/login': problem(401, 'BAD_CREDENTIALS', 'Nieprawidłowy e-mail lub hasło.') })
    const { user } = renderRoute('/zaloguj')
    await user.type(await screen.findByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'zle-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Nieprawidłowy e-mail lub hasło.')
  })

  it('logs in and returns to the requested page', async () => {
    let loggedIn = false
    mockApi({
      'POST /api/auth/login': () => { loggedIn = true; return json(200, me) },
      'GET /api/me': () => (loggedIn ? json(200, me) : problem(401, 'UNAUTHENTICATED', 'Zaloguj się')),
      'GET /api/me/usage': json(200, usage),
      'GET /api/courses': json(200, []),
      'GET /api/lessons': json(200, { items: [], page: 0, totalPages: 0, totalItems: 0 }),
    })
    const { user, router } = renderRoute('/zaloguj?dalej=%2Fkursy')
    await user.type(await screen.findByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/kursy'))
  })

  it('puts registration errors next to their fields', async () => {
    mockApi({
      'POST /api/auth/register': problem(400, 'VALIDATION_FAILED', 'Popraw zaznaczone pola.', {
        errors: { email: 'To nie wygląda na adres e-mail.', password: 'Hasło musi mieć od 10 do 128 znaków.', name: 'Podaj imię' },
      }),
    })
    const { user } = renderRoute('/rejestracja')
    await user.type(await screen.findByLabelText('Imię'), 'Ewa')
    await user.type(screen.getByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
    expect(await screen.findByText('To nie wygląda na adres e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Hasło musi mieć od 10 do 128 znaków.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('powrót po zalogowaniu', () => {
  it('accepts only paths of this application', () => {
    expect(safeNext('/kursy?x=1')).toBe('/kursy?x=1')
    for (const bad of [null, '', 'https://zly.example', '//zly.example', '/\\zly.example', 'javascript:alert(1)']) expect(safeNext(bad), String(bad)).toBe('/pulpit')
  })

  it('logging in drops data cached for the previous account', async () => {
    mockApi({
      'POST /api/auth/login': json(200, me), 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage),
      'GET /api/courses': json(200, []), 'GET /api/lessons': json(200, { items: [], page: 0, totalPages: 0, totalItems: 0 }),
    })
    const { user, queryClient } = renderRoute('/zaloguj')
    queryClient.setQueryData(['lesson', 'cudza'], { id: 'cudza' })
    await user.type(await screen.findByLabelText('E-mail'), 'inny@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }))
    await screen.findByRole('heading', { name: 'Przygotuj lekcję' })
    expect(queryClient.getQueryData(['lesson', 'cudza'])).toBeUndefined()
  })
})
