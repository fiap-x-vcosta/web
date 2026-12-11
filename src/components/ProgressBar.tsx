type Props = {
  value?: number | null
  indeterminate?: boolean
  complete?: boolean
  label?: string
}

export function ProgressBar({
  value,
  indeterminate = false,
  complete = false,
  label,
}: Props) {
  const pct = complete ? 100 : Math.max(0, Math.min(100, value ?? 0))
  const text =
    label ??
    (complete
      ? '100%'
      : indeterminate
        ? '…'
        : value == null || !Number.isFinite(value)
          ? '…'
          : `${pct.toFixed(0)}%`)

  return (
    <div className={`progress-wrap${complete ? ' is-complete' : ''}`}>
      <div
        className={`progress${complete ? ' is-complete' : ''}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={indeterminate ? undefined : pct}
        aria-label={
          complete
            ? 'Processamento concluído'
            : indeterminate
              ? 'Progresso em andamento'
              : `Progresso ${pct}%`
        }
      >
        <div
          className={`progress-fill${indeterminate ? ' indeterminate' : ''}${complete ? ' complete' : ''}`}
          style={indeterminate ? undefined : { width: `${pct}%` }}
        />
      </div>
      <span className="progress-value">{text}</span>
    </div>
  )
}
