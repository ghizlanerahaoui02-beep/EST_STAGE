import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const ALL = ['admin', 'etudiant', 'entreprise']
const LINKS = [
  { to: '/offres', label: 'Offres', icon: 'M4 8h16v11H4zM9 8V5h6v3' },
  { to: '/entreprise/offres', label: 'Mes offres', roles: ['entreprise'], icon: 'M4 6h16M4 12h16M4 18h10' },
  { to: '/profil', label: 'Mon profil', roles: ['etudiant'], icon: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-8 15-8 16 0' },
  { to: '/entreprise/profil', label: 'Profil entreprise', roles: ['entreprise'], icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1' },
  { to: '/candidatures', label: 'Candidatures', roles: ALL, icon: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7' },
  { to: '/notifications', label: 'Notifications', roles: ['etudiant'], icon: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0' },
  { to: '/stages', label: 'Suivi des stages', roles: ALL, icon: 'M4 12l5 5L20 6' },
  { to: '/admin', label: 'Administration', roles: ['admin'], icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z' },
]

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
          {LINKS.filter((link) => !link.roles || link.roles.includes(role)).map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={link.icon} /></svg>
              {link.label}
            </NavLink>
          ))}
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
