import { getBffBaseUrl } from '../lib/bffBaseUrl'
import type { ApiError } from './types'

export class BffApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail?: string

  constructor(error: ApiError) {
    super(error.detail ?? error.title)
    this.name = 'BffApiError'
    this.status = error.status
    this.title = error.title
    this.detail = error.detail
  }
}

type RequestOptions = {
  method?: string
  token?: string | null
  body?: BodyInit | null
  headers?: Record<string, string>
  parseJson?: boolean
}

async function readApiError(response: Response): Promise<ApiError> {
  const fallback: ApiError = {
    status: response.status,
    title: response.statusText || 'Erro na requisição',
  }

  try {
    const payload = (await response.json()) as {
      title?: string
      detail?: string
      errors?: string[] | Record<string, string[]>
    }
    if (payload.title || payload.detail) {
      return {
        status: response.status,
        title: payload.title ?? fallback.title,
        detail: payload.detail,
      }
    }
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      return { status: response.status, title: payload.errors[0] }
    }
  } catch {
    // ignore non-JSON body
  }

  return fallback
}

export async function bffFetch<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }

  const response = await fetch(`${getBffBaseUrl()}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body,
  })

  if (!response.ok) {
    throw new BffApiError(await readApiError(response))
  }

  if (options.parseJson === false) {
    return response as T
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
