import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, usage } from '../test/api'
import { lessonResponse, sampleContent } from '../test/lesson'
import { renderRoute } from '../test/render'
import { loadWizard } from '../wizard/wizardState'

const course = { id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 7, lastLessonNo: 7, defaultDurationMin: 60, nextLessonNo: 8, dueNextCount: 0, pendingFeedback: true, lastLessonId: 'l7', createdAt: '2026-10-01T10:00:00Z' }

function api(lesson = lessonResponse()) {
  return mockApi({
    'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]),
    'GET /api/lessons/l7': json(200, lesson),
    'GET /api/lessons/l7/export': ({ url }) => new Response('%PDF', { status: 200, headers: {
      'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="lekcja-${url.searchParams.get('variant')}.pdf"` } }),
  })
}

let observed: Array<(entries: Array<{ isIntersecting: boolean; target: Element }>) => void> = []
beforeEach(() => {
  sessionStorage.clear()
  observed = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: (e: Array<{ isIntersecting: boolean; target: Element }>) => void) { observed.push(cb) }
    observe() {} unobserve() {} disconnect() {}
  })
  URL.createObjectURL = vi.fn(() => 'blob:pdf')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.unstubAllGlobals())

describe('ekran lekcji', () => {
  it('shows the preparation screen while the lesson is queued', async () => {
    api(lessonResponse({ status: 'QUEUED', content: null }))
    renderRoute('/lekcje/l7')
    expect(await screen.findByRole('heading', { name: 'Przygotowuję lekcję 7 dla grupy B1 wtorki, dorośli' })).toBeInTheDocument()
    expect(screen.getByText(/Czytam materiały: English File B1.pdf, s. 42–44/)).toBeInTheDocument()
  })

  it('a lesson that just became ready refreshes lists, courses and the review bank', async () => {
    let gets = 0
    mockApi({
      'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]),
      'GET /api/lessons/l7': () => json(200, ++gets === 1 ? lessonResponse({ status: 'GENERATING', content: null }) : lessonResponse()),
    })
    const { queryClient } = renderRoute('/lekcje/l7')
    queryClient.setQueryData(['lessons', 'recent'], { items: [] })
    queryClient.setQueryData(['course', 'c1'], {})
    queryClient.setQueryData(['review-items', 'c1', 'last'], {})
    await screen.findByRole('heading', { name: 'Cele lekcji' }, { timeout: 5000 })
    for (const key of [['lessons', 'recent'], ['course', 'c1'], ['review-items', 'c1', 'last']]) {
      expect(queryClient.getQueryState(key)?.isInvalidated, key.join('/')).toBe(true)
    }
  }, 10000)

  it('failed lesson explains why, says the quota is back and retries through the wizard', async () => {
    api(lessonResponse({ status: 'FAILED', content: null, latestJob: { id: 'j1', scope: 'FULL', status: 'FAILED', error: 'Usługa AI jest chwilowo niedostępna.', createdAt: '2026-12-09T18:00:00Z' } }))
    const { user, router } = renderRoute('/lekcje/l7')
    expect(await screen.findByText('Usługa AI jest chwilowo niedostępna.')).toBeInTheDocument()
    expect(screen.getByText(/limit nie został zużyty/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/lekcje/nowa'))
    const restored = loadWizard()
    expect(restored.step).toBe(3)
    expect(restored.courseId).toBe('c1')
    expect(restored.materials).toEqual([{ materialId: 'm1', pageFrom: 42, pageTo: 44 }])
    expect(restored.details.topic).toBe('Podróże')
  })

  it('ready lesson shows objectives, every stage, the reserve task, time savers and the breadcrumb', async () => {
    api()
    renderRoute('/lekcje/l7')
    expect(await screen.findByRole('heading', { level: 1, name: sampleContent.meta.title })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'B1 wtorki, dorośli' })).toHaveAttribute('href', '/kursy/c1')
    expect(screen.getByText(/poprawnie w co najmniej 6 z 8 zdań/)).toBeInTheDocument()
    for (const stage of sampleContent.stages) expect(screen.getByRole('heading', { name: new RegExp(stage.title.replace(/[?.…]/g, '.')) })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Zadanie rezerwowe: Kto to napisał\?/ })).toBeInTheDocument()
    expect(screen.getByText(/Skróć ankietę do 4 pytań/)).toBeInTheDocument()
  })

  it('stage tabs use the PPP colours, scroll to the stage and follow scrolling', async () => {
    api()
    const { user } = renderRoute('/lekcje/l7')
    const tabs = await screen.findByRole('navigation', { name: 'Etapy lekcji' })
    expect(within(tabs).getByRole('link', { name: /Prezentacja/ }).className).toMatch(/p1/)
    expect(within(tabs).getByRole('link', { name: /Praktyka/ }).className).toMatch(/p2/)
    expect(within(tabs).getByRole('link', { name: /Produkcja/ }).className).toMatch(/p3/)
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
    await user.click(within(tabs).getByRole('link', { name: /Produkcja/ }))
    expect(scroll).toHaveBeenCalled()
    const production = document.getElementById('etap-PRODUCTION')!
    observed.forEach((cb) => cb([{ isIntersecting: true, target: production }]))
    await waitFor(() => expect(within(tabs).getByRole('link', { name: /Produkcja/ })).toHaveAttribute('aria-current', 'location'))
  })

  it('print menu downloads the three PDFs', async () => {
    const calls = api()
    const { user } = renderRoute('/lekcje/l7')
    for (const name of ['Skrypt lektora', 'Karta ucznia', 'Klucz odpowiedzi']) {
      await user.click(await screen.findByRole('button', { name: /Drukuj/ }))
      await user.click(await screen.findByRole('menuitem', { name: new RegExp(name) }))
    }
    await waitFor(() => expect(calls.filter((c) => c.path === '/api/lessons/l7/export').map((c) => c.search)).toEqual(['?variant=teacher', '?variant=student', '?variant=key']))
  })

  it('switcher shows the handout, the key and the notes', async () => {
    api()
    const { user } = renderRoute('/lekcje/l7')
    await user.click(await screen.findByRole('radio', { name: 'Karta ucznia' }))
    expect(screen.getByRole('heading', { name: sampleContent.studentHandout.title })).toBeInTheDocument()
    expect(screen.getByText('fly – flew – __________')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Klucz' }))
    expect(screen.getByText('have never missed')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Notatki' }))
    expect(screen.getByText(/Did you ever eat/)).toBeInTheDocument()
  })
})
