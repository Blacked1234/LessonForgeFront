import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem } from '../test/api'
import { renderRoute } from '../test/render'

const guest = { 'GET /api/me': problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.') }
const config = { inviteRequired: true, operatorName: 'Jan Testowy', contactEmail: 'kontakt@example.com' }
afterEach(() => vi.unstubAllGlobals())

describe('rejestracja na zaproszenie', () => {
  it('asks for the code and sends it', async () => {
    const calls = mockApi({ ...guest, 'GET /api/public/config': json(200, config), 'POST /api/auth/register': json(201, me) })
    const { user } = renderRoute('/rejestracja')
    await user.type(await screen.findByLabelText('Kod zaproszenia'), 'Zeszyt-2026')
    await user.type(screen.getByLabelText('Imię'), 'Ewa')
    await user.type(screen.getByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ inviteCode: 'Zeszyt-2026' }))
  })

  it('shows a wrong code next to its field', async () => {
    mockApi({ ...guest, 'GET /api/public/config': json(200, config), 'POST /api/auth/register': problem(400, 'VALIDATION_FAILED', 'Popraw zaznaczone pola.', { errors: { inviteCode: 'Nieprawidłowy kod zaproszenia.' } }) })
    const { user } = renderRoute('/rejestracja')
    await user.type(await screen.findByLabelText('Kod zaproszenia'), 'x')
    await user.type(screen.getByLabelText('Imię'), 'Ewa')
    await user.type(screen.getByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(screen.getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(screen.getByRole('button', { name: 'Załóż konto' }))
    expect(await screen.findByText('Nieprawidłowy kod zaproszenia.')).toBeInTheDocument()
  })

  it('an open installation has no such field, and everyone sees the privacy link', async () => {
    mockApi({ ...guest, 'GET /api/public/config': json(200, { ...config, inviteRequired: false }) })
    renderRoute('/rejestracja')
    expect(await screen.findByRole('link', { name: 'polityce prywatności' })).toHaveAttribute('href', '/prywatnosc')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByLabelText('Kod zaproszenia')).not.toBeInTheDocument()
  })
})

describe('polityka prywatności i kontakt', () => {
  it('names the operator, the contact, the AI provider and the retention', async () => {
    mockApi({ ...guest, 'GET /api/public/config': json(200, config) })
    const { container } = renderRoute('/prywatnosc')
    expect(await screen.findByText(/Jan Testowy/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'kontakt@example.com' })[0]).toHaveAttribute('href', 'mailto:kontakt@example.com')
    expect(container.textContent).toMatch(/Anthropic/)
    expect(container.textContent).toMatch(/30 dni/)
    expect(container.textContent).toMatch(/imion ani nazwisk uczniów/)
  })

  it('login tells where to write about a forgotten password', async () => {
    mockApi({ ...guest, 'GET /api/public/config': json(200, config) })
    renderRoute('/zaloguj')
    expect(await screen.findByRole('link', { name: 'kontakt@example.com' })).toBeInTheDocument()
  })

  it('home page footer links to the privacy policy', async () => {
    mockApi({ ...guest, 'GET /api/public/config': json(200, config) })
    renderRoute('/')
    expect(await screen.findByRole('link', { name: 'Polityka prywatności' })).toHaveAttribute('href', '/prywatnosc')
  })
})
