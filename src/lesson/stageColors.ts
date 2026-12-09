import type { StageKey } from '../api/types'

export const stageName: Record<StageKey, string> = {
  WARM_UP: 'Rozgrzewka', RECALL: 'Powtórka', PRESENTATION: 'Prezentacja', CONTROLLED_PRACTICE: 'Praktyka',
  FREER_PRACTICE: 'Praktyka swobodniejsza', PRODUCTION: 'Produkcja', WRAP_UP: 'Podsumowanie',
}

/** Kolory PPP: Prezentacja = Atrament, Praktyka = Zakreślacz, Produkcja = Karteczka; reszta neutralna. */
export function stageColor(key: StageKey): 'p1' | 'p2' | 'p3' | null {
  if (key === 'PRESENTATION') return 'p1'
  if (key === 'CONTROLLED_PRACTICE' || key === 'FREER_PRACTICE') return 'p2'
  if (key === 'PRODUCTION') return 'p3'
  return null
}

export const stageAnchor = (key: StageKey | 'RESERVE' | 'CELE') => `etap-${key}`
