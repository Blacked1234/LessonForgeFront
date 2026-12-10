import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { json, me, mockApi, problem, usage, type Handler } from '../test/api'
import { lessonResponse } from '../test/lesson'
import { renderRoute } from '../test/render'

const summary = { id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 7, lastLessonNo: 6, defaultDurationMin: 60, nextLessonNo: 7, dueNextCount: 6, pendingFeedback: true, lastLessonId: 'l7', createdAt: '2026-10-01T10:00:00Z' }
const lesson = (no: number, status = 'READY') => ({ id: `l${no}`, lessonNo: no, title: `Temat lekcji ${no}`, status, createdAt: `2026-11-0${no}T18:00:00Z` })
const course = {
  id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', defaultDurationMin: 60,
  audience: { ageGroup: 'ADULTS', groupSize: 8, mode: 'IN_PERSON', oneToOne: false }, learnerGoal: { kind: 'TRAVEL' },
  lessons: [1, 2, 3, 4, 5, 6].map((n) => lesson(n)).concat({ ...lesson(7, 'FAILED'), lessonNo: null as never }), createdAt: '2026-10-01T10:00:00Z',
}
const item = (id: string, text: string, over = {}) => ({ id, kind: 'VOCAB', text, step: 0, dueLessonNo: 8, mastered: false, lastResult: 'NONE', sourceLessonId: null, introducedLessonNo: 6, lastShownLessonNo: null, feedbackLessonNo: null, ...over })
const lastItems = [item('i1', 'been / gone'), item('i2', 'delay', { introducedLessonNo: 4, lastShownLessonNo: 6 })]

function api(over: Record<string, Response | Handler> = {}) {
  return mockApi({
    'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [summary]),
    'GET /api/courses/c1': json(200, course),
    'GET /api/lessons/l6': json(200, lessonResponse({ id: 'l6', lessonNo: 6 })),
    'GET /api/courses/c1/review-items/last-lesson': json(200, { nextLessonNo: 7, items: lastItems }),
    'GET /api/courses/c1/review-items': json(200, { nextLessonNo: 7, items: [...lastItems, item('i3', 'platform', { mastered: true, step: 4 })] }),
    ...over,
  })
}
afterEach(() => vi.unstubAllGlobals())

describe('kurs', () => {
  it('header shows the level badge, language, group, time and goal, and leads to the next lesson', async () => {
    api()
    renderRoute('/kursy/c1')
    expect(await screen.findByRole('heading', { level: 1, name: 'B1 wtorki, dorośli' })).toBeInTheDocument()
    expect(screen.getByText('B1')).toBeInTheDocument()
    expect(screen.getByText(/Angielski · dorośli, 8 os., stacjonarnie · 60 min · cel: podróże/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Przygotuj lekcję 7' })).toHaveAttribute('href', '/lekcje/nowa?kurs=c1')
  })

  it('last lesson is the highest READY one, with grammar, vocabulary, materials and homework', async () => {
    api()
    renderRoute('/kursy/c1')
    const box = await screen.findByRole('region', { name: 'Ostatnie zajęcia' })
    expect(within(box).getByText('lekcja 6')).toBeInTheDocument()
    expect(await within(box).findByText('Gramatyka')).toBeInTheDocument()
    expect(within(box).getByText('Słownictwo')).toBeInTheDocument()
    expect(within(box).getByText('Materiały')).toBeInTheDocument()
    expect(within(box).getByText('Praca domowa')).toBeInTheDocument()
  })

  it('feedback sends only the marked items', async () => {
    const calls = api({ 'POST /api/courses/c1/review-items/feedback': () => new Response(null, { status: 204 }) })
    const { user } = renderRoute('/kursy/c1')
    const box = await screen.findByRole('region', { name: 'Po lekcji 6: jak poszło?' })
    await user.click(within(box).getByRole('radio', { name: 'been / gone: kłopot' }))
    await user.click(within(box).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ items: [{ itemId: 'i1', result: 'DIFFICULT' }] }))
    expect(await within(box).findByText(/Zapisano/)).toBeInTheDocument()
  })

  it('a mark can be taken back', async () => {
    api()
    const { user } = renderRoute('/kursy/c1')
    const radio = await screen.findByRole('radio', { name: 'been / gone: kłopot' })
    await user.click(radio)
    expect(radio).toHaveAttribute('aria-checked', 'true')
    await user.click(radio)
    expect(radio).toHaveAttribute('aria-checked', 'false')
  })

  it('shows three newest lessons and reveals the rest', async () => {
    api()
    const { user } = renderRoute('/kursy/c1')
    const list = await screen.findByRole('region', { name: 'Lekcje kursu' })
    expect(within(list).getAllByRole('link').map((a) => a.textContent)).toEqual(['Temat lekcji 7', '6Temat lekcji 6', '5Temat lekcji 5'])
    await user.click(within(list).getByRole('button', { name: 'Pokaż lekcje 1–4' }))
    expect(within(list).getAllByRole('link')).toHaveLength(7)
  })

  it('deleting asks first and says the lessons stay', async () => {
    const calls = api({ 'DELETE /api/courses/c1': () => new Response(null, { status: 204 }) })
    const { user, router } = renderRoute('/kursy/c1')
    await user.click(await screen.findByRole('button', { name: 'Ustawienia kursu' }))
    const settings = await screen.findByRole('dialog', { name: 'Ustawienia kursu' })
    await user.click(within(settings).getByRole('button', { name: 'Usuń kurs' }))
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false)
    const confirm = await screen.findByRole('alertdialog', { name: 'Usunąć kurs „B1 wtorki, dorośli”?' })
    expect(within(confirm).getByText(/Lekcje zostaną w Twojej historii/)).toBeInTheDocument()
    await user.click(within(confirm).getByRole('button', { name: 'Usuń kurs' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/kursy'))
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/courses/c1')).toBe(true)
  })

  it('settings save the changed course', async () => {
    const calls = api({ 'PATCH /api/courses/c1': json(200, { ...course, name: 'B1 środy' }) })
    const { user } = renderRoute('/kursy/c1')
    await user.click(await screen.findByRole('button', { name: 'Ustawienia kursu' }))
    const settings = await screen.findByRole('dialog', { name: 'Ustawienia kursu' })
    const name = within(settings).getByLabelText('Nazwa kursu')
    await user.clear(name)
    await user.type(name, 'B1 środy')
    await user.click(within(settings).getByRole('button', { name: 'Zapisz kurs' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toMatchObject({ name: 'B1 środy', cefrLevel: 'B1', defaultDurationMin: 60 }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('review bank lists everything and lets the teacher add and remove words', async () => {
    const calls = api({
      'POST /api/courses/c1/review-items': json(201, item('i4', 'boarding pass')),
      'DELETE /api/courses/c1/review-items/i2': () => new Response(null, { status: 204 }),
    })
    const { user } = renderRoute('/kursy/c1')
    expect(await screen.findByText(/Bank powtórek: 3 elementy, 1 opanowany/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Zobacz wszystkie' }))
    const bank = await screen.findByRole('dialog', { name: 'Bank powtórek' })
    await user.type(within(bank).getByLabelText('Słowo albo struktura'), 'boarding pass')
    await user.click(within(bank).getByRole('button', { name: 'Dodaj' }))
    await waitFor(() => expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ kind: 'VOCAB', text: 'boarding pass' }))
    await user.click(within(bank).getByRole('button', { name: 'Usuń delay' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE')).toBe(true))
  })

  it('a word already in the bank shows the server message', async () => {
    api({ 'POST /api/courses/c1/review-items': problem(409, 'REVIEW_ITEM_EXISTS', 'To słowo albo struktura jest już w banku powtórek.') })
    const { user } = renderRoute('/kursy/c1')
    await user.click(await screen.findByRole('button', { name: 'Zobacz wszystkie' }))
    const bank = await screen.findByRole('dialog', { name: 'Bank powtórek' })
    await user.type(within(bank).getByLabelText('Słowo albo struktura'), 'delay')
    await user.click(within(bank).getByRole('button', { name: 'Dodaj' }))
    expect(await within(bank).findByText('To słowo albo struktura jest już w banku powtórek.')).toBeInTheDocument()
  })

  it('is not a class register: no attendance, grades or student names', async () => {
    api()
    const { container } = renderRoute('/kursy/c1')
    await screen.findByRole('heading', { level: 1 })
    expect(container.textContent).not.toMatch(/obecno|ocen[ay]|nazwisk/i)
  })

  it('a new course without lessons invites to the first one', async () => {
    api({ 'GET /api/courses/c1': json(200, { ...course, lessons: [] }), 'GET /api/courses': json(200, [{ ...summary, lessonCount: 0, lastLessonNo: 0, nextLessonNo: 1 }]), 'GET /api/courses/c1/review-items': json(200, { nextLessonNo: 1, items: [] }) })
    renderRoute('/kursy/c1')
    expect(await screen.findByRole('link', { name: 'Przygotuj lekcję 1' })).toBeInTheDocument()
    expect(await screen.findByText(/Po pierwszej lekcji zobaczysz tu/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Ostatnie zajęcia' })).not.toBeInTheDocument()
  })
})

describe('lista kursów', () => {
  it('lists courses with level and next lesson', async () => {
    api()
    renderRoute('/kursy')
    expect(await screen.findByRole('link', { name: 'B1 wtorki, dorośli' })).toHaveAttribute('href', '/kursy/c1')
    expect(screen.getByText(/7 lekcji · następna: lekcja 7/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Nowy kurs' })).toHaveAttribute('href', '/kursy/nowy')
  })

  it('an empty list explains what a course is for', async () => {
    api({ 'GET /api/courses': json(200, []) })
    renderRoute('/kursy')
    expect(await screen.findByText(/Kurs to Twoja grupa/)).toBeInTheDocument()
  })
})
