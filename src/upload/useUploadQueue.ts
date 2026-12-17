import { useContext } from 'react'
import { UploadQueueContext } from './uploadQueueContextValue'

export function useUploadQueue() {
  const ctx = useContext(UploadQueueContext)
  if (!ctx) {
    throw new Error('useUploadQueue deve ser usado dentro de UploadQueueProvider.')
  }
  return ctx
}
