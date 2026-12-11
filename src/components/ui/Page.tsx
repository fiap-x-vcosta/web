import type { ReactNode } from 'react'

type PageProps = {
  children: ReactNode
  variant?: 'default' | 'auth'
}

export function Page({ children, variant = 'default' }: PageProps) {
  return <main className={variant === 'auth' ? 'auth-page' : 'page'}>{children}</main>
}

type PageHeroProps = {
  title: string
  description: string
}

export function PageHero({ title, description }: PageHeroProps) {
  return (
    <section className="hero-strip">
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  )
}
