/** Filtry listy lekcji trzymane w adresie: /lekcje?q=…&language=EN&page=2 (strony liczone od 1). */
export type LessonFilters = { q?: string; language?: string; level?: string; courseId?: string; status?: string; page?: number }

export const languages = ['EN', 'DE', 'FR', 'ES'] as const
export const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
export const statuses = ['READY', 'GENERATING', 'QUEUED', 'FAILED'] as const

export function filtersToQuery({ q, language, level, courseId, status, page }: LessonFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ q: q?.trim(), language, level, courseId, status })) if (value) params.set(key, value)
  if (page && page > 1) params.set('page', String(page))
  return params.toString()
}

const allowed = (list: readonly string[], value: string | null) => (value && list.includes(value) ? value : undefined)

/** Wartości spoza list pomijamy: serwer odrzuciłby całe zapytanie. */
export function queryToFilters(search: string): LessonFilters {
  const params = new URLSearchParams(search)
  const page = Number(params.get('page'))
  const all: LessonFilters = {
    q: params.get('q')?.trim() || undefined,
    language: allowed(languages, params.get('language')),
    level: allowed(levels, params.get('level')),
    courseId: params.get('courseId') || undefined,
    status: allowed(statuses, params.get('status')),
    page: Number.isInteger(page) && page > 1 ? page : undefined,
  }
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined))
}
