import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { byFullText, json, me, mockApi, usage } from '../test/api'
import { renderRoute } from '../test/render'

afterEach(() => vi.unstubAllGlobals())

const course = { id: 'c1', name: 'B1 wtorki, dorośli', language: 'EN', cefrLevel: 'B1', learnerGoal: { kind: 'TRAVEL' }, lessonCount: 6, lastLessonNo: 6, defaultDurationMin: 60, nextLessonNo: 7, dueNextCount: 5, pendingFeedback: true, lastLessonId: 'l6', createdAt: '2026-10-01T10:00:00Z' }
const lessons = [
  { id: 'l6', title: 'Have you ever…? Podróże w Present Perfect', language: 'EN', cefrLevel: 'B1', lessonType: 'GRAMMAR', status: 'READY', createdAt: new Date(Date.now() - 86_400_000).toISOString() },
  { id: 'l9', title: 'Pretérito indefinido', language: 'ES', cefrLevel: 'A2', lessonType: 'GRAMMAR', status: 'GENERATING', createdAt: new Date().toISOString() },
]

describe('pulpit', () => {
  it('shows each course with its next lesson, review count and the feedback reminder', async () => {
    mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]),
      'GET /api/lessons': json(200, { items: lessons, page: 0, totalPages: 1, totalItems: 2 }) })
    renderRoute('/pulpit')
    expect(await screen.findByText('B1 wtorki, dorośli')).toBeInTheDocument()
    expect(screen.getByText(byFullText('Następna: lekcja 7 · 5 słów w powtórce'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Lekcja 7' })).toHaveAttribute('href', '/lekcje/nowa?kurs=c1')
    expect(screen.getByRole('link', { name: 'Po lekcji 6: zaznacz, co sprawiało kłopot' })).toHaveAttribute('href', '/kursy/c1')
    expect(screen.getByRole('link', { name: /Przygotuj lekcję/ })).toHaveAttribute('href', '/lekcje/nowa')
  })

  it('lists recent lessons with their status', async () => {
    mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, [course]),
      'GET /api/lessons': json(200, { items: lessons, page: 0, totalPages: 1, totalItems: 2 }) })
    renderRoute('/pulpit')
    expect(await screen.findByRole('link', { name: /Have you ever/ })).toHaveAttribute('href', '/lekcje/l6')
    expect(screen.getByText('Gotowa')).toBeInTheDocument()
    expect(screen.getByText('Przygotowuje się…')).toBeInTheDocument()
    expect(screen.getByText(/wczoraj/)).toBeInTheDocument()
  })

  it('guides a new teacher when there is nothing yet', async () => {
    mockApi({ 'GET /api/me': json(200, me), 'GET /api/me/usage': json(200, usage), 'GET /api/courses': json(200, []),
      'GET /api/lessons': json(200, { items: [], page: 0, totalPages: 0, totalItems: 0 }) })
    renderRoute('/pulpit')
    expect(await screen.findByText(/Załóż pierwszy kurs/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Załóż kurs' })).toHaveAttribute('href', '/kursy/nowy')
  })
})
