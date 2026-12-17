import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BffApiError } from '../api/client'
import type { ProgressoDto, VideoListItem } from '../api/types'
import { cancelVideo, getDownload, getProgresso, listVideos } from '../api/videosApi'
import { useAuth } from '../auth/useAuth'
import { StatusFilterCombobox } from '../components/StatusFilterCombobox'
import { VideoCard } from '../components/VideoCard'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { Page, PageHero } from '../components/ui/Page'
import { Pager } from '../components/ui/Pager'
import {
  clearsThumbs,
  expectsThumbs,
  hasProcessamentoProgress,
  isActiveStatus,
  isTerminalStatus,
  resolveStatus,
} from '../lib/status'
import { clearCachedThumbsForVideo } from '../lib/thumbCache'
import { useUploadQueue } from '../upload/useUploadQueue'

const POLL_MS = 2000
const PAGE_SIZE = 10
const NOME_DEBOUNCE_MS = 320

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

const DEFAULT_SORT: SortOption = 'criadoEm:desc'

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
  const { jobs, enqueueResume } = useUploadQueue()
  const navigate = useNavigate()
  const [items, setItems] = useState<VideoListItem[]>([])
  const [pageIndex, setPageIndex] = useState(0)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [prevCursor, setPrevCursor] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(0)
  const [bootLoading, setBootLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [pageBusy, setPageBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [nomeDraft, setNomeDraft] = useState('')
  const [nome, setNome] = useState('')
  const [sort, setSort] = useState<SortOption>(DEFAULT_SORT)
  const [statuses, setStatuses] = useState<string[]>([])

  const activeItems = useMemo(
    () => items.filter((item) => isActiveStatus(item.status)),
    [items],
  )

  const uploadingVideoIds = useMemo(() => {
    const ids = new Set<string>()
    for (const job of jobs) {
      if (
        job.videoId &&
        (job.status === 'queued' || job.status === 'uploading')
      ) {
        ids.add(job.videoId)
      }
    }
    return ids
  }, [jobs])
  const progressPollIds = useMemo(
    () =>
      activeItems
        .filter((item) => hasProcessamentoProgress(item.status))
        .map((item) => item.videoId),
    [activeItems],
  )
  const needsListPoll = useMemo(
    () => activeItems.some((item) => !hasProcessamentoProgress(item.status)),
    [activeItems],
  )
  const queueVideoIdsKey = useMemo(
    () =>
      jobs
        .map((job) => job.videoId)
        .filter((id): id is string => Boolean(id))
        .sort()
        .join(','),
    [jobs],
  )
  const itemsRef = useRef(items)
  const pageCursorRef = useRef<string | null>(null)
  const filtersRef = useRef({ nome, sort, statuses })
  const hasLoadedOnceRef = useRef(false)
  const requestSeqRef = useRef(0)
  const seenQueueVideoIdsRef = useRef(new Set<string>())

  const filtersActive =
    nome.length > 0 || sort !== DEFAULT_SORT || statuses.length > 0

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    filtersRef.current = { nome, sort, statuses }
  }, [nome, sort, statuses])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setNome(nomeDraft.trim())
    }, NOME_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [nomeDraft])

  const loadPage = useCallback(
    async (cursor: string | null, index: number, mode: 'boot' | 'refresh' | 'page' = 'refresh') => {
      if (!token) {
        return
      }

      const requestSeq = ++requestSeqRef.current
      setError(null)

      if (mode === 'boot') {
        setBootLoading(true)
      } else if (mode === 'page') {
        setPageBusy(true)
      } else {
        setRefreshing(true)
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

        if (requestSeq !== requestSeqRef.current) {
          return
        }

        setItems(page.items)
        setNextCursor(page.nextCursor)
        setPrevCursor(page.prevCursor)
        setTotalPages(page.totalPages)
        setPageIndex(index)
        pageCursorRef.current = cursor
        hasLoadedOnceRef.current = true
      } catch (err) {
        if (requestSeq !== requestSeqRef.current) {
          return
        }
        const message = rateLimitHint(err)
        if (message) {
          setError(message)
        }
      } finally {
        if (requestSeq === requestSeqRef.current) {
          setBootLoading(false)
          setRefreshing(false)
          setPageBusy(false)
        }
      }
    },
    [token],
  )

  useEffect(() => {
    const mode = hasLoadedOnceRef.current ? 'refresh' : 'boot'
    void loadPage(null, 0, mode)
  }, [loadPage, nome, sort, statuses])

  const softReloadList = useCallback(async () => {
    if (!token) {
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
      // keep progress updates even if list soft-reload fails
    }
  }, [token])

  useEffect(() => {
    if (!token || !queueVideoIdsKey) {
      return
    }

    const ids = queueVideoIdsKey.split(',').filter(Boolean)
    const fresh = ids.filter((id) => !seenQueueVideoIdsRef.current.has(id))
    if (fresh.length === 0) {
      return
    }
    for (const id of fresh) {
      seenQueueVideoIdsRef.current.add(id)
    }
    void softReloadList()
  }, [token, queueVideoIdsKey, softReloadList])

  useEffect(() => {
    if (!token || (progressPollIds.length === 0 && !needsListPoll)) {
      return
    }

    const handle = window.setInterval(() => {
      void (async () => {
        let shouldSoftReload = needsListPoll
        const updates = new Map<string, ProgressoDto>()

        await Promise.all(
          progressPollIds.map(async (videoId) => {
            try {
              const progresso = await getProgresso(token, videoId)
              updates.set(videoId, progresso)
              const local = itemsRef.current.find((item) => item.videoId === videoId)
              if (!local) {
                return
              }
              if (progresso.status !== local.status) {
                shouldSoftReload = true
              }
              if (
                expectsThumbs(progresso.status) &&
                (local.thumbs.length === 0 || !expectsThumbs(local.status))
              ) {
                shouldSoftReload = true
              }
              if (
                isTerminalStatus(progresso.status) &&
                !isTerminalStatus(local.status)
              ) {
                shouldSoftReload = true
              }
            } catch {
              // ignore transient poll errors
            }
          }),
        )

        if (updates.size > 0) {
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
        }

        if (!shouldSoftReload) {
          return
        }

        await softReloadList()
      })()
    }, POLL_MS)

    return () => window.clearInterval(handle)
  }, [token, progressPollIds, needsListPoll, softReloadList])

  async function goPrev() {
    if (!prevCursor || pageBusy || refreshing) {
      return
    }
    await loadPage(prevCursor, Math.max(0, pageIndex - 1), 'page')
  }

  async function goNext() {
    if (!nextCursor || pageBusy || refreshing) {
      return
    }
    await loadPage(nextCursor, pageIndex + 1, 'page')
  }

  function clearFilters() {
    setNomeDraft('')
    setNome('')
    setSort(DEFAULT_SORT)
    setStatuses([])
  }

  async function onCancel(videoId: string) {
    if (!token) {
      return
    }
    setBusyId(videoId)
    setError(null)
    const current = itemsRef.current.find((item) => item.videoId === videoId)
    const nextStatus =
      current?.status === 'AguardandoUpload' ? 'Cancelado' : 'CancelamentoSolicitado'
    try {
      await cancelVideo(token, videoId)
      setItems((list) =>
        list.map((item) =>
          item.videoId === videoId
            ? {
                ...item,
                status: nextStatus,
                progresso:
                  nextStatus === 'Cancelado'
                    ? null
                    : item.progresso
                      ? { ...item.progresso, status: nextStatus }
                      : {
                          videoId,
                          status: nextStatus,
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

  function onResumeUpload(videoId: string, file: File) {
    enqueueResume(videoId, file)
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
    !bootLoading && (Boolean(prevCursor) || Boolean(nextCursor) || items.length > 0 || totalPages > 0)

  return (
    <Page>
      <PageHero
        title="Meus vídeos"
        description="Acompanhe status, thumbs, download e cancelamento."
      />

      <div className="list-toolbar">
        <div className="list-toolbar-main">
          <label className="list-search">
            <span className="sr-only">Buscar por nome</span>
            <input
              type="search"
              value={nomeDraft}
              onChange={(event) => setNomeDraft(event.target.value)}
              placeholder="Buscar por nome"
              maxLength={255}
              autoComplete="off"
            />
          </label>

          <StatusFilterCombobox
            options={FILTER_STATUSES}
            value={statuses}
            onChange={setStatuses}
          />

          <div className="sort-segment" role="group" aria-label="Ordenação">
            <button
              type="button"
              className={sort === 'criadoEm:desc' ? 'is-active' : undefined}
              aria-pressed={sort === 'criadoEm:desc'}
              onClick={() => setSort('criadoEm:desc')}
            >
              Mais recentes
            </button>
            <button
              type="button"
              className={sort === 'criadoEm:asc' ? 'is-active' : undefined}
              aria-pressed={sort === 'criadoEm:asc'}
              onClick={() => setSort('criadoEm:asc')}
            >
              Mais antigos
            </button>
          </div>
        </div>

        {filtersActive ? (
          <div className="list-toolbar-actions">
            <Button type="button" variant="ghost" onClick={clearFilters}>
              Limpar filtros
            </Button>
          </div>
        ) : null}
      </div>

      {error ? <p className="form-error page-error">{error}</p> : null}

      <section
        className={refreshing || pageBusy ? 'list-section is-refreshing' : 'list-section'}
        aria-busy={bootLoading || refreshing || pageBusy}
      >
        {bootLoading ? <p className="muted">Carregando…</p> : null}

        {!bootLoading && items.length === 0 ? (
          <EmptyState
            message={filtersActive ? 'Nenhum vídeo com esses filtros.' : 'Nenhum vídeo encontrado.'}
            action={
              filtersActive ? (
                <Button variant="ghost" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              ) : (
                <Button variant="primary" onClick={() => void navigate('/upload')}>
                  Enviar o primeiro
                </Button>
              )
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
              uploadInFlight={uploadingVideoIds.has(item.videoId)}
              onCancel={onCancel}
              onDownload={onDownload}
              onResumeUpload={onResumeUpload}
            />
          ))}
        </div>

        {showPager && items.length > 0 ? (
          <Pager
            page={pageIndex + 1}
            totalPages={totalPages}
            busy={pageBusy || refreshing}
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
