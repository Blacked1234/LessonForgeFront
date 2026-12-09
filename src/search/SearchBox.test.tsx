import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, usage } from '../test/api'
import { renderRoute } from '../test/render'

afterEach(() => vi.unstubAllGlobals())

const lesson = { id: 'l1', title: 'Have you ever…? Podróże w Present Perfect', language: 'EN', cefrLevel: 'B1', lessonType: 'GRAMMAR', status: 'READY', createdAt: '2026-12-08T18:00:00Z' }

function api() {
  return mockApi({
    'GET /api/me': json(200, me),
    'GET /api/me/usage': json(200, usage),
    'GET /api/courses': json(200, [{ id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 6, lastLessonNo: 6, defaultDurationMin: 60, nextLessonNo: 7, dueNextCount: 5, pendingFeedback: true, lastLessonId: 'l1', createdAt: '2026-10-01T10:00:00Z' }]),
    'GET /api/lessons': ({ url }) => json(200, { items: url.searchParams.get('q') ? [lesson] : [], page: 0, totalPages: 1, totalItems: 1 }),
  })
}
const searches = (calls: ReturnType<typeof api>) => calls.filter((c) => c.path === '/api/lessons' && c.search.includes('q='))

describe('wyszukiwarka', () => {
  it('focuses with the slash key and queries once after typing stops', async () => {
    const calls = api()
    const { user } = renderRoute('/pulpit')
    const box = await screen.findByRole('combobox', { name: 'Szukaj lekcji' })
    await user.keyboard('/')
    expect(box).toHaveFocus()
    await user.keyboard('pod')
    expect(await screen.findByRole('option', { name: /Podróże w Present Perfect/ })).toBeInTheDocument()
    expect(searches(calls)).toHaveLength(1)
    expect(searches(calls)[0].search).toContain('q=pod')
  })

  it('opens a result with arrow down and Enter', async () => {
    api()
    const { user, router } = renderRoute('/pulpit')
    await user.click(await screen.findByRole('combobox', { name: 'Szukaj lekcji' }))
    await user.keyboard('podroze')
    await screen.findByRole('option', { name: /Podróże/ })
    await user.keyboard('{ArrowDown}{Enter}')
    await waitFor(() => expect(router.state.location.pathname).toBe('/lekcje/l1'))
  })

  it('lists matching courses, closes on Escape and links to all results', async () => {
    api()
    const { user, router } = renderRoute('/pulpit')
    await user.click(await screen.findByRole('combobox', { name: 'Szukaj lekcji' }))
    await user.keyboard('wtorki')
    expect(await screen.findByRole('option', { name: /B1 wtorki, dorośli/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await user.keyboard('x')
    await user.click(await screen.findByRole('link', { name: 'Pokaż wszystkie wyniki w Lekcjach' }))
    await waitFor(() => expect(router.state.location.pathname + router.state.location.search).toBe('/lekcje?q=wtorkix'))
  })
})
