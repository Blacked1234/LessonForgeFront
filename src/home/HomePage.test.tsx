import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem } from '../test/api'
import { renderRoute } from '../test/render'

const guest = () => mockApi({ 'GET /api/me': problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.') })
afterEach(() => vi.unstubAllGlobals())

describe('strona główna', () => {
  it('leads a guest to registration and login', async () => {
    guest()
    renderRoute('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Wrzuć kserówki. Odbierz gotową lekcję.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Przygotuj pierwszą lekcję za darmo' })).toHaveAttribute('href', '/rejestracja')
    expect(screen.getByRole('link', { name: 'Zaloguj się' })).toHaveAttribute('href', '/zaloguj')
  })

  it('a signed-in teacher gets a link to the dashboard', async () => {
    mockApi({ 'GET /api/me': json(200, me) })
    renderRoute('/')
    expect(await screen.findByRole('link', { name: 'Przejdź do pulpitu' })).toHaveAttribute('href', '/pulpit')
    expect(screen.queryByRole('link', { name: 'Zaloguj się' })).not.toBeInTheDocument()
  })

  it('the sample lesson switches between the teacher script and the handout', async () => {
    guest()
    const { user } = renderRoute('/')
    await user.click(await screen.findByRole('button', { name: 'Karta ucznia' }))
    expect(screen.getByText(/Choose the correct form/)).toBeVisible()
    expect(screen.queryByText(/Odtwórz dialog/)).not.toBeInTheDocument()
  })

  it('does not promise what is not there yet: the library is marked as coming soon and paid plans cannot be chosen', async () => {
    guest()
    renderRoute('/')
    expect(await screen.findByRole('heading', { name: /Wkrótce: biblioteka/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Wybierz (Standard|Pro)/ })).not.toBeInTheDocument()
  })
})
