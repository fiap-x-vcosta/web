import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BffApiError } from '../api/client'
import type { ProgressoDto, VideoListItem } from '../api/types'
import { cancelVideo, getDownload, getProgresso, listVideos } from '../api/videosApi'
import { useAuth } from '../auth/useAuth'
import { VideoCard } from '../components/VideoCard'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Page, PageHero } from '../components/ui/Page'
import { Pager } from '../components/ui/Pager'
import { clearsThumbs, expectsThumbs, isActiveStatus, resolveStatus } from '../lib/status'
import { clearCachedThumbsForVideo } from '../lib/thumbCache'

const POLL_MS = 2000
const PAGE_SIZE = 10

function rateLimitHint(err: unknown): string | null {
  if (err instanceof BffApiError && err.status === 401) {
    return null
  }
  if (err instanceof BffApiError && err.status === 429) {
    return err.message
  }
  if (err instanceof TypeError) {
    return 'Falha de rede (possível limite na borda). Aguarde e atualize.'
  }
  return err instanceof BffApiError ? err.message : 'Falha ao carregar a lista.'
}

function mergeListItems(
  current: VideoListItem[],
  incoming: VideoListItem[],
): VideoListItem[] {
  const localById = new Map(current.map((item) => [item.videoId, item]))
  return incoming.map((fresh) => {
    const local = localById.get(fresh.videoId)
    if (!local) {
      return fresh
    }

    const status = resolveStatus(local.status, fresh.status)
    if (clearsThumbs(status) && local.thumbs.length > 0) {
      clearCachedThumbsForVideo(local.videoId)
    }

    return {
      ...fresh,
      status,
      progresso:
        local.progresso && isActiveStatus(status)
          ? { ...local.progresso, status }
          : fresh.progresso,
      thumbs: clearsThumbs(status) ? [] : fresh.thumbs.length > 0 ? fresh.thumbs : local.thumbs,
    }
  })
}

export function VideosPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState<VideoListItem[]>([])
  const [pageIndex, setPageIndex] = useState(0)
  const [pageCursors, setPageCursors] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [pageBusy, setPageBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const activeIds = useMemo(
    () => items.filter((item) => isActiveStatus(item.status)).map((item) => item.videoId),
    [items],
  )
  const itemsRef = useRef(items)
  const pageIndexRef = useRef(pageIndex)
  const pageCursorsRef = useRef(pageCursors)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    pageIndexRef.current = pageIndex
  }, [pageIndex])

  useEffect(() => {
    pageCursorsRef.current = pageCursors
  }, [pageCursors])

  const loadPage = useCallback(
    async (index: number, cursor: string | null, mode: 'replace' | 'initial' = 'replace') => {
      if (!token) {
        return
      }
      setError(null)
      if (mode === 'initial') {
        setLoading(true)
      } else {
        setPageBusy(true)
      }
      try {
        const page = await listVideos(token, PAGE_SIZE, cursor)
        setItems(page.items)
        setNextCursor(page.nextCursor)
        setPageIndex(index)
        setPageCursors((current) => {
          const next = current.slice(0, index)
          next[index] = cursor
          return next
        })
      } catch (err) {
        const message = rateLimitHint(err)
        if (message) {
          setError(message)
        }
      } finally {
        setLoading(false)
        setPageBusy(false)
      }
    },
    [token],
  )

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!token || cancelled) {
        return
      }
      await loadPage(0, null, 'initial')
    })()
    return () => {
      cancelled = true
    }
  }, [token, loadPage])

  useEffect(() => {
    if (!token || activeIds.length === 0) {
      return
    }

    const handle = window.setInterval(() => {
      void (async () => {
        const updates = await Promise.all(
          activeIds.map(async (videoId) => {
            try {
              const progresso = await getProgresso(token, videoId)
              return { videoId, progresso } as { videoId: string; progresso: ProgressoDto }
            } catch {
              return null
            }
          }),
        )

        const currentItems = itemsRef.current
        const shouldReloadThumbs = currentItems.some((item) => {
          const update = updates.find((entry) => entry?.videoId === item.videoId)
          if (!update) {
            return false
          }
          const nextStatus = resolveStatus(item.status, update.progresso.status)
          return item.thumbs.length === 0 && expectsThumbs(nextStatus)
        })

        setItems((current) =>
          current.map((item) => {
            const update = updates.find((entry) => entry?.videoId === item.videoId)
            if (!update) {
              return item
            }
            const nextStatus = resolveStatus(item.status, update.progresso.status)
            if (clearsThumbs(nextStatus) && item.thumbs.length > 0) {
              clearCachedThumbsForVideo(item.videoId)
            }
            return {
              ...item,
              status: nextStatus,
              progresso: { ...update.progresso, status: nextStatus },
              thumbs: clearsThumbs(nextStatus) ? [] : item.thumbs,
            }
          }),
        )

        if (!shouldReloadThumbs) {
          return
        }

        try {
          const cursor = pageCursorsRef.current[pageIndexRef.current] ?? null
          const page = await listVideos(token, PAGE_SIZE, cursor)
          setItems((current) => mergeListItems(current, page.items))
          setNextCursor(page.nextCursor)
        } catch {
          // keep progress updates even if thumbs reload fails
        }
      })()
    }, POLL_MS)

    return () => window.clearInterval(handle)
  }, [token, activeIds])

  async function goPrev() {
    if (pageIndex <= 0 || pageBusy) {
      return
    }
    const cursor = pageCursors[pageIndex - 1] ?? null
    await loadPage(pageIndex - 1, cursor)
  }

  async function goNext() {
    if (!nextCursor || pageBusy) {
      return
    }
    await loadPage(pageIndex + 1, nextCursor)
  }

  async function onCancel(videoId: string) {
    if (!token) {
      return
    }
    setBusyId(videoId)
    setError(null)
    try {
      await cancelVideo(token, videoId)
      setItems((current) =>
        current.map((item) =>
          item.videoId === videoId
            ? {
                ...item,
                status: 'CancelamentoSolicitado',
                progresso: item.progresso
                  ? { ...item.progresso, status: 'CancelamentoSolicitado' }
                  : {
                      videoId,
                      status: 'CancelamentoSolicitado',
                      ultimoFrameProcessado: 0,
                      totalFrames: 0,
                      progressoPercentual: 0,
                    },
              }
            : item,
        ),
      )
    } catch (err) {
      const message = rateLimitHint(err)
      if (message) {
        setError(message)
      }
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
      const message = rateLimitHint(err)
      if (message) {
        setError(message)
      }
    } finally {
      setBusyId(null)
    }
  }

  if (!token) {
    return null
  }

  const showPager = !loading && (pageIndex > 0 || nextCursor !== null || items.length > 0)

  return (
    <Page>
      <PageHero
        title="Meus vídeos"
        description="Acompanhe status, thumbs, download e cancelamento."
      />

      <div className="list-head" style={{ marginBottom: '1rem' }}>
        <Button variant="accent" onClick={() => void navigate('/upload')}>
          Novo upload
        </Button>
      </div>

      {error ? <p className="form-error page-error">{error}</p> : null}

      <section className="list-section">
        {loading ? <p className="muted">Carregando…</p> : null}
        {!loading && items.length === 0 && pageIndex === 0 ? (
          <EmptyState
            message="Nenhum vídeo ainda."
            action={
              <Button variant="primary" onClick={() => void navigate('/upload')}>
                Enviar o primeiro
              </Button>
            }
          />
        ) : null}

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

        {showPager && items.length > 0 ? (
          <Pager
            page={pageIndex + 1}
            busy={pageBusy}
            hasPrev={pageIndex > 0}
            hasNext={Boolean(nextCursor)}
            onPrev={() => void goPrev()}
            onNext={() => void goNext()}
          />
        ) : null}
      </section>
    </Page>
  )
}
