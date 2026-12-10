import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, usage, type Handler } from '../test/api'
import { renderRoute } from '../test/render'

const course = { id: 'c1', name: 'B1 wtorki', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 7, lastLessonNo: 7, defaultDurationMin: 60, nextLessonNo: 8, dueNextCount: 0, pendingFeedback: false, lastLessonId: 'l7', createdAt: '2026-10-01T10:00:00Z' }
const row = (id: string, title: string, over = {}) => ({ id, title, language: 'EN', cefrLevel: 'B1', lessonType: 'GRAMMAR', status: 'READY', courseId: 'c1', lessonNo: 7, createdAt: '2026-11-12T18:00:00Z', ...over })
const page = (items: unknown[], over = {}) => ({ items, page: 0, totalPages: 1, totalItems: items.length, ...over })

function api(lessons: Response | Handler) {
  return mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]), 'GET /api/lessons': lessons })
}
const listCalls = (calls: ReturnType<typeof api>) => calls.filter((c) => c.path === '/api/lessons').map((c) => new URLSearchParams(c.search))
afterEach(() => vi.unstubAllGlobals())

describe('lista lekcji', () => {
  it('shows the lessons with level, course, number and status', async () => {
    const calls = api(json(200, page([row('l7', 'Podróże'), row('l1', 'Próbna', { courseId: null, lessonNo: null, status: 'FAILED' })])))
    renderRoute('/lekcje')
    const list = await screen.findByRole('list', { name: 'Lekcje' })
    expect(within(list).getByRole('link', { name: 'Podróże' })).toHaveAttribute('href', '/lekcje/l7')
    expect(within(list).getByText(/EN B1 · B1 wtorki, lekcja 7/)).toBeInTheDocument()
    expect(within(list).getByText('Nie udało się')).toBeInTheDocument()
    expect(listCalls(calls)[0].get('size')).toBe('20')
  })

  it('takes filters from the address and puts changes back into it', async () => {
    const calls = api(json(200, page([row('l7', 'Podróże')])))
    const { user, router } = renderRoute('/lekcje?q=present')
    expect(await screen.findByRole('searchbox', { name: 'Szukaj w lekcjach' })).toHaveValue('present')
    expect(listCalls(calls).at(-1)!.get('q')).toBe('present')
    await user.selectOptions(screen.getByLabelText('Język'), 'DE')
    await waitFor(() => expect(router.state.location.search).toBe('?q=present&language=DE'))
    await waitFor(() => expect(listCalls(calls).at(-1)!.get('language')).toBe('DE'))
  })

  it('typing searches after a short pause', async () => {
    const calls = api(json(200, page([row('l7', 'Podróże')])))
    const { user, router } = renderRoute('/lekcje')
    await user.type(await screen.findByRole('searchbox', { name: 'Szukaj w lekcjach' }), 'podroze')
    await waitFor(() => expect(router.state.location.search).toBe('?q=podroze'))
    expect(listCalls(calls).map((p) => p.get('q')).filter(Boolean)).toEqual(['podroze'])
  })

  it('pages by 20 and goes back to the first page when a filter changes', async () => {
    const calls = api(({ url }) => json(200, page([row('l7', `Strona ${url.searchParams.get('page')}`)], { totalPages: 3, totalItems: 41, page: Number(url.searchParams.get('page')) })))
    const { user, router } = renderRoute('/lekcje')
    await screen.findByRole('link', { name: 'Strona 0' })
    await user.click(screen.getByRole('button', { name: 'Następna' }))
    expect(await screen.findByRole('link', { name: 'Strona 1' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?page=2')
    expect(screen.getByText('Strona 2 z 3')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Status'), 'READY')
    await waitFor(() => expect(router.state.location.search).toBe('?status=READY'))
    expect(listCalls(calls).at(-1)!.get('page')).toBe('0')
  })

  it('no matches: offers to clear the filters or prepare a new lesson', async () => {
    api(json(200, page([])))
    const { user, router } = renderRoute('/lekcje?q=subjunctive')
    expect(await screen.findByText(/Nie znaleźliśmy lekcji/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Przygotuj lekcję' })).toHaveAttribute('href', '/lekcje/nowa')
    await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }))
    await waitFor(() => expect(router.state.location.search).toBe(''))
  })

  it('a new account sees an invitation', async () => {
    api(json(200, page([])))
    renderRoute('/lekcje')
    expect(await screen.findByText(/Nie masz jeszcze lekcji/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Wyczyść filtry' })).not.toBeInTheDocument()
  })
})
