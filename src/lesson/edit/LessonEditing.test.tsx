import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LessonContent } from '../../api/types'
import { json, me, mockApi, problem, usage, type Handler } from '../../test/api'
import { lessonResponse, sampleContent } from '../../test/lesson'
import { renderRoute } from '../../test/render'

const course = { id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 7, lastLessonNo: 7, defaultDurationMin: 60, nextLessonNo: 8, dueNextCount: 0, pendingFeedback: true, lastLessonId: 'l7', createdAt: '2026-10-01T10:00:00Z' }
const patched = (body: unknown) => json(200, lessonResponse({ content: (body as { content: LessonContent }).content }))

function api(over: Record<string, Response | Handler> = {}) {
  return mockApi({
    'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]),
    'GET /api/lessons/l7': json(200, lessonResponse()),
    'PATCH /api/lessons/l7': ({ body }) => patched(body),
    ...over,
  })
}
const stage = (key: string) => {
  const el = document.getElementById(`etap-${key}`)
  if (!el) throw new Error(`brak etapu ${key}`)
  return el
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(() => vi.unstubAllGlobals())

describe('edycja lekcji', () => {
  it('edits a stage in place and saves the whole lesson', async () => {
    const calls = api()
    const { user } = renderRoute('/lekcje/l7')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByText('Zapisano')).toBeInTheDocument()
    expect(screen.getByText('Poprawki: 2 z 10')).toBeInTheDocument()
    await user.click(within(stage('WARM_UP')).getByRole('button', { name: 'Edytuj' }))
    const title = within(stage('WARM_UP')).getByRole('textbox', { name: 'Tytuł etapu' })
    await user.clear(title)
    await user.type(title, 'Moja rozgrzewka')
    expect(screen.getByText('Niezapisane zmiany')).toBeInTheDocument()
    await user.click(within(stage('WARM_UP')).getByRole('button', { name: 'Zapisz etap' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true))
    const sent = (calls.find((c) => c.method === 'PATCH')!.body as { content: LessonContent }).content
    expect(sent.stages[0].title).toBe('Moja rozgrzewka')
    expect(await screen.findByRole('heading', { name: /Moja rozgrzewka/ })).toBeInTheDocument()
  })

  it('time bar shows the sum and blocks saving when stages do not add up', async () => {
    api()
    const { user } = renderRoute('/lekcje/l7')
    expect(await screen.findByText('60 z 60 min')).toBeInTheDocument()
    await user.click(within(stage('CONTROLLED_PRACTICE')).getByRole('button', { name: 'Edytuj' }))
    const minutes = within(stage('CONTROLLED_PRACTICE')).getByRole('spinbutton', { name: 'Minuty' })
    await user.clear(minutes)
    await user.type(minutes, '12')
    expect(screen.getByText('62 z 60 min')).toBeInTheDocument()
    expect(within(stage('CONTROLLED_PRACTICE')).getByRole('button', { name: 'Zapisz etap' })).toBeDisabled()
    expect(within(stage('CONTROLLED_PRACTICE')).getByText(/Etapy trwają 62 min, a lekcja 60 min/)).toBeInTheDocument()
  })

  it('shows the rule violations returned by the server', async () => {
    api({ 'PATCH /api/lessons/l7': problem(422, 'LESSON_INVALID', 'Lekcja nie spełnia reguł planu PPP.', { errors: ['Cel 1 nie ma mierzalnego kryterium.'] }) })
    const { user } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('WARM_UP'))).getByRole('button', { name: 'Edytuj' }))
    await user.click(within(stage('WARM_UP')).getByRole('button', { name: 'Zapisz etap' }))
    expect(await screen.findByText('Cel 1 nie ma mierzalnego kryterium.')).toBeInTheDocument()
  })

  it('an expired session during save keeps the edit and lets the teacher log in and save again', async () => {
    let loggedIn = false
    const calls = api({
      'PATCH /api/lessons/l7': ({ body }) => (loggedIn ? patched(body) : problem(401, 'UNAUTHENTICATED', 'Zaloguj się, aby kontynuować.')),
      'POST /api/auth/login': () => { loggedIn = true; return json(200, me) },
    })
    const { user, router } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('WARM_UP'))).getByRole('button', { name: 'Edytuj' }))
    const title = within(stage('WARM_UP')).getByRole('textbox', { name: 'Tytuł etapu' })
    await user.clear(title)
    await user.type(title, 'Po przerwie')
    await user.click(within(stage('WARM_UP')).getByRole('button', { name: 'Zapisz etap' }))
    const dialog = await screen.findByRole('dialog', { name: 'Sesja wygasła' })
    expect(router.state.location.pathname).toBe('/lekcje/l7')
    await user.type(within(dialog).getByLabelText('E-mail'), 'ewa@szkola.pl')
    await user.type(within(dialog).getByLabelText('Hasło'), 'dlugie-haslo-123')
    await user.click(within(dialog).getByRole('button', { name: 'Zaloguj i zapisz' }))
    await waitFor(() => expect(calls.filter((c) => c.method === 'PATCH')).toHaveLength(2))
    expect((calls.filter((c) => c.method === 'PATCH')[1].body as { content: LessonContent }).content.stages[0].title).toBe('Po przerwie')
  })

  it('regenerates a stage once with a note and shows progress until the new version arrives', async () => {
    let regenerated = false
    const calls = api({
      'POST /api/lessons/l7/stages/PRODUCTION/regenerate': () => { regenerated = true; return json(202, { id: 'j2', scope: 'SECTION', sectionKey: 'PRODUCTION', status: 'QUEUED', createdAt: '2026-12-09T19:00:00Z' }) },
      'GET /api/lessons/l7': () => json(200, regenerated
        ? (calls.filter((c) => c.path === '/api/lessons/l7' && c.method === 'GET').length < 4
          ? lessonResponse({ latestJob: { id: 'j2', scope: 'SECTION', sectionKey: 'PRODUCTION', status: 'RUNNING', createdAt: '2026-12-09T19:00:00Z' } })
          : lessonResponse({ sectionRegensUsed: 3, content: { ...sampleContent, stages: sampleContent.stages.map((s) => (s.key === 'PRODUCTION' ? { ...s, title: 'Wywiady w parach' } : s)) } }))
        : lessonResponse()),
    })
    const { user } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('PRODUCTION'))).getByRole('button', { name: 'Wygeneruj od nowa' }))
    const pop = await screen.findByRole('dialog', { name: 'Nowa wersja etapu Produkcja' })
    expect(within(pop).getByText('Zużyje 1 z 8 pozostałych poprawek')).toBeInTheDocument()
    await user.click(within(pop).getByRole('button', { name: 'więcej pracy w parach' }))
    expect(within(pop).getByRole('textbox', { name: 'Co zmienić?' })).toHaveValue('więcej pracy w parach')
    await user.dblClick(within(pop).getByRole('button', { name: 'Przygotuj nową wersję' }))
    expect(await within(stage('PRODUCTION')).findByText('Przygotowuję nową wersję…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /Wywiady w parach/ }, { timeout: 8000 })).toBeInTheDocument()
    const posts = calls.filter((c) => c.method === 'POST' && c.path.endsWith('/regenerate'))
    expect(posts).toHaveLength(1)
    expect(posts[0].body).toEqual({ note: 'więcej pracy w parach' })
  }, 15000)

  it('saving one stage while another is regenerating does not overwrite the new version with the old one', async () => {
    const running = { id: 'j2', scope: 'SECTION' as const, sectionKey: 'PRODUCTION', status: 'RUNNING' as const, createdAt: '2026-12-09T19:00:00Z' }
    let gets = 0
    const calls = api({
      // pierwsze pobranie: poprawka trwa; każde następne: już gotowa
      'GET /api/lessons/l7': () => json(200, ++gets === 1 ? lessonResponse({ latestJob: running }) : lessonResponse({
        latestJob: { ...running, status: 'SUCCEEDED' },
        content: { ...sampleContent, stages: sampleContent.stages.map((s) => (s.key === 'PRODUCTION' ? { ...s, title: 'Wywiady w parach' } : s)) },
      })),
    })
    const { user } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('WARM_UP'))).getByRole('button', { name: 'Edytuj' }))
    await user.click(within(stage('WARM_UP')).getByRole('button', { name: 'Zapisz etap' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true))
    const sent = (calls.find((c) => c.method === 'PATCH')!.body as { content: LessonContent }).content
    expect(sent.stages.find((s) => s.key === 'PRODUCTION')!.title).toBe('Wywiady w parach')
  })

  it('a stage being regenerated cannot be edited until the new version arrives', async () => {
    api({ 'GET /api/lessons/l7': json(200, lessonResponse({ latestJob: { id: 'j2', scope: 'SECTION', sectionKey: 'PRODUCTION', status: 'RUNNING', createdAt: '2026-12-09T19:00:00Z' } })) })
    renderRoute('/lekcje/l7')
    expect(within(await waitFor(() => stage('PRODUCTION'))).getByRole('button', { name: 'Edytuj' })).toBeDisabled()
    expect(within(stage('WARM_UP')).getByRole('button', { name: 'Edytuj' })).toBeEnabled()
  })

  it('the reserve task is replaced with the RESERVE_TASK key', async () => {
    const calls = api({ 'POST /api/lessons/l7/stages/RESERVE_TASK/regenerate': json(202, { id: 'j3', scope: 'SECTION', sectionKey: 'RESERVE_TASK', status: 'QUEUED', createdAt: '2026-12-09T19:00:00Z' }) })
    const { user } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('RESERVE'))).getByRole('button', { name: 'Wymień zadanie' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Przygotuj nową wersję' }))
    await waitFor(() => expect(calls.some((c) => c.path === '/api/lessons/l7/stages/RESERVE_TASK/regenerate')).toBe(true))
  })

  it('the student handout can be corrected before printing', async () => {
    const calls = api()
    const { user } = renderRoute('/lekcje/l7')
    await user.click(await screen.findByRole('radio', { name: 'Karta ucznia' }))
    await user.click(screen.getByRole('button', { name: 'Edytuj kartę' }))
    const instruction = screen.getByRole('textbox', { name: 'Polecenie ćwiczenia 1' })
    await user.clear(instruction)
    await user.type(instruction, 'Write the past participles.')
    await user.click(screen.getByRole('button', { name: 'Zapisz kartę' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true))
    expect((calls.find((c) => c.method === 'PATCH')!.body as { content: LessonContent }).content.studentHandout.exercises[0].instruction).toBe('Write the past participles.')
  })

  it('leaving with unsaved changes asks first', async () => {
    api()
    const { user, router } = renderRoute('/lekcje/l7')
    await user.click(within(await waitFor(() => stage('WARM_UP'))).getByRole('button', { name: 'Edytuj' }))
    await user.click(screen.getByRole('link', { name: 'Pulpit' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Masz niezapisane zmiany' })
    expect(router.state.location.pathname).toBe('/lekcje/l7')
    await user.click(within(dialog).getByRole('button', { name: 'Zostań' }))
    expect(router.state.location.pathname).toBe('/lekcje/l7')
  })
})
