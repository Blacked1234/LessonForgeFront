import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { CourseSummary } from '../api/types'

export const coursesKey = ['courses'] as const

export function useCourses() {
  return useQuery({ queryKey: coursesKey, queryFn: () => apiFetch<CourseSummary[]>('/api/courses') })
}
