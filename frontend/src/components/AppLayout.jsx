import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const displayName = user ? `${user.prenom || ''} ${user.nom || ''}`.trim() || user.email : ''
  const role = user?.role

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img className="brand-logo" src="/logo-estn.png" alt="Logo EST Nador" />
          <h1>EST Stage</h1>
          <p className="sidebar-subtitle">Plateforme de stages</p>
        </div>
        <nav className="sidebar-nav" aria-label="Navigation principale">
          <NavLink to="/offres" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
            Offres
          </NavLink>
          {role === 'etudiant' ? (
            <NavLink to="/profil" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              Mon profil
            </NavLink>
          ) : null}
          {user ? (
            <NavLink to="/candidatures" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              Candidatures
            </NavLink>
          ) : null}
          {user ? (
            <NavLink to="/stages" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              Suivi des stages
            </NavLink>
          ) : null}
          {role === 'admin' ? (
            <NavLink to="/admin" className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              Administration
            </NavLink>
          ) : null}
        </nav>
        <div className="sidebar-footer">
          {user ? (
            <>
              <p className="sidebar-user">{displayName}</p>
              <p className="sidebar-user" style={{ fontSize: '0.8rem' }}>Rôle : {role}</p>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Déconnexion
              </button>
            </>
          ) : (
            <NavLink to="/login" className="btn btn-ghost">Connexion</NavLink>
          )}
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  )
}

export default AppLayout
