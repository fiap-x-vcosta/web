import { bffFetch, bffUpload, type UploadProgressCallback } from './client'
import type {
  DownloadResponse,
  ProgressoDto,
  UploadResponse,
  VideoListResponse,
} from './types'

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

export async function uploadVideo(
  token: string,
  file: File,
  onProgress?: UploadProgressCallback,
): Promise<UploadResponse> {
  const body = new FormData()
  body.append('arquivo', file)
  return bffUpload<UploadResponse>('/videos', {
    token,
    body,
    onProgress,
  })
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
