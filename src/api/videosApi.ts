import { bffFetch, putToSignedUrl, type UploadProgressCallback } from './client'
import type {
  DownloadResponse,
  ProgressoDto,
  UploadResponse,
  VideoListResponse,
} from './types'

/** Limite alinhado a RF21 / Storage:MaxUploadBytes (1 GiB). */
export const MAX_UPLOAD_BYTES = 1 * 1024 * 1024 * 1024

export async function listVideos(
  token: string,
  limit = 20,
  cursor?: string | null,
): Promise<VideoListResponse> {
  const query = new URLSearchParams({ limit: String(limit) })
  if (cursor) {
    query.set('cursor', cursor)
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
): Promise<UploadResponse> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Arquivo excede o tamanho máximo de 1 GB.')
  }

  const session = await createUploadSession(token, file)
  await putToSignedUrl(session.uploadUrl, file, {
    maxBytes: MAX_UPLOAD_BYTES,
    onProgress,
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
