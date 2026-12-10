import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { CourseSummary } from '../api/types'

export const coursesKey = ['courses'] as const

export function useCourses() {
  return useQuery({ queryKey: coursesKey, queryFn: () => apiFetch<CourseSummary[]>('/api/courses') })
}

export const courseKey = (id: string) => ['course', id] as const
export const reviewItemsKey = (courseId: string) => ['review-items', courseId] as const
