import type { ApiError, Mission, ReservationPayload, ReservationResult } from '../../shared/booking'

/** Error surfaced to the UI: a stable code, a human message and optional per-field messages. */
export class RequestError extends Error {
  readonly code: string
  readonly status: number
  readonly fields?: Record<string, string>

  constructor(code: string, message: string, status = 0, fields?: Record<string, string>) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(15_000)
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: { Accept: 'application/json', ...init.headers },
      signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    const timedOut = err instanceof DOMException && err.name === 'TimeoutError'
    throw new RequestError(
      timedOut ? 'timeout' : 'network',
      timedOut
        ? 'The station took too long to answer. Please try again.'
        : 'We could not reach mission control. Check your connection and try again.',
    )
  }

  const body = (await res.json().catch(() => null)) as T | ApiError | null
  if (!res.ok) {
    const e = (body as ApiError | null)?.error
    throw new RequestError(
      e?.code ?? 'http_' + res.status,
      e?.message ?? 'Something went wrong. Please try again.',
      res.status,
      e?.fields,
    )
  }
  return body as T
}

export const api = {
  missions: (signal?: AbortSignal) => request<{ missions: Mission[] }>('/missions', { signal }),

  reserve: (payload: ReservationPayload, idempotencyKey: string) =>
    request<ReservationResult>('/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(payload),
    }),
}
