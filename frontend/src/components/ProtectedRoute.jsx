import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function ProtectedRoute({ children, roles }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) {
    return <div className="loading-block">Chargement...</div>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="main-content">
        <div className="status-banner status-error">
          Accès refusé. Vous n&apos;avez pas les droits nécessaires.
        </div>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
