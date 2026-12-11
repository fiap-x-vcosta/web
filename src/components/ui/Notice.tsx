import type { ReactNode } from 'react'

type Props = {
  title: string
  children: ReactNode
  actions?: ReactNode
}

export function Notice({ title, children, actions }: Props) {
  return (
    <div className="upload-notice" role="status">
      <div>
        <p className="upload-notice-title">{title}</p>
        <p className="muted">{children}</p>
      </div>
      {actions ? <div className="upload-notice-actions">{actions}</div> : null}
    </div>
  )
}
