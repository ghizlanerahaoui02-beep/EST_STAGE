import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { getStages, updateStageStatus } from '../services/stagesService.js'

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-FR')
}

function statusLabel(status) {
  const labels = { en_cours: 'En cours', termine: 'Terminé', annule: 'Annulé' }
  return labels[status] || status || '-'
}

function statusBadge(status) {
  if (status === 'termine') return 'badge badge-success'
  if (status === 'annule') return 'badge badge-danger'
  if (status === 'en_cours') return 'badge badge-warning'
  return 'badge badge-muted'
}

function StagesPage() {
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
      const result = await getStages()
      setItems(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les stages.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function handleStatus(id, statut) {
    setActionKey(`s-${id}`)
    setError('')
    try {
      await updateStageStatus(id, statut)
      setItems((prev) => prev.map((s) => (s.id === id ? { ...s, statut } : s)))
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le stage.')
    } finally {
      setActionKey('')
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Suivi des stages</h2>
          <p>Consultez l&apos;état des stages issus des candidatures acceptées.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {error ? <div className="status-banner status-error">{error}</div> : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Stages</h3>
            <p>Le suivi est filtré côté serveur selon votre rôle.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement des stages...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">Aucun stage trouvé.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Offre</th>
                  <th>Entreprise</th>
                  <th>Étudiant</th>
                  <th>Début</th>
                  <th>Fin</th>
                  <th>Statut</th>
                  {canManage ? <th>Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((s) => {
                  const busy = actionKey === `s-${s.id}`
                  const studentName = `${s.etudiant_prenom || ''} ${s.etudiant_nom || ''}`.trim() || s.etudiant_email || '-'
                  return (
                    <tr key={s.id}>
                      <td>{s.offre_titre || '-'}</td>
                      <td>{s.entreprise || '-'}</td>
                      <td>{studentName}</td>
                      <td>{formatDate(s.date_debut)}</td>
                      <td>{formatDate(s.date_fin)}</td>
                      <td><span className={statusBadge(s.statut)}>{statusLabel(s.statut)}</span></td>
                      {canManage ? (
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              onClick={() => handleStatus(s.id, 'termine')}
                              disabled={busy || s.statut === 'termine'}
                            >
                              {busy ? '...' : 'Terminer'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleStatus(s.id, 'annule')}
                              disabled={busy || s.statut === 'annule'}
                            >
                              {busy ? '...' : 'Annuler'}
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

export default StagesPage
