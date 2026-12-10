import type { Stage, StageKey } from '../../api/types'
import { stageColor } from '../stageColors'

export type TimeSegment = { key: StageKey; minutes: number; color: 'p1' | 'p2' | 'p3' | null }

/** Suma minut etapów wobec czasu lekcji (zadanie rezerwowe się nie wlicza) i segmenty paska czasu. */
export function timeSum(stages: Stage[], durationMin: number): { total: number; ok: boolean; segments: TimeSegment[] } {
  const segments = stages.map((s) => ({ key: s.key, minutes: s.durationMin, color: stageColor(s.key) }))
  const total = segments.reduce((n, s) => n + s.minutes, 0)
  return { total, ok: total === durationMin, segments }
}
