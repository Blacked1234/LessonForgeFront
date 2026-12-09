import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { UsageResponse } from '../api/types'

export const usageKey = ['usage'] as const

/** Wykorzystanie limitu lekcji i limity planu; unieważniane po utworzeniu lekcji i po poprawce. */
export function useUsage() {
  return useQuery({ queryKey: usageKey, queryFn: () => apiFetch<UsageResponse>('/api/me/usage') })
}
