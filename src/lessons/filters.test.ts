import { describe, expect, it } from 'vitest'
import { filtersToQuery, queryToFilters } from './filters'

describe('filtry lekcji w adresie', () => {
  it('skips empty filters and the first page', () => {
    expect(filtersToQuery({ q: 'present', language: 'EN' })).toBe('q=present&language=EN')
    expect(filtersToQuery({ q: '  ', level: '', page: 1 })).toBe('')
    expect(filtersToQuery({ status: 'READY', page: 3 })).toBe('status=READY&page=3')
  })

  it('reads them back, with Polish letters', () => {
    expect(queryToFilters('?q=podr%C3%B3%C5%BCe&courseId=c1&page=2')).toEqual({ q: 'podróże', courseId: 'c1', page: 2 })
    expect(queryToFilters(filtersToQuery({ q: 'a&b', language: 'DE', level: 'B2' }))).toEqual({ q: 'a&b', language: 'DE', level: 'B2' })
  })

  it('ignores values the server would reject', () => {
    expect(queryToFilters('?language=XX&level=Z9&status=BOOM&page=-4')).toEqual({})
  })
})
