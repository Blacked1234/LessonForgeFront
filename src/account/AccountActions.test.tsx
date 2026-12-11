import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem, usage, type Handler } from '../test/api'
import { renderRoute } from '../test/render'

const base = { 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage) }
const api = (over: Record<string, Response | Handler> = {}) => mockApi({ ...base, ...over })
const done = () => new Response(null, { status: 204 })
afterEach(() => vi.unstubAllGlobals())

describe('zmiana hasła', () => {
  it('sends both passwords, confirms and clears the form', async () => {
    const calls = api({ 'POST /api/me/password': done })
    const { user } = renderRoute('/konto')
    await user.type(await screen.findByLabelText('Obecne hasło'), 'stare-haslo-123')
    await user.type(screen.getByLabelText('Nowe hasło'), 'nowe-haslo-1234')
    await user.click(screen.getByRole('button', { name: 'Zmień hasło' }))
    expect(await screen.findByText(/Hasło zmienione/)).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({ currentPassword: 'stare-haslo-123', newPassword: 'nowe-haslo-1234' })
    expect(screen.getByLabelText('Obecne hasło')).toHaveValue('')
  })

  it('puts server errors next to the fields', async () => {
    api({ 'POST /api/me/password': problem(400, 'VALIDATION_FAILED', 'Popraw zaznaczone pola.', { errors: { currentPassword: 'Nieprawidłowe hasło.' } }) })
    const { user } = renderRoute('/konto')
    await user.type(await screen.findByLabelText('Obecne hasło'), 'zle')
    await user.type(screen.getByLabelText('Nowe hasło'), 'nowe-haslo-1234')
    await user.click(screen.getByRole('button', { name: 'Zmień hasło' }))
    expect(await screen.findByText('Nieprawidłowe hasło.')).toBeInTheDocument()
    expect(screen.getByLabelText('Obecne hasło')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a general problem, e.g. too many attempts', async () => {
    api({ 'POST /api/me/password': problem(429, 'TOO_MANY_ATTEMPTS', 'Za dużo nieudanych prób. Spróbuj ponownie za 15 min.') })
    const { user } = renderRoute('/konto')
    await user.type(await screen.findByLabelText('Obecne hasło'), 'x')
    await user.type(screen.getByLabelText('Nowe hasło'), 'nowe-haslo-1234')
    await user.click(screen.getByRole('button', { name: 'Zmień hasło' }))
    expect(await screen.findByText(/Za dużo nieudanych prób/)).toBeInTheDocument()
  })
})

describe('usunięcie konta', () => {
  it('explains what disappears, asks for the password and goes to the home page', async () => {
    const calls = api({ 'POST /api/me/delete': done })
    const { user, router, queryClient } = renderRoute('/konto')
    await user.click(await screen.findByRole('button', { name: 'Usuń konto' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Usunąć konto?' })
    expect(within(dialog).getByText(/Tego nie da się cofnąć/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Usuń konto na zawsze' })).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Hasło'), 'moje-haslo-123')
    await user.click(within(dialog).getByRole('button', { name: 'Usuń konto na zawsze' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(calls.find((c) => c.method === 'POST')!.body).toEqual({ password: 'moje-haslo-123' })
    expect(queryClient.getQueryData(['usage'])).toBeUndefined()
  })

  it('a wrong password keeps the account and says so', async () => {
    api({ 'POST /api/me/delete': problem(400, 'VALIDATION_FAILED', 'Popraw zaznaczone pola.', { errors: { password: 'Nieprawidłowe hasło.' } }) })
    const { user, router } = renderRoute('/konto')
    await user.click(await screen.findByRole('button', { name: 'Usuń konto' }))
    await user.type(await screen.findByLabelText('Hasło'), 'zle')
    await user.click(screen.getByRole('button', { name: 'Usuń konto na zawsze' }))
    expect(await screen.findByText('Nieprawidłowe hasło.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/konto')
  })
})
