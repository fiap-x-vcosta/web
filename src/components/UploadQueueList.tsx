import { ProgressBar } from './ProgressBar'
import { Button } from './ui/Button'
import { useUploadQueue } from '../upload/useUploadQueue'
import type { UploadJob } from '../upload/uploadQueueTypes'

type Props = {
  compact?: boolean
}

function statusLabel(job: UploadJob): string {
  switch (job.status) {
    case 'queued':
      return 'Na fila'
    case 'uploading':
      return job.progress != null && job.progress >= 99
        ? 'Finalizando…'
        : job.progress != null
          ? `Enviando ${job.progress.toFixed(0)}%`
          : 'Enviando…'
    case 'done':
      return 'Enviado'
    case 'error':
      return job.error ?? 'Falha'
    case 'canceled':
      return 'Cancelado'
    default:
      return job.status
  }
}

export function UploadQueueList({ compact = false }: Props) {
  const { jobs, cancelJob, dismissJob, clearFinished } = useUploadQueue()

  if (jobs.length === 0) {
    return null
  }

  const finished = jobs.some(
    (job) => job.status === 'done' || job.status === 'error' || job.status === 'canceled',
  )

  return (
    <div className={`upload-queue${compact ? ' is-compact' : ''}`}>
      <div className="upload-queue-head">
        <p className="upload-queue-title">Envios</p>
        {finished ? (
          <Button type="button" variant="ghost" onClick={clearFinished}>
            Limpar concluídos
          </Button>
        ) : null}
      </div>
      <ul className="upload-queue-list">
        {jobs.map((job) => {
          const canCancel = job.status === 'queued' || job.status === 'uploading'
          const canDismiss =
            job.status === 'done' || job.status === 'error' || job.status === 'canceled'
          return (
            <li key={job.id} className="upload-queue-item">
              <div className="upload-queue-item-main">
                <p className="upload-queue-name" title={job.fileName}>
                  {job.fileName}
                </p>
                <p className="upload-queue-meta muted">{statusLabel(job)}</p>
                {job.status === 'uploading' || job.status === 'queued' ? (
                  <ProgressBar
                    value={job.progress}
                    indeterminate={job.status === 'uploading' && (job.progress == null || job.progress < 1)}
                    queued={job.status === 'queued'}
                    label={job.status === 'queued' ? 'NA FILA' : undefined}
                  />
                ) : null}
                {job.error ? <p className="form-error">{job.error}</p> : null}
              </div>
              <div className="upload-queue-item-actions">
                {canCancel ? (
                  <Button type="button" variant="danger" onClick={() => cancelJob(job.id)}>
                    Cancelar
                  </Button>
                ) : null}
                {canDismiss ? (
                  <Button type="button" variant="ghost" onClick={() => dismissJob(job.id)}>
                    Fechar
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
