import { useEffect, useState } from 'react'
import { fetchThumbBlob } from '../api/videosApi'
import { getCachedThumbUrl, setCachedThumbUrl, thumbCacheKey } from '../lib/thumbCache'

type Props = {
  token: string
  videoId: string
  index: number
  variant?: 'cover' | 'carousel'
}

export function ThumbImage({ token, videoId, index, variant = 'cover' }: Props) {
  const key = thumbCacheKey(videoId, index)
  const [url, setUrl] = useState<string | null>(() => getCachedThumbUrl(key) ?? null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const cached = getCachedThumbUrl(key)
    if (cached) {
      setUrl(cached)
      setFailed(false)
      return
    }

    let cancelled = false

    void (async () => {
      try {
        const blob = await fetchThumbBlob(token, videoId, index)
        if (cancelled) {
          return
        }
        const objectUrl = URL.createObjectURL(blob)
        setCachedThumbUrl(key, objectUrl)
        setUrl(objectUrl)
      } catch {
        if (!cancelled) {
          setFailed(true)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [token, videoId, index, key])

  const sizeClass = variant === 'carousel' ? ' thumb-carousel' : ' thumb-cover'
  const wrapClass = variant === 'carousel' ? 'thumb-carousel-wrap' : 'thumb-cover-wrap'

  if (failed) {
    return (
      <span className={wrapClass}>
        <div className={`thumb thumb-empty${sizeClass}`}>—</div>
      </span>
    )
  }

  if (!url) {
    return (
      <span className={wrapClass}>
        <div className={`thumb thumb-skeleton${sizeClass}`} aria-hidden="true" />
        <span className="sr-only">Carregando thumb</span>
      </span>
    )
  }

  return (
    <span className={wrapClass}>
      <img className={`thumb${sizeClass}`} src={url} alt={`Thumb ${index + 1}`} />
    </span>
  )
}
