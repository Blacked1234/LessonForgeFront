import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../app/queryClient'
import { json } from '../test/api'
import { lessonResponse } from '../test/lesson'
import { useLessonPolling } from './useLessonPolling'

afterEach(() => vi.unstubAllGlobals())

const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={createQueryClient()}>{children}</QueryClientProvider>
const fast = { pollMs: 20, backoffMs: [20, 40] }

function sequence(...steps: Array<() => Response>) {
  let i = 0
  const fetchMock = vi.fn(async () => steps[Math.min(i++, steps.length - 1)]())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('odpytywanie lekcji', () => {
  it('polls while the lesson is being prepared and stops when it is ready', async () => {
    const fetchMock = sequence(
      () => json(200, lessonResponse({ status: 'QUEUED', content: null })),
      () => json(200, lessonResponse({ status: 'GENERATING', content: null })),
      () => json(200, lessonResponse()),
    )
    const { result } = renderHook(() => useLessonPolling('l7', fast), { wrapper })
    await waitFor(() => expect(result.current.lesson?.status).toBe('READY'))
    const calls = fetchMock.mock.calls.length
    await new Promise((r) => setTimeout(r, 120))
    expect(fetchMock.mock.calls.length).toBe(calls)
  })

  it('a network outage means reconnecting, not a failed lesson, and polling resumes', async () => {
    let online = true
    let n = 0
    vi.stubGlobal('fetch', vi.fn(async () => {
      n++
      if (n === 2 || n === 3) { online = false; throw new TypeError('Failed to fetch') }
      online = true
      return json(200, lessonResponse({ status: n < 5 ? 'GENERATING' : 'READY', content: n < 5 ? null : undefined }))
    }))
    const { result } = renderHook(() => useLessonPolling('l7', fast), { wrapper })
    await waitFor(() => expect(result.current.reconnecting).toBe(true))
    expect(result.current.lesson?.status).toBe('GENERATING')
    await waitFor(() => expect(result.current.lesson?.status).toBe('READY'))
    expect(result.current.reconnecting).toBe(false)
    expect(online).toBe(true)
  })

  it('during a longer outage the gaps between attempts grow', async () => {
    const at: number[] = []
    vi.stubGlobal('fetch', vi.fn(async () => {
      at.push(performance.now())
      if (at.length > 1) throw new TypeError('Failed to fetch')
      return json(200, lessonResponse({ status: 'GENERATING', content: null }))
    }))
    renderHook(() => useLessonPolling('l7', { pollMs: 10, backoffMs: [20, 80, 300] }), { wrapper })
    await waitFor(() => expect(at.length).toBeGreaterThanOrEqual(4), { timeout: 3000 })
    expect(at[3] - at[2]).toBeGreaterThanOrEqual(70) // druga przerwa dłuższa niż pierwsza (20 ms)
    await new Promise((r) => setTimeout(r, 150))
    expect(at).toHaveLength(4) // trzecia: 300 ms
  })

  it('keeps polling while a section regeneration job runs', async () => {
    const running = lessonResponse({ latestJob: { id: 'j2', scope: 'SECTION', sectionKey: 'PRODUCTION', status: 'RUNNING', createdAt: '2026-12-09T19:00:00Z' } })
    const fetchMock = sequence(() => json(200, running), () => json(200, lessonResponse()))
    const { result } = renderHook(() => useLessonPolling('l7', fast), { wrapper })
    await waitFor(() => expect(result.current.lesson?.latestJob?.status).toBe('SUCCEEDED'))
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2)
  })
})
