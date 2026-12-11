import type { ReactNode } from 'react'

type Props = {
  message: string
  action?: ReactNode
}

export function EmptyState({ message, action }: Props) {
  return (
    <div className="empty-state">
      <p className="muted">{message}</p>
      {action ? <p style={{ marginTop: '0.75rem' }}>{action}</p> : null}
    </div>
  )
}
