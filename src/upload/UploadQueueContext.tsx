import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  cancelVideo,
  MAX_UPLOAD_BYTES,
  resumeUploadVideo,
  toUploadFailureMessage,
  uploadVideo,
} from '../api/videosApi'
import { useAuth } from '../auth/useAuth'
import {
  UploadQueueContext,
  type UploadQueueContextValue,
} from './uploadQueueContextValue'
import type { UploadJob, UploadJobStatus } from './uploadQueueTypes'

const MAX_CONCURRENT = 2

type InternalJob = UploadJob & {
  file: File
  controller: AbortController
  mode: 'create' | 'resume'
}

function newJobId(): string {
  return crypto.randomUUID()
}

function toPublicJob(job: InternalJob): UploadJob {
  return {
    id: job.id,
    fileName: job.fileName,
    fileSize: job.fileSize,
    status: job.status,
    progress: job.progress,
    videoId: job.videoId,
    error: job.error,
  }
}

function playDoneCue() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) {
      return
    }
    const ctx = new AudioCtx()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 880
    gain.gain.value = 0.04
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
    oscillator.stop(ctx.currentTime + 0.2)
    window.setTimeout(() => void ctx.close(), 300)
  } catch {
    // ignore audio failures
  }
}

function sessionIdsToCancel(jobs: InternalJob[]): string[] {
  const ids = new Set<string>()
  for (const job of jobs) {
    if (!job.videoId) {
      continue
    }
    if (
      job.status === 'queued' ||
      job.status === 'uploading' ||
      job.status === 'error' ||
      job.status === 'canceled'
    ) {
      ids.add(job.videoId)
    }
  }
  return [...ids]
}

export function UploadQueueProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const [jobs, setJobs] = useState<InternalJob[]>([])
  const jobsRef = useRef(jobs)
  const runningRef = useRef(new Set<string>())

  useEffect(() => {
    jobsRef.current = jobs
  }, [jobs])

  const hasActiveUploads = jobs.some(
    (job) => job.status === 'queued' || job.status === 'uploading',
  )

  useEffect(() => {
    if (!hasActiveUploads) {
      return
    }

    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [hasActiveUploads])

  useEffect(() => {
    if (token) {
      return
    }
    for (const job of jobsRef.current) {
      if (job.status === 'uploading' || job.status === 'queued') {
        job.controller.abort()
      }
    }
    runningRef.current.clear()
    setJobs([])
  }, [token])

  const patchJob = useCallback((jobId: string, patch: Partial<UploadJob>) => {
    setJobs((current) =>
      current.map((job) => (job.id === jobId ? { ...job, ...patch } : job)),
    )
  }, [])

  const runJob = useCallback(
    async (jobId: string) => {
      if (!token || runningRef.current.has(jobId)) {
        return
      }

      const job = jobsRef.current.find((item) => item.id === jobId)
      if (!job || job.status !== 'queued') {
        return
      }

      runningRef.current.add(jobId)
      patchJob(jobId, { status: 'uploading', progress: 0, error: null })

      try {
        const result =
          job.mode === 'resume' && job.videoId
            ? await resumeUploadVideo(
                token,
                job.videoId,
                job.file,
                (percent) => {
                  patchJob(jobId, { progress: percent })
                },
                job.controller.signal,
              )
            : await uploadVideo(
                token,
                job.file,
                (percent) => {
                  patchJob(jobId, { progress: percent })
                },
                job.controller.signal,
                (session) => {
                  patchJob(jobId, { videoId: session.videoId })
                },
              )
        patchJob(jobId, {
          status: 'done',
          progress: 100,
          videoId: result.videoId,
          error: null,
        })
        playDoneCue()
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          patchJob(jobId, { status: 'canceled', error: null })
        } else {
          patchJob(jobId, { status: 'error', error: toUploadFailureMessage(err) })
        }
      } finally {
        runningRef.current.delete(jobId)
      }
    },
    [patchJob, token],
  )

  useEffect(() => {
    if (!token) {
      return
    }

    const uploading = jobs.filter((job) => job.status === 'uploading').length
    const slots = MAX_CONCURRENT - uploading
    if (slots <= 0) {
      return
    }

    const next = jobs.filter((job) => job.status === 'queued').slice(0, slots)
    for (const job of next) {
      void runJob(job.id)
    }
  }, [jobs, runJob, token])

  const enqueueFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files)
    if (list.length === 0) {
      return
    }

    const additions: InternalJob[] = []
    for (const file of list) {
      if (!file.type.startsWith('video/')) {
        additions.push({
          id: newJobId(),
          file,
          fileName: file.name,
          fileSize: file.size,
          status: 'error',
          progress: null,
          videoId: null,
          error: 'Selecione um arquivo de vídeo.',
          controller: new AbortController(),
          mode: 'create',
        })
        continue
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        additions.push({
          id: newJobId(),
          file,
          fileName: file.name,
          fileSize: file.size,
          status: 'error',
          progress: null,
          videoId: null,
          error: 'Arquivo excede o tamanho máximo de 1 GB.',
          controller: new AbortController(),
          mode: 'create',
        })
        continue
      }

      additions.push({
        id: newJobId(),
        file,
        fileName: file.name,
        fileSize: file.size,
        status: 'queued',
        progress: null,
        videoId: null,
        error: null,
        controller: new AbortController(),
        mode: 'create',
      })
    }

    setJobs((current) => [...current, ...additions])
  }, [])

  const enqueueResume = useCallback((videoId: string, file: File) => {
    if (!file.type.startsWith('video/')) {
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return
    }

    setJobs((current) => [
      ...current,
      {
        id: newJobId(),
        file,
        fileName: file.name,
        fileSize: file.size,
        status: 'queued' as UploadJobStatus,
        progress: null,
        videoId,
        error: null,
        controller: new AbortController(),
        mode: 'resume' as const,
      },
    ])
  }, [])

  const cancelJob = useCallback(
    (jobId: string) => {
      const job = jobsRef.current.find((item) => item.id === jobId)
      if (job?.videoId && token) {
        void cancelVideo(token, job.videoId).catch(() => {
          // best-effort
        })
      }

      setJobs((current) =>
        current.map((item) => {
          if (item.id !== jobId) {
            return item
          }
          if (item.status === 'queued') {
            return { ...item, status: 'canceled' as UploadJobStatus }
          }
          if (item.status === 'uploading') {
            item.controller.abort()
            return item
          }
          return item
        }),
      )
    },
    [token],
  )

  const cancelActiveSessions = useCallback(async () => {
    if (!token) {
      return
    }
    const ids = sessionIdsToCancel(jobsRef.current)
    for (const job of jobsRef.current) {
      if (job.status === 'uploading' || job.status === 'queued') {
        job.controller.abort()
      }
    }
    await Promise.allSettled(ids.map((videoId) => cancelVideo(token, videoId)))
  }, [token])

  const dismissJob = useCallback((jobId: string) => {
    setJobs((current) => current.filter((job) => job.id !== jobId))
    runningRef.current.delete(jobId)
  }, [])

  const clearFinished = useCallback(() => {
    setJobs((current) =>
      current.filter((job) => job.status === 'queued' || job.status === 'uploading'),
    )
  }, [])

  const value = useMemo<UploadQueueContextValue>(() => {
    const publicJobs = jobs.map(toPublicJob)
    return {
      jobs: publicJobs,
      activeCount: publicJobs.filter(
        (job) => job.status === 'queued' || job.status === 'uploading',
      ).length,
      enqueueFiles,
      enqueueResume,
      cancelJob,
      cancelActiveSessions,
      dismissJob,
      clearFinished,
    }
  }, [
    jobs,
    enqueueFiles,
    enqueueResume,
    cancelJob,
    cancelActiveSessions,
    dismissJob,
    clearFinished,
  ])

  return <UploadQueueContext.Provider value={value}>{children}</UploadQueueContext.Provider>
}
