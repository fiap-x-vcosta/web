import { useEffect, useState } from 'react'
import { fetchThumbBlob } from '../api/videosApi'
import { getCachedThumbUrl, setCachedThumbUrl, thumbCacheKey } from '../lib/thumbCache'

type Props = {
  token: string
  videoId: string
  index: number
}

export function ThumbImage({ token, videoId, index }: Props) {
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

  if (failed) {
    return <div className="thumb thumb-empty">SEM THUMB</div>
  }

  if (!url) {
    return <div className="thumb thumb-empty">…</div>
  }

  return <img className="thumb" src={url} alt={`Thumb ${index + 1}`} />
}
