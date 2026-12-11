export function ProgressBar({ value }: { value: number | null | undefined }) {
  const pct = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className="progress" aria-label={`Progresso ${pct}%`}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
      <span className="progress-label">{Number.isFinite(value) ? `${pct.toFixed(0)}%` : '—'}</span>
    </div>
  )
}
