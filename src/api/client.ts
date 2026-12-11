import { getBffBaseUrl } from '../lib/bffBaseUrl'
import type { ApiError } from './types'

export const UNAUTHORIZED_EVENT = 'fiap-x:unauthorized'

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

function notifyUnauthorized(status: number): void {
  if (status !== 401 || typeof window === 'undefined') {
    return
  }
  window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
}

type RequestOptions = {
  method?: string
  token?: string | null
  body?: BodyInit | null
  headers?: Record<string, string>
  parseJson?: boolean
}

export type UploadProgressCallback = (percent: number) => void

async function parseApiErrorFromText(status: number, statusText: string, text: string): Promise<ApiError> {
  const fallback: ApiError = {
    status,
    title: statusText || 'Erro na requisição',
  }

  if (!text) {
    return fallback
  }

  try {
    const payload = JSON.parse(text) as {
      title?: string
      detail?: string
      errors?: string[] | Record<string, string[]>
    }
    if (payload.title || payload.detail) {
      return {
        status,
        title: payload.title ?? fallback.title,
        detail: payload.detail,
      }
    }
    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      return { status, title: payload.errors[0] }
    }
  } catch {
    // ignore non-JSON body
  }

  return fallback
}

async function readApiError(response: Response): Promise<ApiError> {
  const text = await response.text()
  return parseApiErrorFromText(response.status, response.statusText, text)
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
    const apiError = await readApiError(response)
    notifyUnauthorized(apiError.status)
    throw new BffApiError(apiError)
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

export function bffUpload<T = unknown>(
  path: string,
  options: {
    token: string
    body: FormData
    onProgress?: UploadProgressCallback
  },
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${getBffBaseUrl()}${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${options.token}`)
    xhr.responseType = 'text'

    xhr.upload.onprogress = (event) => {
      if (!options.onProgress || !event.lengthComputable || event.total <= 0) {
        return
      }
      const percent = Math.max(0, Math.min(100, (event.loaded / event.total) * 100))
      options.onProgress(percent)
    }

    xhr.onload = () => {
      void (async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (!xhr.responseText) {
            resolve(undefined as T)
            return
          }
          try {
            resolve(JSON.parse(xhr.responseText) as T)
          } catch (err) {
            reject(err)
          }
          return
        }

        const apiError = await parseApiErrorFromText(
          xhr.status,
          xhr.statusText,
          xhr.responseText ?? '',
        )
        notifyUnauthorized(apiError.status)
        reject(new BffApiError(apiError))
      })()
    }

    xhr.onerror = () => {
      reject(
        new BffApiError({
          status: 0,
          title: 'Falha de rede no upload',
        }),
      )
    }

    xhr.send(options.body)
  })
}
