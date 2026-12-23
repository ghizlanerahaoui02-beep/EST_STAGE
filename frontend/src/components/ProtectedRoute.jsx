import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function ProtectedRoute({ children, role }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) {
    return <div className="loading-block">Chargement...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && user.role !== role) {
    return (
      <div className="main-content">
        <div className="status-banner status-error">
          Accès refusé. Cette page est réservée au rôle administrateur.
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
