import { describe, expect, it } from 'vitest'
import { clickPage, rangeSize } from './pageRange'

describe('wybór zakresu stron', () => {
  it('first click selects one page, next clicks extend the range', () => {
    expect(clickPage({}, 42)).toEqual({ from: 42, to: 42 })
    expect(clickPage({ from: 42, to: 42 }, 44)).toEqual({ from: 42, to: 44 })
    expect(clickPage({ from: 42, to: 44 }, 40)).toEqual({ from: 40, to: 44 })
    expect(clickPage({ from: 42, to: 44 }, 46)).toEqual({ from: 42, to: 46 })
  })

  it('clicking the only selected page clears the range', () => {
    expect(clickPage({ from: 42, to: 42 }, 42)).toEqual({})
  })

  it('clicking inside a longer range shrinks it to start there', () => {
    expect(clickPage({ from: 40, to: 46 }, 43)).toEqual({ from: 43, to: 43 })
  })

  it('counts pages of a range, or all pages without one', () => {
    expect(rangeSize({ from: 42, to: 45 }, 120)).toBe(4)
    expect(rangeSize({}, 120)).toBe(120)
  })
})
