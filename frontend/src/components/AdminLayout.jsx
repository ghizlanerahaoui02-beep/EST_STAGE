import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function AdminLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  const displayName = user ? `${user.prenom || ''} ${user.nom || ''}`.trim() || user.email : ''

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>EST Stage</h1>
          <p className="sidebar-subtitle">Espace administrateur</p>
        </div>
        <nav className="sidebar-nav" aria-label="Navigation administration">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            Tableau de bord
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <p className="sidebar-user">{displayName}</p>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  )
}

export default AdminLayout
