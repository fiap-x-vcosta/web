export type AuthResponse = {
  token: string
}

export type ProgressoDto = {
  videoId: string
  status: string
  ultimoFrameProcessado: number
  totalFrames: number
  progressoPercentual: number
}

export type VideoListItem = {
  videoId: string
  nomeOriginal: string | null
  status: string
  motivo: string | null
  criadoEm: string
  durationSeconds: number | null
  width: number | null
  height: number | null
  sizeBytes: number | null
  thumbs: string[]
  progresso: ProgressoDto | null
}

export type VideoListResponse = {
  items: VideoListItem[]
  nextCursor: string | null
}

export type UploadResponse = {
  videoId: string
  uploadUrl: string
  expiresAt: string
}

export type DownloadResponse = {
  videoId: string
  signedUrl: string
}

export type ApiError = {
  status: number
  title: string
  detail?: string
}
