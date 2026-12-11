import { useCallback, useEffect, useMemo, useState } from 'react'
import { BffApiError } from '../api/client'
import type { VideoListItem } from '../api/types'
import { cancelVideo, getDownload, listVideos } from '../api/videosApi'
import { useAuth } from '../auth/useAuth'
import { UploadForm } from '../components/UploadForm'
import { VideoCard } from '../components/VideoCard'
import { isActiveStatus } from '../lib/status'

const POLL_MS = 2000
const PAGE_SIZE = 20

export function VideosPage() {
  const { token } = useAuth()
  const [items, setItems] = useState<VideoListItem[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const activeIds = useMemo(
    () => items.filter((item) => isActiveStatus(item.status)).map((item) => item.videoId),
    [items],
  )

  const refresh = useCallback(async () => {
    if (!token) {
      return
    }
    setError(null)
    const page = await listVideos(token, PAGE_SIZE)
    setItems(page.items)
    setNextCursor(page.nextCursor)
  }, [token])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!token) {
        return
      }
      setLoading(true)
      try {
        await refresh()
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof BffApiError ? err.message : 'Falha ao carregar a lista.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, refresh])

  useEffect(() => {
    if (!token || activeIds.length === 0) {
      return
    }

    const handle = window.setInterval(() => {
      void refresh().catch(() => {
        // mantém lista; próximo tick tenta de novo
      })
    }, POLL_MS)

    return () => window.clearInterval(handle)
  }, [token, activeIds, refresh])

  async function loadMore() {
    if (!token || !nextCursor) {
      return
    }
    setLoadingMore(true)
    setError(null)
    try {
      const page = await listVideos(token, PAGE_SIZE, nextCursor)
      setItems((current) => [...current, ...page.items])
      setNextCursor(page.nextCursor)
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Falha ao carregar mais itens.')
    } finally {
      setLoadingMore(false)
    }
  }

  async function onCancel(videoId: string) {
    if (!token) {
      return
    }
    setBusyId(videoId)
    setError(null)
    try {
      await cancelVideo(token, videoId)
      await refresh()
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Falha ao cancelar.')
    } finally {
      setBusyId(null)
    }
  }

  async function onDownload(videoId: string) {
    if (!token) {
      return
    }
    setBusyId(videoId)
    setError(null)
    try {
      const result = await getDownload(token, videoId)
      window.open(result.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Falha ao obter download.')
    } finally {
      setBusyId(null)
    }
  }

  if (!token) {
    return null
  }

  return (
    <main className="page">
      <section className="hero-strip">
        <h1>MEUS VÍDEOS</h1>
        <p>Upload, progresso, thumbs, download e cancelamento — via BFF.</p>
      </section>

      <UploadForm
        token={token}
        onUploaded={async () => {
          setLoading(true)
          try {
            await refresh()
          } finally {
            setLoading(false)
          }
        }}
      />

      {error ? <p className="form-error page-error">{error}</p> : null}

      <section className="list-section">
        <div className="panel-head list-head">
          <h2>LISTAGEM</h2>
          <button type="button" className="btn btn-ghost" onClick={() => void refresh()} disabled={loading}>
            ATUALIZAR
          </button>
        </div>

        {loading ? <p className="muted">Carregando…</p> : null}
        {!loading && items.length === 0 ? <p className="muted">Nenhum vídeo ainda.</p> : null}

        <div className="video-list">
          {items.map((item) => (
            <VideoCard
              key={item.videoId}
              token={token}
              item={item}
              busyId={busyId}
              onCancel={onCancel}
              onDownload={onDownload}
            />
          ))}
        </div>

        {nextCursor ? (
          <button type="button" className="btn btn-ghost" disabled={loadingMore} onClick={() => void loadMore()}>
            {loadingMore ? 'CARREGANDO…' : 'CARREGAR MAIS'}
          </button>
        ) : null}
      </section>
    </main>
  )
}
