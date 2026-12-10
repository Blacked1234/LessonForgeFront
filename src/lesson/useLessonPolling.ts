import { useQuery } from '@tanstack/react-query'
import { useRef } from 'react'
import { apiFetch } from '../api/client'
import { ApiError } from '../api/errors'
import type { LessonResponse } from '../api/types'

export const lessonKey = (id: string) => ['lesson', id] as const

type Options = { pollMs?: number; backoffMs?: number[] }

/** Czy lekcja albo zadanie poprawki jeszcze trwa. */
export function inProgress(lesson?: LessonResponse): boolean {
  if (!lesson) return true
  const job = lesson.latestJob?.status
  return lesson.status === 'QUEUED' || lesson.status === 'GENERATING' || job === 'QUEUED' || job === 'RUNNING'
}

/**
 * Lekcja z odpytywaniem co 2 s, dopóki trwa generacja albo poprawka. Przy braku sieci odstępy rosną
 * (2 → 4 → 8 → 15 s), a `reconnecting` mówi „łączę ponownie” zamiast pokazywać błąd lekcji.
 */
export function useLessonPolling(id: string, { pollMs = 2000, backoffMs = [2000, 4000, 8000, 15000] }: Options = {}) {
  const failures = useRef(0) // nieudane próby z rzędu (licznik React Query zeruje się przy każdej próbie)
  const query = useQuery({
    queryKey: lessonKey(id),
    queryFn: async () => {
      try {
        const lesson = await apiFetch<LessonResponse>(`/api/lessons/${id}`)
        failures.current = 0
        return lesson
      } catch (e) {
        failures.current++
        throw e
      }
    },
    retry: false,
    refetchInterval: (q) => {
      const error = q.state.error
      if (error instanceof ApiError && error.status === 0) {
        const n = Math.max(failures.current, 1)
        return backoffMs[Math.min(n - 1, backoffMs.length - 1)]
      }
      if (error) return false
      return inProgress(q.state.data) ? pollMs : false
    },
  })
  const reconnecting = query.error instanceof ApiError && query.error.status === 0
  return { lesson: query.data, fetchedAt: query.dataUpdatedAt, reconnecting, error: reconnecting ? undefined : (query.error as ApiError | null), refetch: query.refetch }
}
