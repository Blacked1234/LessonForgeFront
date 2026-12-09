import { describe, expect, it } from 'vitest'
import { highlight } from './highlight'

describe('highlight', () => {
  it('matches without case and Polish diacritics and keeps the original letters', () => {
    expect(highlight('Podróże w Present Perfect', 'podroze')).toEqual([
      { text: 'Podróże', match: true },
      { text: ' w Present Perfect', match: false },
    ])
    expect(highlight('Podróże w Present Perfect', 'PODRÓŻE')[0]).toEqual({ text: 'Podróże', match: true })
  })

  it('highlights every word of the query', () => {
    expect(highlight('Have you ever: present perfect', 'perfect present')).toEqual([
      { text: 'Have you ever: ', match: false },
      { text: 'present', match: true },
      { text: ' ', match: false },
      { text: 'perfect', match: true },
    ])
  })

  it('returns the text untouched for an empty query or no match', () => {
    expect(highlight('Mein letztes Wochenende', '')).toEqual([{ text: 'Mein letztes Wochenende', match: false }])
    expect(highlight('Mein letztes Wochenende', 'xyz')).toEqual([{ text: 'Mein letztes Wochenende', match: false }])
  })
})
