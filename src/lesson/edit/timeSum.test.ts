import { describe, expect, it } from 'vitest'
import { sampleContent } from '../../test/lesson'
import { timeSum } from './timeSum'

describe('suma czasu etapów', () => {
  it('adds up the stages and colours PPP segments', () => {
    const r = timeSum(sampleContent.stages, 60)
    expect(r).toMatchObject({ total: 60, ok: true })
    expect(r.segments.map((s) => s.minutes)).toEqual([5, 7, 15, 10, 18, 5])
    expect(r.segments.find((s) => s.key === 'PRESENTATION')!.color).toBe('p1')
    expect(r.segments.find((s) => s.key === 'CONTROLLED_PRACTICE')!.color).toBe('p2')
    expect(r.segments.find((s) => s.key === 'PRODUCTION')!.color).toBe('p3')
    expect(r.segments.find((s) => s.key === 'WARM_UP')!.color).toBeNull()
  })

  it('reports a mismatch with the lesson length', () => {
    const stages = sampleContent.stages.map((s) => (s.key === 'CONTROLLED_PRACTICE' ? { ...s, durationMin: 12 } : s))
    expect(timeSum(stages, 60)).toMatchObject({ total: 62, ok: false })
  })
})
