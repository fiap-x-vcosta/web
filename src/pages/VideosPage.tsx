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
import { clearsThumbs, expectsThumbs, isActiveStatus, resolveStatus, statusLabel } from '../lib/status'
import { clearCachedThumbsForVideo } from '../lib/thumbCache'

const POLL_MS = 2000
const PAGE_SIZE = 10

const FILTER_STATUSES = [
  'AguardandoUpload',
  'EmTriagem',
  'RejeitadoNaTriagem',
  'FalhaAoPersistir',
  'Enfileirado',
  'ExtraindoFrames',
  'CriandoZip',
  'CancelamentoSolicitado',
  'Sucesso',
  'Falha',
  'Cancelado',
] as const

type SortOption = 'criadoEm:desc' | 'criadoEm:asc'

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
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [prevCursor, setPrevCursor] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [pageBusy, setPageBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [nomeDraft, setNomeDraft] = useState('')
  const [nome, setNome] = useState('')
  const [sort, setSort] = useState<SortOption>('criadoEm:desc')
  const [statuses, setStatuses] = useState<string[]>([])

  const activeIds = useMemo(
    () => items.filter((item) => isActiveStatus(item.status)).map((item) => item.videoId),
    [items],
  )
  const itemsRef = useRef(items)
  const pageCursorRef = useRef<string | null>(null)
  const filtersRef = useRef({ nome, sort, statuses })

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    filtersRef.current = { nome, sort, statuses }
  }, [nome, sort, statuses])

  const loadPage = useCallback(
    async (cursor: string | null, index: number, mode: 'replace' | 'initial' = 'replace') => {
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
        const { nome: nomeFiltro, sort: sortFiltro, statuses: statusFiltro } = filtersRef.current
        const page = await listVideos(token, {
          limit: PAGE_SIZE,
          cursor,
          sort: sortFiltro,
          nome: nomeFiltro || undefined,
          status: statusFiltro.length > 0 ? statusFiltro : undefined,
        })
        setItems(page.items)
        setNextCursor(page.nextCursor)
        setPrevCursor(page.prevCursor)
        setTotalPages(page.totalPages)
        setPageIndex(index)
        pageCursorRef.current = cursor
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
    void loadPage(null, 0, 'initial')
  }, [loadPage, nome, sort, statuses])

  useEffect(() => {
    if (!token || activeIds.length === 0) {
      return
    }

    const handle = window.setInterval(() => {
      void (async () => {
        let shouldReloadThumbs = false
        const updates = new Map<string, ProgressoDto>()

        await Promise.all(
          activeIds.map(async (videoId) => {
            try {
              const progresso = await getProgresso(token, videoId)
              updates.set(videoId, progresso)
              const local = itemsRef.current.find((item) => item.videoId === videoId)
              if (
                local &&
                expectsThumbs(progresso.status) &&
                (local.thumbs.length === 0 || !expectsThumbs(local.status))
              ) {
                shouldReloadThumbs = true
              }
            } catch {
              // ignore transient poll errors
            }
          }),
        )

        if (updates.size === 0) {
          return
        }

        setItems((current) =>
          current.map((item) => {
            const progresso = updates.get(item.videoId)
            if (!progresso) {
              return item
            }
            const nextStatus = resolveStatus(item.status, progresso.status)
            if (clearsThumbs(nextStatus) && item.thumbs.length > 0) {
              clearCachedThumbsForVideo(item.videoId)
            }
            return {
              ...item,
              status: nextStatus,
              progresso: isActiveStatus(nextStatus) ? { ...progresso, status: nextStatus } : null,
              thumbs: clearsThumbs(nextStatus) ? [] : item.thumbs,
            }
          }),
        )

        if (!shouldReloadThumbs) {
          return
        }

        try {
          const { nome: nomeFiltro, sort: sortFiltro, statuses: statusFiltro } = filtersRef.current
          const page = await listVideos(token, {
            limit: PAGE_SIZE,
            cursor: pageCursorRef.current,
            sort: sortFiltro,
            nome: nomeFiltro || undefined,
            status: statusFiltro.length > 0 ? statusFiltro : undefined,
          })
          setItems((current) => mergeListItems(current, page.items))
          setNextCursor(page.nextCursor)
          setPrevCursor(page.prevCursor)
          setTotalPages(page.totalPages)
        } catch {
          // keep progress updates even if thumbs reload fails
        }
      })()
    }, POLL_MS)

    return () => window.clearInterval(handle)
  }, [token, activeIds])

  async function goPrev() {
    if (!prevCursor || pageBusy) {
      return
    }
    await loadPage(prevCursor, Math.max(0, pageIndex - 1))
  }

  async function goNext() {
    if (!nextCursor || pageBusy) {
      return
    }
    await loadPage(nextCursor, pageIndex + 1)
  }

  function applyNomeFilter() {
    setNome(nomeDraft.trim())
  }

  function toggleStatus(status: string) {
    setStatuses((current) =>
      current.includes(status) ? current.filter((s) => s !== status) : [...current, status],
    )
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

  const showPager =
    !loading && (Boolean(prevCursor) || Boolean(nextCursor) || items.length > 0 || totalPages > 0)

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

      <form
        className="list-filters"
        onSubmit={(event) => {
          event.preventDefault()
          applyNomeFilter()
        }}
      >
        <label className="list-filter-field">
          <span>Nome</span>
          <input
            type="search"
            value={nomeDraft}
            onChange={(event) => setNomeDraft(event.target.value)}
            placeholder="Buscar por nome"
            maxLength={255}
          />
        </label>
        <label className="list-filter-field">
          <span>Ordenação</span>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
          >
            <option value="criadoEm:desc">Mais recentes</option>
            <option value="criadoEm:asc">Mais antigos</option>
          </select>
        </label>
        <Button type="submit" variant="ghost">
          Filtrar
        </Button>
      </form>

      <div className="list-status-filters" role="group" aria-label="Status">
        {FILTER_STATUSES.map((status) => {
          const checked = statuses.includes(status)
          return (
            <label key={status} className={checked ? 'chip chip-active' : 'chip'}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleStatus(status)}
              />
              {statusLabel(status)}
            </label>
          )
        })}
      </div>

      {error ? <p className="form-error page-error">{error}</p> : null}

      <section className="list-section">
        {loading ? <p className="muted">Carregando…</p> : null}
        {!loading && items.length === 0 ? (
          <EmptyState
            message="Nenhum vídeo encontrado."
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
            totalPages={totalPages}
            busy={pageBusy}
            hasPrev={Boolean(prevCursor)}
            hasNext={Boolean(nextCursor)}
            onPrev={() => void goPrev()}
            onNext={() => void goNext()}
          />
        ) : null}
      </section>
    </Page>
  )
}
