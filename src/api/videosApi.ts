import { bffFetch, putToSignedUrl, type UploadProgressCallback } from './client'
import type {
  DownloadResponse,
  ListVideosParams,
  ProgressoDto,
  UploadResponse,
  VideoListResponse,
} from './types'

/** Limite alinhado a RF21 / Storage:MaxUploadBytes (1 GiB). */
export const MAX_UPLOAD_BYTES = 1 * 1024 * 1024 * 1024

export async function listVideos(
  token: string,
  params: ListVideosParams = {},
): Promise<VideoListResponse> {
  const query = new URLSearchParams()
  query.set('limit', String(params.limit ?? 20))
  if (params.cursor) {
    query.set('cursor', params.cursor)
  }
  if (params.sort) {
    query.set('sort', params.sort)
  }
  if (params.nome?.trim()) {
    query.set('nome', params.nome.trim())
  }
  for (const status of params.status ?? []) {
    query.append('status', status)
  }

  return bffFetch<VideoListResponse>(`/videos?${query}`, { token })
}

export async function createUploadSession(
  token: string,
  file: File,
): Promise<UploadResponse> {
  return bffFetch<UploadResponse>('/videos', {
    method: 'POST',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nomeOriginal: file.name,
      contentType: file.type || 'application/octet-stream',
    }),
  })
}

export async function uploadVideo(
  token: string,
  file: File,
  onProgress?: UploadProgressCallback,
  signal?: AbortSignal,
  onSessionCreated?: (session: UploadResponse) => void,
): Promise<UploadResponse> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Arquivo excede o tamanho máximo de 1 GB.')
  }

  if (signal?.aborted) {
    throw new DOMException('Upload cancelado.', 'AbortError')
  }

  const session = await createUploadSession(token, file)
  onSessionCreated?.(session)
  if (signal?.aborted) {
    throw new DOMException('Upload cancelado.', 'AbortError')
  }

  await putToSignedUrl(session.uploadUrl, file, {
    maxBytes: MAX_UPLOAD_BYTES,
    onProgress,
    signal,
  })
  return session
}

export async function getProgresso(token: string, videoId: string): Promise<ProgressoDto> {
  return bffFetch<ProgressoDto>(`/videos/${videoId}/progresso`, { token })
}

export async function getDownload(token: string, videoId: string): Promise<DownloadResponse> {
  return bffFetch<DownloadResponse>(`/videos/${videoId}/download`, { token })
}

export async function cancelVideo(token: string, videoId: string): Promise<void> {
  await bffFetch(`/videos/${videoId}/cancelamento`, {
    method: 'POST',
    token,
    parseJson: false,
  })
}

export async function resumeUploadSession(
  token: string,
  videoId: string,
  contentType?: string,
): Promise<UploadResponse> {
  return bffFetch<UploadResponse>(`/videos/${videoId}/retomada-upload`, {
    method: 'POST',
    token,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contentType: contentType || 'application/octet-stream',
    }),
  })
}

export async function resumeUploadVideo(
  token: string,
  videoId: string,
  file: File,
  onProgress?: UploadProgressCallback,
  signal?: AbortSignal,
): Promise<UploadResponse> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Arquivo excede o tamanho máximo de 1 GB.')
  }

  if (signal?.aborted) {
    throw new DOMException('Upload cancelado.', 'AbortError')
  }

  const session = await resumeUploadSession(token, videoId, file.type)
  if (signal?.aborted) {
    throw new DOMException('Upload cancelado.', 'AbortError')
  }

  await putToSignedUrl(session.uploadUrl, file, {
    maxBytes: MAX_UPLOAD_BYTES,
    onProgress,
    signal,
  })
  return session
}

export function toUploadFailureMessage(err: unknown): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return 'Upload cancelado.'
  }
  if (err instanceof Error && err.message.includes('tamanho máximo')) {
    return err.message
  }
  return 'Falha no upload.'
}

export async function fetchThumbBlob(
  token: string,
  videoId: string,
  index: number,
): Promise<Blob> {
  const response = await bffFetch<Response>(`/videos/${videoId}/thumbs/${index}`, {
    token,
    parseJson: false,
  })
  return response.blob()
}
