import type { FormEventHandler, ReactNode } from 'react'

type PanelProps = {
  children: ReactNode
  className?: string
  as?: 'div' | 'form'
  onSubmit?: FormEventHandler<HTMLFormElement>
}

export function Panel({ children, className, as = 'div', onSubmit }: PanelProps) {
  const classes = ['panel', className].filter(Boolean).join(' ')
  if (as === 'form') {
    return (
      <form className={classes} onSubmit={onSubmit}>
        {children}
      </form>
    )
  }
  return <div className={classes}>{children}</div>
}

type PanelHeadProps = {
  title: string
  description: string
  as?: 'h1' | 'h2'
}

export function PanelHead({ title, description, as = 'h2' }: PanelHeadProps) {
  const TitleTag = as
  return (
    <div className="panel-head">
      <TitleTag>{title}</TitleTag>
      <p>{description}</p>
    </div>
  )
}
