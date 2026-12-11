import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function Layout() {
  const { isAuthenticated, logout } = useAuth()

  return (
    <div className="shell">
      <header className="topbar">
        <Link to={isAuthenticated ? '/' : '/login'} className="brand">
          FIAP X
        </Link>
        {isAuthenticated ? (
          <button type="button" className="btn btn-ghost" onClick={logout}>
            SAIR
          </button>
        ) : null}
      </header>
      <Outlet />
    </div>
  )
}
