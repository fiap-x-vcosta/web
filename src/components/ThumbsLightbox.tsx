import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ThumbImage } from './ThumbImage'

type Props = {
  open: boolean
  token: string
  videoId: string
  title: string
  thumbCount: number
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
}

export function ThumbsLightbox({
  open,
  token,
  videoId,
  title,
  thumbCount,
  index,
  onIndexChange,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) {
      return
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (thumbCount < 2) {
        return
      }
      if (event.key === 'ArrowLeft') {
        onIndexChange((index - 1 + thumbCount) % thumbCount)
        return
      }
      if (event.key === 'ArrowRight') {
        onIndexChange((index + 1) % thumbCount)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, thumbCount, index, onClose, onIndexChange])

  if (!open || thumbCount === 0) {
    return null
  }

  return createPortal(
    <div
      className="thumbs-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="Prévia das thumbs"
      onClick={onClose}
    >
      <div className="thumbs-lightbox-content" onClick={(event) => event.stopPropagation()}>
        <p className="thumbs-lightbox-title">{title}</p>
        <div className="thumbs-carousel">
          <button
            type="button"
            className="thumbs-carousel-nav"
            aria-label="Thumb anterior"
            disabled={thumbCount < 2}
            onClick={() => onIndexChange((index - 1 + thumbCount) % thumbCount)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15.5 4.5 8 12l7.5 7.5" />
            </svg>
          </button>

          <div className="thumbs-carousel-stage">
            <ThumbImage token={token} videoId={videoId} index={index} variant="carousel" />
            <p className="thumbs-carousel-counter">
              {index + 1} / {thumbCount}
            </p>
          </div>

          <button
            type="button"
            className="thumbs-carousel-nav"
            aria-label="Próxima thumb"
            disabled={thumbCount < 2}
            onClick={() => onIndexChange((index + 1) % thumbCount)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8.5 4.5 16 12l-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
