import { describe, expect, it } from 'vitest'
import { relativeDate } from './relativeDate'

const now = new Date('2026-12-09T20:00:00+01:00')
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()
const H = 3_600_000
const D = 24 * H

describe('relativeDate', () => {
  it('describes recent moments in Polish', () => {
    expect(relativeDate(ago(20_000), now)).toBe('przed chwilą')
    expect(relativeDate(ago(15 * 60_000), now)).toBe('15 min temu')
    expect(relativeDate(ago(3 * H), now)).toBe('dziś')
    expect(relativeDate(ago(D), now)).toBe('wczoraj')
    expect(relativeDate(ago(3 * D), now)).toBe('3 dni temu')
    expect(relativeDate(ago(15 * D), now)).toBe('2 tyg. temu')
  })

  it('uses the calendar date for older moments', () => {
    expect(relativeDate('2026-11-12T10:00:00+01:00', now)).toBe('12 listopada')
  })
})
