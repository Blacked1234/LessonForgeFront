/** Błąd API w formacie ProblemDetail: kod maszynowy, komunikat po polsku i błędy pól formularza. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly detail: string
  readonly errors: Record<string, string>
  readonly props: Record<string, unknown>

  constructor(status: number, code: string, detail: string, errors: Record<string, string> = {}, props: Record<string, unknown> = {}) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.detail = detail
    this.errors = errors
    this.props = props
  }
}

const STANDARD = new Set(['type', 'title', 'status', 'detail', 'instance', 'code', 'errors'])

/** Zamienia odpowiedź z błędem na ApiError; obce odpowiedzi dostają ogólny komunikat. */
export async function toApiError(response: Response): Promise<ApiError> {
  const type = response.headers.get('Content-Type') ?? ''
  if (type.includes('json')) {
    try {
      const body = (await response.json()) as Record<string, unknown>
      const props = Object.fromEntries(Object.entries(body).filter(([k]) => !STANDARD.has(k)))
      return new ApiError(
        response.status,
        typeof body.code === 'string' ? body.code : `HTTP_${response.status}`,
        typeof body.detail === 'string' ? body.detail : 'Coś poszło nie tak. Spróbuj ponownie.',
        (body.errors as Record<string, string>) ?? {},
        props,
      )
    } catch {
      // niepoprawny JSON: ogólny komunikat poniżej
    }
  }
  return new ApiError(response.status, `HTTP_${response.status}`, 'Coś poszło nie tak. Spróbuj ponownie.')
}

export const networkError = () =>
  new ApiError(0, 'NETWORK', 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.')
