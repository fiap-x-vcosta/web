import { useRef, useState } from 'react'
import type { VideoListItem } from '../api/types'
import {
  canCancel,
  canDownload,
  canResumeUpload,
  isActiveStatus,
  isIndeterminateProgress,
  isQueuedProgress,
} from '../lib/status'
import { ProgressBar } from './ProgressBar'
import { StatusBadge } from './StatusBadge'
import { ThumbImage } from './ThumbImage'
import { ThumbsLightbox } from './ThumbsLightbox'
import { Button } from './ui/Button'
import { ConfirmDialog } from './ui/ConfirmDialog'

type Props = {
  token: string
  item: VideoListItem
  busyId: string | null
  uploadInFlight: boolean
  onCancel: (videoId: string) => void
  onDownload: (videoId: string) => void
  onResumeUpload: (videoId: string, file: File) => void
}

function formatMeta(item: VideoListItem): string {
  const when = new Date(item.criadoEm).toLocaleString('pt-BR')
  if (!item.sizeBytes) {
    return when
  }
  return `${when} · ${(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
}

export function VideoCard({
  token,
  item,
  busyId,
  uploadInFlight,
  onCancel,
  onDownload,
  onResumeUpload,
}: Props) {
  const pct = item.progresso?.progressoPercentual
  const done = item.status === 'Sucesso'
  const active = isActiveStatus(item.status)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)
  const resumeInputRef = useRef<HTMLInputElement>(null)
  const thumbs = item.thumbs.slice(0, 5)
  const busy = busyId === item.videoId
  const hasCover = thumbs.length > 0
  const showProgress = active || done
  const queued = active && isQueuedProgress(item.status)
  const indeterminate =
    active &&
    !queued &&
    (isIndeterminateProgress(item.status) || pct == null || pct < 1)
  const title = item.nomeOriginal ?? item.videoId
  const awaitingUpload = canResumeUpload(item.status)
  const showResume = awaitingUpload && !uploadInFlight
  const hasActions =
    hasCover ||
    canDownload(item.status) ||
    canCancel(item.status) ||
    showResume

  return (
    <article className="video-card">
      <div className="video-card-summary">
        {hasCover ? (
          <ThumbImage token={token} videoId={item.videoId} index={0} variant="cover" />
        ) : (
          <span className="thumb-cover-wrap">
            <div className="thumb thumb-cover thumb-empty">—</div>
          </span>
        )}

        <div className="video-card-body">
          <div className="video-card-title-row">
            <StatusBadge status={item.status} />
            <h3 title={title}>{title}</h3>
            <span className="video-card-sep" aria-hidden="true">
              ·
            </span>
            <span className="muted video-card-when">{formatMeta(item)}</span>
          </div>
          {item.motivo ? <p className="motivo">{item.motivo}</p> : null}
          {showProgress ? (
            <div className="video-card-inline-progress">
              <ProgressBar
                value={done ? 100 : (pct ?? null)}
                complete={done}
                queued={queued}
                indeterminate={indeterminate}
              />
            </div>
          ) : null}
        </div>

        {hasActions ? (
          <div className="video-card-side">
            <div className="video-actions">
              {hasCover ? (
                <Button
                  variant="soft"
                  onClick={() => {
                    setPreviewIndex(0)
                    setPreviewOpen(true)
                  }}
                >
                  Ver thumbs
                </Button>
              ) : null}
              {canDownload(item.status) ? (
                <Button variant="primary" disabled={busy} onClick={() => onDownload(item.videoId)}>
                  Download ZIP
                </Button>
              ) : null}
              {showResume ? (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() => resumeInputRef.current?.click()}
                >
                  Retomar upload
                </Button>
              ) : null}
              {canCancel(item.status) ? (
                <Button variant="danger" disabled={busy} onClick={() => setConfirmCancelOpen(true)}>
                  Cancelar
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      <input
        ref={resumeInputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) {
            onResumeUpload(item.videoId, file)
          }
        }}
      />

      <ThumbsLightbox
        open={previewOpen}
        token={token}
        videoId={item.videoId}
        title={title}
        thumbCount={thumbs.length}
        index={previewIndex}
        onIndexChange={setPreviewIndex}
        onClose={() => setPreviewOpen(false)}
      />

      <ConfirmDialog
        open={confirmCancelOpen}
        title={awaitingUpload ? 'Cancelar sessão de upload?' : 'Cancelar processamento?'}
        description={
          awaitingUpload
            ? `A sessão de ${title} será cancelada.`
            : `O vídeo ${title} será cancelado.`
        }
        busy={busy}
        onCancel={() => setConfirmCancelOpen(false)}
        onConfirm={() => {
          setConfirmCancelOpen(false)
          onCancel(item.videoId)
        }}
      />
    </article>
  )
}
