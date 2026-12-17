import { createContext } from 'react'
import type { UploadJob } from './uploadQueueTypes'

export type UploadQueueContextValue = {
  jobs: UploadJob[]
  activeCount: number
  enqueueFiles: (files: FileList | File[]) => void
  enqueueResume: (videoId: string, file: File) => void
  cancelJob: (jobId: string) => void
  cancelActiveSessions: () => Promise<void>
  dismissJob: (jobId: string) => void
  clearFinished: () => void
}

export const UploadQueueContext = createContext<UploadQueueContextValue | null>(null)
