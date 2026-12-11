import { useState, type FormEvent } from 'react'
import { BffApiError } from '../api/client'
import { uploadVideo } from '../api/videosApi'

type Props = {
  token: string
  onUploaded: (videoId: string) => void
}

export function UploadForm({ token, onUploaded }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!file) {
      setError('Selecione um arquivo de vídeo.')
      return
    }

    setBusy(true)
    setError(null)
    try {
      const result = await uploadVideo(token, file)
      setFile(null)
      onUploaded(result.videoId)
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Falha no upload.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel upload-form" onSubmit={onSubmit}>
      <div className="panel-head">
        <h2>NOVO UPLOAD</h2>
        <p>Envie um vídeo para triagem e processamento de frames.</p>
      </div>
      <label className="field">
        <span>ARQUIVO</span>
        <input
          type="file"
          accept="video/*"
          disabled={busy}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" className="btn btn-primary" disabled={busy || !file}>
        {busy ? 'ENVIANDO…' : 'ENVIAR VÍDEO'}
      </button>
    </form>
  )
}
