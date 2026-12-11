import { Button } from './Button'

type Props = {
  page: number
  busy?: boolean
  hasPrev: boolean
  hasNext: boolean
  onPrev: () => void
  onNext: () => void
}

export function Pager({ page, busy = false, hasPrev, hasNext, onPrev, onNext }: Props) {
  return (
    <nav className="pager" aria-label="Paginação">
      <Button variant="ghost" disabled={busy || !hasPrev} onClick={onPrev}>
        Anterior
      </Button>
      <span className="pager-label">Página {page}</span>
      <Button variant="ghost" disabled={busy || !hasNext} onClick={onNext}>
        Próxima
      </Button>
    </nav>
  )
}
