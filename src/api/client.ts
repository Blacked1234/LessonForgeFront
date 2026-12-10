import { ApiError, networkError, toApiError } from './errors'

/**
 * Cienki klient API. Sesja w ciasteczku (ta sama domena), CSRF w trybie SPA: przy żądaniach innych niż GET
 * nagłówek X-XSRF-TOKEN z wartością ciasteczka XSRF-TOKEN; brak ciasteczka → najpierw GET /api/auth/csrf.
 */
type ApiInit = RequestInit & { json?: unknown }

let baseHandler: () => void = () => {}
const pushed: Array<() => void> = []

/** Podstawowa reakcja na brak sesji (401): ustawia ją korzeń aplikacji. */
export function setUnauthenticatedHandler(handler: () => void) {
  baseHandler = handler
}

/**
 * Ekran przejmuje reakcję na 401 na czas swojego życia (np. edytor lekcji otwiera okno logowania,
 * zamiast przenosić na stronę logowania i gubić zmiany). Zwraca funkcję przywracającą poprzednią.
 */
export function pushUnauthenticatedHandler(handler: () => void): () => void {
  pushed.push(handler)
  return () => {
    const i = pushed.lastIndexOf(handler)
    if (i >= 0) pushed.splice(i, 1)
  }
}

const onUnauthenticated = () => (pushed.at(-1) ?? baseHandler)()

function readCookie(name: string): string | undefined {
  return document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.slice(name.length + 1)
}

async function refreshCsrf(): Promise<string | undefined> {
  await send('/api/auth/csrf', { method: 'GET' })
  return readCookie('XSRF-TOKEN')
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(path, { credentials: 'same-origin', ...init })
  } catch {
    throw networkError()
  }
}

async function request(path: string, init: ApiInit = {}, retried = false): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')
  let body = init.body
  if (init.json !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(init.json)
  }
  if (method !== 'GET' && method !== 'HEAD') {
    const token = readCookie('XSRF-TOKEN') ?? (await refreshCsrf())
    if (token) headers.set('X-XSRF-TOKEN', decodeURIComponent(token))
  }
  const { json: _json, ...rest } = init
  const response = await send(path, { ...rest, method, headers, body })
  if (response.ok) return response

  const error = await toApiError(response)
  if (error.status === 401) onUnauthenticated()
  if (error.status === 403 && error.code === 'FORBIDDEN' && method !== 'GET' && !retried) {
    await refreshCsrf() // token mógł się zmienić po zalogowaniu albo wygaśnięciu sesji
    return request(path, init, true)
  }
  throw error
}

export async function apiFetch<T = unknown>(path: string, init?: ApiInit): Promise<T> {
  const response = await request(path, init)
  if (response.status === 204) return undefined as T
  const type = response.headers.get('Content-Type') ?? ''
  return (type.includes('json') ? await response.json() : await response.text()) as T
}

/** Pobranie pliku (PDF): treść i nazwa z nagłówka Content-Disposition. */
export async function apiDownload(path: string): Promise<{ blob: Blob; fileName: string }> {
  const response = await request(path, { headers: { Accept: '*/*' } })
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const match = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(disposition)
  const fileName = match ? decodeURIComponent(match[1] ?? match[2]) : 'lekcja.pdf'
  return { blob: await response.blob(), fileName }
}

export { ApiError }
