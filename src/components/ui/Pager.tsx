import { Button } from './Button'

type Props = {
  page: number
  totalPages: number
  busy?: boolean
  hasPrev: boolean
  hasNext: boolean
  onPrev: () => void
  onNext: () => void
}

export function Pager({
  page,
  totalPages,
  busy = false,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: Props) {
  return (
    <nav className="pager" aria-label="Paginação">
      <Button variant="ghost" disabled={busy || !hasPrev} onClick={onPrev}>
        Anterior
      </Button>
      <span className="pager-label">
        Página {page}
        {totalPages > 0 ? ` de ${totalPages}` : ''}
      </span>
      <Button variant="ghost" disabled={busy || !hasNext} onClick={onNext}>
        Próxima
      </Button>
    </nav>
  )
}
