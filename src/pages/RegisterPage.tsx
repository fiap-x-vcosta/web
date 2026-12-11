import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { BffApiError } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { Field } from '../components/ui/Field'
import { Page } from '../components/ui/Page'
import { Panel, PanelHead } from '../components/ui/Panel'

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/videos" replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await register(email.trim(), senha)
      navigate('/videos', { replace: true })
    } catch (err) {
      setError(err instanceof BffApiError ? err.message : 'Não foi possível registrar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page variant="auth">
      <Panel as="form" className="auth-panel" onSubmit={onSubmit}>
        <PanelHead
          as="h1"
          title="Registro"
          description="Crie sua conta para enviar e acompanhar vídeos."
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
          autoComplete="new-password"
          required
          minLength={8}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        {error ? <p className="form-error">{error}</p> : null}
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Criando…' : 'Criar conta'}
        </Button>
        <p className="auth-switch">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </Panel>
    </Page>
  )
}
