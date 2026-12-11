import type { InputHTMLAttributes, ReactNode } from 'react'

type Props = {
  label: string
  children?: ReactNode
} & InputHTMLAttributes<HTMLInputElement>

export function Field({ label, children, id, ...inputProps }: Props) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      {children ?? <input id={id} {...inputProps} />}
    </label>
  )
}
