import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useUploadQueue } from '../upload/useUploadQueue'
import { UploadDock } from './UploadDock'

export function Layout() {
  const { isAuthenticated, logout } = useAuth()
  const { activeCount, cancelActiveSessions } = useUploadQueue()

  async function onLogout() {
    if (
      activeCount > 0 &&
      !window.confirm(
        'Há uploads em andamento. Se sair agora, as sessões ativas serão canceladas. Deseja sair mesmo assim?',
      )
    ) {
      return
    }
    await cancelActiveSessions()
    logout()
  }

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
            <button type="button" className="nav-item" onClick={() => void onLogout()}>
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
