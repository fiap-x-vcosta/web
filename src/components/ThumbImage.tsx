import { useEffect, useState } from 'react'
import { fetchThumbBlob } from '../api/videosApi'

type Props = {
  token: string
  videoId: string
  index: number
}

export function ThumbImage({ token, videoId, index }: Props) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false

    void (async () => {
      try {
        const blob = await fetchThumbBlob(token, videoId, index)
        if (cancelled) {
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      } catch {
        if (!cancelled) {
          setFailed(true)
        }
      }
    })()

    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [token, videoId, index])

  if (failed) {
    return <div className="thumb thumb-empty">SEM THUMB</div>
  }

  if (!url) {
    return <div className="thumb thumb-empty">…</div>
  }

  return <img className="thumb" src={url} alt={`Thumb ${index + 1}`} />
}
