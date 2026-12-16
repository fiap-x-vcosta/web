import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { UploadDock } from './UploadDock'

export function Layout() {
  const { isAuthenticated, logout } = useAuth()

  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to={isAuthenticated ? '/videos' : '/login'} className="brand" end>
          FIAP <span>X</span>
        </NavLink>
        {isAuthenticated ? (
          <nav className="nav" aria-label="Principal">
            <NavLink
              to="/videos"
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              Lista
            </NavLink>
            <NavLink
              to="/upload"
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              Upload
            </NavLink>
            <button type="button" className="nav-item" onClick={logout}>
              Sair
            </button>
          </nav>
        ) : null}
      </header>
      <Outlet />
      {isAuthenticated ? <UploadDock /> : null}
    </div>
  )
}
