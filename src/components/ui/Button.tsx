import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'accent' | 'soft' | 'danger' | 'ghost' | 'icon'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  children: ReactNode
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  soft: 'btn-soft',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
  icon: 'btn-ghost btn-icon',
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  children,
  ...props
}: Props) {
  const classes = ['btn', variantClass[variant], className].filter(Boolean).join(' ')
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  )
}
