import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { getCandidatures, updateCandidatureStatus } from '../services/candidaturesService.js'

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-FR')
}

function statusLabel(status) {
  const labels = { en_attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée' }
  return labels[status] || status || '-'
}

function statusBadge(status) {
  if (status === 'acceptee') return 'badge badge-success'
  if (status === 'refusee') return 'badge badge-danger'
  if (status === 'en_attente') return 'badge badge-warning'
  return 'badge badge-muted'
}

function CandidaturesPage() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionKey, setActionKey] = useState('')

  const canManage = user?.role === 'admin' || user?.role === 'entreprise'

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getCandidatures()
      setItems(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les candidatures.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleDecision(id, statut) {
    setActionKey(`c-${id}`)
    setError('')
    try {
      await updateCandidatureStatus(id, statut)
      setItems((prev) => prev.map((c) => (c.id === id ? { ...c, statut } : c)))
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour la candidature.')
    } finally {
      setActionKey('')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Candidatures</h2>
          <p>
            {user?.role === 'etudiant'
              ? 'Suivez vos candidatures.'
              : 'Consultez et traitez les candidatures reçues.'}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Liste des candidatures</h3>
            <p>Les décisions sont enregistrées côté serveur.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement des candidatures...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">Aucune candidature trouvée.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Offre</th>
                  <th>Entreprise</th>
                  <th>Étudiant</th>
                  <th>Date</th>
                  <th>Statut</th>
                  {canManage ? <th>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((c) => {
                  const busy = actionKey === `c-${c.id}`
                  const studentName = `${c.etudiant_prenom || ''} ${c.etudiant_nom || ''}`.trim() || c.etudiant_email || '-'
                  return (
                    <tr key={c.id}>
                      <td>{c.offre_titre || '-'}</td>
                      <td>{c.entreprise || '-'}</td>
                      <td>{studentName}</td>
                      <td>{formatDate(c.date_candidature)}</td>
                      <td><span className={statusBadge(c.statut)}>{statusLabel(c.statut)}</span></td>
                      {canManage ? (
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              onClick={() => handleDecision(c.id, 'acceptee')}
                              disabled={busy || c.statut === 'acceptee'}
                            >
                              {busy ? '...' : 'Accepter'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDecision(c.id, 'refusee')}
                              disabled={busy || c.statut === 'refusee'}
                            >
                              {busy ? '...' : 'Refuser'}
                            </button>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default CandidaturesPage
