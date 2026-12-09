import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'
import type { MeResponse } from '../api/types'

export const meKey = ['me'] as const

/** Zalogowany lektor; błąd 401 oznacza brak sesji. */
export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: () => apiFetch<MeResponse>('/api/me'), staleTime: 5 * 60_000 })
}
