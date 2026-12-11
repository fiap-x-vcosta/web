import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { BffApiError } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Page } from '../components/ui/Page'
import { Panel, PanelHead } from '../components/ui/Panel'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/videos'

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState<string | null>(() => {
    if (sessionStorage.getItem('fiap-x.auth.session-expired') === '1') {
      sessionStorage.removeItem('fiap-x.auth.session-expired')
      return 'Sessão expirada. Entre novamente.'
    }
    return null
  })
  const [busy, setBusy] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/videos" replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), senha)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page variant="auth">
      <Panel as="form" className="auth-panel" onSubmit={onSubmit}>
        <PanelHead
          as="h1"
          title="Login"
          description="Acesse o processamento de vídeos FIAP X."
        />
        <Field
          label="E-mail"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {error ? <p className="form-error">{error}</p> : null}
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </Button>
        <p className="auth-switch">
          Não tem conta? <Link to="/registro">Criar conta</Link>
        </p>
      </Panel>
    </Page>
  )
}
