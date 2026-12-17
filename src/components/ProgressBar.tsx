type ProgressMode = 'determinate' | 'indeterminate' | 'queued' | 'complete'

type Props = {
  value?: number | null
  indeterminate?: boolean
  queued?: boolean
  complete?: boolean
  label?: string
}

function resolveMode(props: Props): ProgressMode {
  if (props.complete) {
    return 'complete'
  }
  if (props.queued) {
    return 'queued'
  }
  if (props.indeterminate) {
    return 'indeterminate'
  }
  return 'determinate'
}

export function ProgressBar({
  value,
  indeterminate = false,
  queued = false,
  complete = false,
  label,
}: Props) {
  const mode = resolveMode({ value, indeterminate, queued, complete })
  const pct = mode === 'complete' ? 100 : Math.max(0, Math.min(100, value ?? 0))
  const text =
    label ??
    (mode === 'complete'
      ? '100%'
      : mode === 'queued'
        ? 'NA FILA'
        : mode === 'indeterminate'
          ? '…'
          : value == null || !Number.isFinite(value)
            ? '…'
            : `${pct.toFixed(0)}%`)

  const showDeterminate = mode === 'determinate' || mode === 'complete'

  return (
    <div className={`progress-wrap${mode === 'complete' ? ' is-complete' : ''}`}>
      <div
        className={`progress${mode === 'complete' ? ' is-complete' : ''}${mode === 'queued' ? ' is-queued' : ''}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={showDeterminate ? pct : undefined}
        aria-label={
          mode === 'complete'
            ? 'Processamento concluído'
            : mode === 'queued'
              ? 'Na fila'
              : mode === 'indeterminate'
                ? 'Progresso em andamento'
                : `Progresso ${pct}%`
        }
        data-mode={mode}
      >
        <div
          className={`progress-fill progress-fill-determinate${showDeterminate ? ' is-on' : ''}${mode === 'complete' ? ' complete' : ''}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className={`progress-fill progress-fill-indeterminate${mode === 'indeterminate' ? ' is-on' : ''}`}
          aria-hidden="true"
        />
        <div
          className={`progress-fill progress-fill-queued${mode === 'queued' ? ' is-on' : ''}`}
          aria-hidden="true"
        />
      </div>
      <span className="progress-value">{text}</span>
    </div>
  )
}
