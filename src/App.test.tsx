import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import './styles/tokens.css'
import { json, me, mockApi, problem, usage } from './test/api'

afterEach(() => { vi.unstubAllGlobals(); window.history.pushState({}, '', '/') })

describe('App', () => {
  it('renders and exposes the brand tokens', () => {
    render(<App />)
    expect(screen.getByRole('link', { name: 'LessonForge' })).toBeInTheDocument()
    const root = getComputedStyle(document.documentElement)
    expect(root.getPropertyValue('--atrament').trim()).toBe('#2A3B8F')
    expect(root.getPropertyValue('--zakreslacz').trim()).toBe('#DDF247')
    expect(root.getPropertyValue('--karteczka').trim()).toBe('#F6A6C6')
  })

  it('an expired session leads to the login page without hammering the server', async () => {
    let expired = false
    const gone = () => problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.')
    const calls = mockApi({
      'GET /api/me': () => (expired ? gone() : json(200, me)),
      'GET /api/me/usage': () => (expired ? gone() : json(200, usage)),
      'GET /api/courses': () => (expired ? gone() : json(200, [])),
      'GET /api/lessons': () => (expired ? gone() : json(200, { items: [], page: 0, totalPages: 0, totalItems: 0 })),
    })
    window.history.pushState({}, '', '/pulpit')
    render(<App />)
    await screen.findByRole('heading', { name: 'Zacznij od grupy' })
    expired = true
    calls.length = 0
    await userEvent.click(screen.getByRole('link', { name: 'Lekcje' }))
    await waitFor(() => expect(window.location.pathname).toBe('/zaloguj'))
    await new Promise((r) => setTimeout(r, 300))
    expect(calls.filter((c) => c.path === '/api/me').length).toBeLessThanOrEqual(2)
  })

  it('the home page without a session asks about the account only once', async () => {
    const calls = mockApi({ 'GET /api/me': () => problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.') })
    render(<App />)
    expect(await screen.findByRole('link', { name: 'Zaloguj się' })).toHaveAttribute('href', '/zaloguj')
    await new Promise((r) => setTimeout(r, 300))
    expect(calls.filter((c) => c.path === '/api/me').length).toBeLessThanOrEqual(2)
  })
})
