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

function putToSignedUrlOnce(
  uploadUrl: string,
  file: File,
  options: {
    maxBytes: number
    onProgress?: UploadProgressCallback
    signal?: AbortSignal
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DOMException('Upload cancelado.', 'AbortError'))
      return
    }

    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl)
    const contentType = file.type || 'application/octet-stream'
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.setRequestHeader('x-goog-content-length-range', `0,${options.maxBytes}`)

    const onAbort = () => {
      xhr.abort()
    }
    options.signal?.addEventListener('abort', onAbort, { once: true })

    xhr.upload.onprogress = (event) => {
      if (!options.onProgress || !event.lengthComputable || event.total <= 0) {
        return
      }
      const percent = Math.max(0, Math.min(100, (event.loaded / event.total) * 100))
      options.onProgress(percent)
    }

    xhr.onload = () => {
      options.signal?.removeEventListener('abort', onAbort)
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
        return
      }
      reject(
        new BffApiError({
          status: xhr.status,
          title: 'Falha ao enviar o arquivo ao storage',
          detail: xhr.statusText || undefined,
        }),
      )
    }

    xhr.onerror = () => {
      options.signal?.removeEventListener('abort', onAbort)
      reject(
        new BffApiError({
          status: 0,
          title: 'Falha de rede no upload',
        }),
      )
    }

    xhr.onabort = () => {
      options.signal?.removeEventListener('abort', onAbort)
      reject(new DOMException('Upload cancelado.', 'AbortError'))
    }

    xhr.send(file)
  })
}

function isRetryableUploadError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return false
  }
  if (err instanceof BffApiError) {
    return err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504
  }
  return false
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Upload cancelado.', 'AbortError'))
      return
    }
    const timer = window.setTimeout(() => resolve(), ms)
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(new DOMException('Upload cancelado.', 'AbortError'))
      },
      { once: true },
    )
  })
}

export async function putToSignedUrl(
  uploadUrl: string,
  file: File,
  options: {
    maxBytes: number
    onProgress?: UploadProgressCallback
    signal?: AbortSignal
  },
): Promise<void> {
  const maxAttempts = 3
  let lastError: unknown

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await putToSignedUrlOnce(uploadUrl, file, options)
      return
    } catch (err) {
      lastError = err
      if (attempt >= maxAttempts || !isRetryableUploadError(err)) {
        throw err
      }
      await delay(400 * attempt, options.signal)
    }
  }

  throw lastError
}
