import { vi } from 'vitest'

export type Handler = (req: { url: URL; method: string; body: unknown }) => Response | Promise<Response>
export type Recorded = { method: string; path: string; search: string; body: unknown }

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
export const problem = (status: number, code: string, detail: string, extra: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ status, code, detail, ...extra }), { status, headers: { 'Content-Type': 'application/problem+json' } })

/**
 * Atrapa API: klucz "METODA /ścieżka" (bez query) → odpowiedź albo funkcja. Nieznane trasy dostają 404.
 * Zwraca listę wykonanych żądań, żeby testy mogły sprawdzić wysłane dane.
 */
export function mockApi(routes: Record<string, Response | Handler | (() => Response)>): Recorded[] {
  const calls: Recorded[] = []
  document.cookie = 'XSRF-TOKEN=test-token; path=/'
  vi.stubGlobal('fetch', vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost')
    const method = (init.method ?? 'GET').toUpperCase()
    let body: unknown = init.body
    if (typeof init.body === 'string') { try { body = JSON.parse(init.body) } catch { /* zostaje tekst */ } }
    calls.push({ method, path: url.pathname, search: url.search, body })
    const route = routes[`${method} ${url.pathname}`]
    if (!route) return problem(404, 'NOT_FOUND', `Brak atrapy: ${method} ${url.pathname}`)
    if (route instanceof Response) return route.clone()
    return (route as Handler)({ url, method, body })
  }))
  return calls
}

export const me = { id: 'u1', email: 'ewa@szkola.pl', name: 'Ewa', role: 'TEACHER', plan: 'STANDARD' }
export const usage = {
  plan: 'STANDARD',
  lessons: { used: 3, limit: 8, nextSlotAt: null },
  limits: { lessonsPer7Days: 8, filesPerLesson: 6, pagesPerLesson: 15, maxFileMb: 20, sectionRegensPerLesson: 10, libraryAccess: true, maxCourses: null, slides: false },
}

/** Dopasowanie po pełnym tekście elementu, gdy tekst jest podzielony znacznikami (np. <b>3 z 8</b> lekcji). */
export const byFullText = (text: string) => (_: string, el: Element | null) =>
  el?.textContent === text && Array.from(el.children).every((c) => c.textContent !== text)
