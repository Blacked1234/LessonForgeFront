import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiDownload, apiFetch, pushUnauthenticatedHandler, setUnauthenticatedHandler } from './client'
import { ApiError } from './errors'

type Call = { url: string; init: RequestInit }
let calls: Call[] = []

function json(status: number, body: unknown, type = 'application/json') {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}
function problem(status: number, body: Record<string, unknown>) {
  return json(status, { type: 'about:blank', status, ...body }, 'application/problem+json')
}
function clearCookies() {
  document.cookie.split(';').forEach((c) => { document.cookie = c.split('=')[0].trim() + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' })
}
function mockFetch(...responses: Array<Response | ((url: string) => Response)>) {
  const queue = [...responses]
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init })
    const next = queue.shift()
    if (!next) throw new Error('unexpected fetch ' + url)
    return typeof next === 'function' ? next(url) : next
  }))
}
const header = (c: Call, name: string) => new Headers(c.init.headers).get(name)

beforeEach(() => { calls = []; clearCookies() })
afterEach(() => { vi.unstubAllGlobals(); setUnauthenticatedHandler(() => {}) })

describe('apiFetch', () => {
  it('fetches a csrf token before the first state-changing request and sends it as X-XSRF-TOKEN', async () => {
    mockFetch(
      () => { document.cookie = 'XSRF-TOKEN=abc123; path=/'; return json(200, { headerName: 'X-XSRF-TOKEN', token: 'x' }) },
      json(201, { id: '1' }),
    )
    const result = await apiFetch<{ id: string }>('/api/courses', { method: 'POST', json: { name: 'B1' } })
    expect(result).toEqual({ id: '1' })
    expect(calls[0].url).toBe('/api/auth/csrf')
    expect(header(calls[1], 'X-XSRF-TOKEN')).toBe('abc123')
    expect(header(calls[1], 'Content-Type')).toBe('application/json')
    expect(calls[1].init.body).toBe('{"name":"B1"}')
    expect(calls[1].init.credentials).toBe('same-origin')
  })

  it('does not send csrf on GET', async () => {
    mockFetch(json(200, { ok: true }))
    await apiFetch('/api/me')
    expect(calls).toHaveLength(1)
    expect(header(calls[0], 'X-XSRF-TOKEN')).toBeNull()
  })

  it('refreshes the token once after 403 FORBIDDEN and retries once', async () => {
    document.cookie = 'XSRF-TOKEN=old; path=/'
    mockFetch(
      problem(403, { code: 'FORBIDDEN', detail: 'Brak dostępu' }),
      () => { document.cookie = 'XSRF-TOKEN=fresh; path=/'; return json(200, {}) },
      json(200, { done: true }),
    )
    await expect(apiFetch('/api/lessons', { method: 'POST', json: {} })).resolves.toEqual({ done: true })
    expect(header(calls[2], 'X-XSRF-TOKEN')).toBe('fresh')
  })

  it('gives up after the second 403', async () => {
    document.cookie = 'XSRF-TOKEN=old; path=/'
    mockFetch(problem(403, { code: 'FORBIDDEN', detail: 'Brak dostępu' }), json(200, {}), problem(403, { code: 'FORBIDDEN', detail: 'Brak dostępu' }))
    await expect(apiFetch('/api/lessons', { method: 'POST', json: {} })).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' })
  })

  it('maps a ProblemDetail with field errors to ApiError', async () => {
    document.cookie = 'XSRF-TOKEN=t; path=/'
    mockFetch(problem(400, { code: 'VALIDATION_FAILED', detail: 'Popraw zaznaczone pola.', errors: { email: 'To nie wygląda na adres e-mail.' } }))
    const error = (await apiFetch('/api/auth/register', { method: 'POST', json: {} }).catch((e: unknown) => e)) as ApiError
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.detail).toBe('Popraw zaznaczone pola.')
    expect(error.errors.email).toBe('To nie wygląda na adres e-mail.')
  })

  it('keeps extra problem properties such as nextSlotAt', async () => {
    document.cookie = 'XSRF-TOKEN=t; path=/'
    mockFetch(problem(429, { code: 'LESSON_QUOTA_EXCEEDED', detail: 'Limit', nextSlotAt: '2026-12-14T09:00:00Z' }))
    const error = (await apiFetch('/api/lessons', { method: 'POST', json: {} }).catch((e: unknown) => e)) as ApiError
    expect(error.props.nextSlotAt).toBe('2026-12-14T09:00:00Z')
  })

  it('calls the unauthenticated handler on 401', async () => {
    const handler = vi.fn()
    setUnauthenticatedHandler(handler)
    mockFetch(problem(401, { code: 'UNAUTHENTICATED', detail: 'Zaloguj się, aby kontynuować.' }))
    await expect(apiFetch('/api/me')).rejects.toMatchObject({ status: 401 })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('a pushed handler replaces the base one until it is removed', async () => {
    const base = vi.fn()
    const editor = vi.fn()
    setUnauthenticatedHandler(base)
    const remove = pushUnauthenticatedHandler(editor)
    mockFetch(problem(401, { code: 'UNAUTHENTICATED', detail: 'x' }), problem(401, { code: 'UNAUTHENTICATED', detail: 'x' }))
    await apiFetch('/api/me').catch(() => undefined)
    expect(editor).toHaveBeenCalledOnce()
    expect(base).not.toHaveBeenCalled()
    remove()
    await apiFetch('/api/me').catch(() => undefined)
    expect(base).toHaveBeenCalledOnce()
  })

  it('reports network failures as status 0 NETWORK', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(apiFetch('/api/me')).rejects.toMatchObject({ status: 0, code: 'NETWORK' })
  })

  it('returns undefined for 204', async () => {
    document.cookie = 'XSRF-TOKEN=t; path=/'
    mockFetch(new Response(null, { status: 204 }))
    await expect(apiFetch('/api/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })
})

describe('apiDownload', () => {
  it('reads the file name from Content-Disposition', async () => {
    mockFetch(new Response('%PDF', {
      status: 200,
      headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="have-you-ever-skrypt.pdf"' },
    }))
    const { blob, fileName } = await apiDownload('/api/lessons/1/export?variant=teacher')
    expect(fileName).toBe('have-you-ever-skrypt.pdf')
    expect(new Headers(calls[0].init.headers).get('Accept')).toBe('*/*') // nie JSON: backend odrzuciłby prośbę o PDF (406)
    expect(await blob.text()).toBe('%PDF')
  })
})
