import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem, usage } from '../test/api'
import { renderRoute } from '../test/render'

const base = { 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, []) }
afterEach(() => vi.unstubAllGlobals())

describe('nowy kurs', () => {
  it('creates a course and opens it', async () => {
    const calls = mockApi({ ...base, 'POST /api/courses': json(201, { id: 'c9' }) })
    const { user, router } = renderRoute('/kursy/nowy')
    await user.type(await screen.findByLabelText('Nazwa kursu'), 'A2 poniedziałki')
    await user.selectOptions(screen.getByLabelText('Poziom'), 'A2')
    await user.click(screen.getByRole('button', { name: 'Zapisz kurs' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/kursy/c9'))
    expect(calls.find((c) => c.method === 'POST')?.body).toMatchObject({ name: 'A2 poniedziałki', cefrLevel: 'A2', language: 'EN' })
  })

  it('the plan limit shows the server message', async () => {
    mockApi({ ...base, 'POST /api/courses': problem(403, 'PLAN_LIMIT_COURSES', 'W planie Free możesz mieć 1 kurs. Kursy bez limitu są w planach Standard i Pro.') })
    const { user } = renderRoute('/kursy/nowy')
    await user.type(await screen.findByLabelText('Nazwa kursu'), 'Drugi')
    await user.click(screen.getByRole('button', { name: 'Zapisz kurs' }))
    expect(await screen.findByText('W planie Free możesz mieć 1 kurs. Kursy bez limitu są w planach Standard i Pro.')).toBeInTheDocument()
  })
})
