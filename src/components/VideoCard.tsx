import type { VideoListItem } from '../api/types'
import { canCancel, canDownload, isActiveStatus } from '../lib/status'
import { ProgressBar } from './ProgressBar'
import { StatusBadge } from './StatusBadge'
import { ThumbImage } from './ThumbImage'

type Props = {
  token: string
  item: VideoListItem
  busyId: string | null
  onCancel: (videoId: string) => void
  onDownload: (videoId: string) => void
}

export function VideoCard({ token, item, busyId, onCancel, onDownload }: Props) {
  const pct = item.progresso?.progressoPercentual
  const showProgress = isActiveStatus(item.status) || item.status === 'Sucesso'
  const thumbs = item.thumbs.slice(0, 5)
  const busy = busyId === item.videoId

  return (
    <article className="video-card">
      <div className="video-card-head">
        <div>
          <h3>{item.nomeOriginal ?? item.videoId}</h3>
          <p className="muted">
            {new Date(item.criadoEm).toLocaleString('pt-BR')}
            {item.sizeBytes ? ` · ${(item.sizeBytes / (1024 * 1024)).toFixed(1)} MB` : ''}
          </p>
        </div>
        <StatusBadge status={item.status} />
      </div>

      {thumbs.length > 0 ? (
        <div className="thumbs-row">
          {thumbs.map((_, index) => (
            <ThumbImage key={`${item.videoId}-${index}`} token={token} videoId={item.videoId} index={index} />
          ))}
        </div>
      ) : null}

      {showProgress ? <ProgressBar value={pct ?? null} /> : null}

      {item.motivo ? <p className="motivo">{item.motivo}</p> : null}

      <div className="video-actions">
        {canDownload(item.status) ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => onDownload(item.videoId)}
          >
            DOWNLOAD ZIP
          </button>
        ) : null}
        {canCancel(item.status) ? (
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={() => onCancel(item.videoId)}
          >
            CANCELAR
          </button>
        ) : null}
      </div>
    </article>
  )
}
