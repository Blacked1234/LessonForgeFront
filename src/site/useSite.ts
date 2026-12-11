import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../api/client'

export type SiteConfig = { inviteRequired: boolean; operatorName?: string | null; contactEmail?: string | null }

/** Ustawienia tej instalacji: zaproszenia, kto ją prowadzi i adres kontaktowy. */
export function useSite() {
  return useQuery({ queryKey: ['site'], queryFn: () => apiFetch<SiteConfig>('/api/public/config'), staleTime: Infinity }).data
}
