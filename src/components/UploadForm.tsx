import { useId, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { BffApiError } from '../api/client'
import { uploadVideo } from '../api/videosApi'
import { ProgressBar } from './ProgressBar'
import { Button } from './ui/Button'
import { Panel, PanelHead } from './ui/Panel'

type Props = {
  token: string
  onUploaded: (videoId: string) => void
}

export function UploadForm({ token, onUploaded }: Props) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  function pickFile(next: File | null) {
    if (!next) {
      setFile(null)
      return
    }
    if (!next.type.startsWith('video/')) {
      setError('Selecione um arquivo de vídeo.')
      return
    }
    setError(null)
    setFile(next)
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    if (busy) {
      return
    }
    pickFile(event.dataTransfer.files?.[0] ?? null)
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Selecione um arquivo de vídeo.')
      return
    }

    setBusy(true)
    setError(null)
    setProgress(0)
    try {
      const result = await uploadVideo(token, file, (percent) => {
        setProgress(percent)
      })
      setProgress(100)
      setFile(null)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
      onUploaded(result.videoId)
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Falha no upload.')
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  return (
    <Panel as="form" className="upload-form" onSubmit={onSubmit}>
      <PanelHead
        title="Novo upload"
        description="Selecione um vídeo para triagem e processamento."
      />

      <label
        htmlFor={inputId}
        className={`upload-drop${file ? ' has-file' : ''}${dragging ? ' is-dragging' : ''}${busy ? ' is-disabled' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!busy) {
            setDragging(true)
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          id={inputId}
          className="upload-input"
          type="file"
          accept="video/*"
          disabled={busy}
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
        <span className="upload-cta">{file ? 'Trocar arquivo' : 'Escolher vídeo'}</span>
        {file ? (
          <span className="upload-file-name">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB
          </span>
        ) : (
          <span className="muted">Arraste aqui ou clique · MP4 / vídeo compatível</span>
        )}
      </label>

      {busy ? (
        <div className="upload-progress">
          <ProgressBar
            value={progress}
            indeterminate={progress === null || progress < 1}
            label={
              progress !== null && progress >= 99
                ? 'FINALIZANDO…'
                : progress !== null
                  ? `ENVIANDO ${progress.toFixed(0)}%`
                  : 'ENVIANDO…'
            }
          />
        </div>
      ) : null}

      {error ? <p className="form-error">{error}</p> : null}
      <Button type="submit" variant="accent" disabled={busy || !file}>
        {busy ? 'Enviando…' : 'Enviar vídeo'}
      </Button>
    </Panel>
  )
}
