import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { byFullText, json, me, mockApi, usage } from '../test/api'
import { renderRoute } from '../test/render'

afterEach(() => vi.unstubAllGlobals())

describe('górny pasek', () => {
  function signedIn() {
    return mockApi({
      'GET /api/me': json(200, me),
      'GET /api/me/usage': json(200, usage),
      'GET /api/courses': json(200, []),
      'GET /api/lessons': json(200, { items: [], page: 0, totalPages: 0, totalItems: 0 }),
      'POST /api/auth/logout': new Response(null, { status: 204 }),
    })
  }

  it('shows navigation, the library as coming soon and the lesson quota', async () => {
    signedIn()
    renderRoute('/pulpit')
    expect(await screen.findByText(byFullText('3 z 8 lekcji w 7 dni'))).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Główne menu' })
    for (const name of ['Pulpit', 'Lekcje', 'Kursy']) expect(nav).toHaveTextContent(name)
    expect(screen.getByRole('link', { name: /Biblioteka/ })).toHaveTextContent('wkrótce')
    expect(screen.getByRole('link', { name: 'Pulpit' })).toHaveAttribute('aria-current', 'page')
  })

  it('logs out from the account menu', async () => {
    const calls = signedIn()
    const { user, router } = renderRoute('/pulpit')
    await user.click(await screen.findByRole('button', { name: /Ewa/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Wyloguj' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(true)
  })
})
