import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getOffers,
  getUsers,
  isUsingMockData,
  updateOfferStatus,
  updateUserStatus,
} from '../services/adminService.js'

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-FR')
}

function roleLabel(role) {
  const labels = { admin: 'Administrateur', etudiant: 'Étudiant', entreprise: 'Entreprise' }
  return labels[role] || role || '-'
}

function userStatusLabel(status) {
  const labels = { actif: 'Actif', inactif: 'Inactif' }
  return labels[status] || status || '-'
}

function offerStatusLabel(status) {
  const labels = { en_attente: 'En attente', validee: 'Validée', refusee: 'Refusée' }
  return labels[status] || status || '-'
}

function userStatusBadge(status) {
  if (status === 'actif') return 'badge badge-success'
  if (status === 'inactif') return 'badge badge-danger'
  return 'badge badge-muted'
}

function offerStatusBadge(status) {
  if (status === 'validee') return 'badge badge-success'
  if (status === 'refusee') return 'badge badge-danger'
  if (status === 'en_attente') return 'badge badge-warning'
  return 'badge badge-muted'
}

function AdminDashboard() {
  const [users, setUsers] = useState([])
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [usingMock, setUsingMock] = useState(false)
  const [actionKey, setActionKey] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const [usersResult, offersResult] = await Promise.all([getUsers(), getOffers()])
      setUsers(Array.isArray(usersResult.data) ? usersResult.data : [])
      setOffers(Array.isArray(offersResult.data) ? offersResult.data : [])
      const mock = usersResult.source === 'mock' || offersResult.source === 'mock' || isUsingMockData()
      setUsingMock(mock)
      if (mock) {
        setNotice("API indisponible : affichage de données fictives locales (service adminService.js).")
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger les données.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const stats = useMemo(() => {
    const pendingOffers = offers.filter((o) => o.statut === 'en_attente').length
    const activeUsers = users.filter((u) => u.statut === 'actif').length
    return {
      users: users.length,
      activeUsers,
      offers: offers.length,
      pendingOffers,
    }
  }, [users, offers])

  async function handleUserToggle(user) {
    const nextStatus = user.statut === 'actif' ? 'inactif' : 'actif'
    const key = `user-${user.id}`
    setActionKey(key)
    setError('')
    try {
      const result = await updateUserStatus(user.id, nextStatus)
      const updated = result.data || { ...user, statut: nextStatus }
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...updated } : u)))
      setUsingMock((prev) => prev || result.source === 'mock')
    } catch (err) {
      setError(err.message || "Impossible de mettre à jour l'utilisateur.")
    } finally {
      setActionKey('')
    }
  }

  async function handleOfferDecision(offer, nextStatus) {
    const key = `offer-${offer.id}`
    setActionKey(key)
    setError('')
    try {
      const result = await updateOfferStatus(offer.id, nextStatus)
      const updated = result.data || { ...offer, statut: nextStatus }
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, ...updated } : o)))
      setUsingMock((prev) => prev || result.source === 'mock')
    } catch (err) {
      setError(err.message || "Impossible de mettre à jour l'offre.")
    } finally {
      setActionKey('')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Tableau de bord administrateur</h2>
          <p>Gérez les utilisateurs et validez les offres de stage.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadData} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {notice ? <div className="status-banner status-info">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Utilisateurs</span>
          <strong className="stat-value">{stats.users}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Utilisateurs actifs</span>
          <strong className="stat-value">{stats.activeUsers}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Offres de stage</span>
          <strong className="stat-value">{stats.offers}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Offres en attente</span>
          <strong className="stat-value">{stats.pendingOffers}</strong>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Utilisateurs</h3>
            <p>Consultez les comptes et activez ou désactivez un utilisateur.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement des utilisateurs...</div>
        ) : users.length === 0 ? (
          <div className="empty-state">Aucun utilisateur trouvé.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>E-mail</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const busy = actionKey === `user-${user.id}`
                  const isAdmin = user.role === 'admin'
                  return (
                    <tr key={user.id}>
                      <td>{`${user.prenom || ''} ${user.nom || ''}`.trim() || '-'}</td>
                      <td>{user.email || '-'}</td>
                      <td>{roleLabel(user.role)}</td>
                      <td>
                        <span className={userStatusBadge(user.statut)}>
                          {userStatusLabel(user.statut)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${user.statut === 'actif' ? 'btn-danger' : 'btn-success'}`}
                          onClick={() => handleUserToggle(user)}
                          disabled={busy || isAdmin}
                          title={isAdmin ? 'Le compte administrateur ne peut pas être désactivé ici.' : ''}
                        >
                          {busy ? 'Traitement...' : user.statut === 'actif' ? 'Désactiver' : 'Activer'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Offres de stage</h3>
            <p>Validez ou refusez les offres déposées par les entreprises.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement des offres...</div>
        ) : offers.length === 0 ? (
          <div className="empty-state">Aucune offre de stage trouvée.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Entreprise</th>
                  <th>Lieu</th>
                  <th>Date de dépôt</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => {
                  const busy = actionKey === `offer-${offer.id}`
                  return (
                    <tr key={offer.id}>
                      <td>
                        <strong>{offer.titre || '-'}</strong>
                        {offer.description ? <div className="inline-note">{offer.description}</div> : null}
                      </td>
                      <td>{offer.entreprise || '-'}</td>
                      <td>{offer.lieu || '-'}</td>
                      <td>{formatDate(offer.dateDepot)}</td>
                      <td>
                        <span className={offerStatusBadge(offer.statut)}>
                          {offerStatusLabel(offer.statut)}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => handleOfferDecision(offer, 'validee')}
                            disabled={busy || offer.statut === 'validee'}
                          >
                            {busy ? '...' : 'Valider'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleOfferDecision(offer, 'refusee')}
                            disabled={busy || offer.statut === 'refusee'}
                          >
                            {busy ? '...' : 'Refuser'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {usingMock ? (
          <p className="inline-note">
            Source actuelle : données fictives. Les actions sont simulées localement jusqu&apos;à la disponibilité des routes API.
          </p>
        ) : null}
      </section>
    </div>
  )
}

export default AdminDashboard
