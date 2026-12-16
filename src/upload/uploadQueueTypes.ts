export type UploadJobStatus = 'queued' | 'uploading' | 'done' | 'error' | 'canceled'

export type UploadJob = {
  id: string
  fileName: string
  fileSize: number
  status: UploadJobStatus
  progress: number | null
  videoId: string | null
  error: string | null
}
