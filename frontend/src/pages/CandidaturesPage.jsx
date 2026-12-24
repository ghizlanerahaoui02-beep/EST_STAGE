import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import {
  getCandidatures,
  getCandidatureCvUrl,
  updateCandidatureStatus,
} from '../services/candidaturesService.js'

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
  const [notice, setNotice] = useState('')
  const [actionKey, setActionKey] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedCandidate, setSelectedCandidate] = useState(null)

  const canManage = user?.role === 'admin' || user?.role === 'entreprise'

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = statusFilter ? { statut: statusFilter } : {}
      const result = await getCandidatures(params)
      setItems(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les candidatures.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    return {
      total: items.length,
      enAttente: items.filter((c) => c.statut === 'en_attente').length,
      acceptees: items.filter((c) => c.statut === 'acceptee').length,
      refusees: items.filter((c) => c.statut === 'refusee').length,
    }
  }, [items])

  async function handleDecision(candidature, statut) {
    setActionKey(`c-${candidature.id}`)
    setError('')
    setNotice('')
    try {
      const result = await updateCandidatureStatus(candidature.id, statut)
      const notificationSent = Boolean(result?.data?.notification_sent)
      setItems((prev) => prev.map((c) => (c.id === candidature.id ? { ...c, statut } : c)))
      setSelectedCandidate((prev) => (prev && prev.id === candidature.id ? { ...prev, statut } : prev))
      if (statut === 'acceptee') {
        setNotice(
          notificationSent
            ? "Candidature acceptée. Le suivi de stage a été créé et l'étudiant a été notifié automatiquement."
            : 'Candidature acceptée. Le suivi de stage est disponible.',
        )
      } else {
        setNotice(
          notificationSent
            ? "Candidature refusée. L'étudiant a été notifié automatiquement."
            : 'Candidature refusée.',
        )
      }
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
              : 'Consultez les profils des candidats, leurs CV et traitez les candidatures reçues.'}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      {canManage ? (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total affiché</span>
            <strong className="stat-value">{stats.total}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">En attente</span>
            <strong className="stat-value">{stats.enAttente}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Acceptées</span>
            <strong className="stat-value">{stats.acceptees}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Refusées</span>
            <strong className="stat-value">{stats.refusees}</strong>
          </div>
        </div>
      ) : null}

      {selectedCandidate ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Détails du candidat</h3>
              <p>Candidature pour « {selectedCandidate.offre_titre || '-'} ».</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedCandidate(null)}
            >
              Fermer
            </button>
          </div>
          <dl className="detail-grid">
            <div className="detail-item">
              <dt>Nom complet</dt>
              <dd>{`${selectedCandidate.etudiant_prenom || ''} ${selectedCandidate.etudiant_nom || ''}`.trim() || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Adresse e-mail</dt>
              <dd>{selectedCandidate.etudiant_email || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Filière</dt>
              <dd>{selectedCandidate.etudiant_filiere || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Niveau</dt>
              <dd>{selectedCandidate.etudiant_niveau || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Offre concernée</dt>
              <dd>{selectedCandidate.offre_titre || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Statut</dt>
              <dd><span className={statusBadge(selectedCandidate.statut)}>{statusLabel(selectedCandidate.statut)}</span></dd>
            </div>
          </dl>
          <div className="form-actions" style={{ marginTop: 16 }}>
            {selectedCandidate.cv_fichier ? (
              <>
                <a
                  href={getCandidatureCvUrl(selectedCandidate.id, false)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Consulter le CV
                </a>
                <a
                  href={getCandidatureCvUrl(selectedCandidate.id, true)}
                  className="btn btn-outline btn-sm"
                >
                  Télécharger le CV
                </a>
              </>
            ) : (
              <span className="inline-note" style={{ marginTop: 0 }}>Aucun CV déposé.</span>
            )}
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Liste des candidatures</h3>
            <p>Les décisions sont enregistrées côté serveur et notifient automatiquement l&apos;étudiant.</p>
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 180 }}>
            <label htmlFor="candidature-filter-statut" className="sr-only">Filtrer par statut</label>
            <select
              id="candidature-filter-statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="acceptee">Acceptée</option>
              <option value="refusee">Refusée</option>
            </select>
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
                  <th>Candidat</th>
                  <th>CV</th>
                  <th>Date</th>
                  <th>Statut</th>
                  {canManage ? <th>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((c) => {
                  const busy = actionKey === `c-${c.id}`
                  const studentName = `${c.etudiant_prenom || ''} ${c.etudiant_nom || ''}`.trim() || c.etudiant_email || '-'
                  const acadInfo = [c.etudiant_filiere, c.etudiant_niveau].filter(Boolean).join(' — ')
                  return (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.offre_titre || '-'}</strong>
                        {c.offre_lieu ? <div className="inline-note">{c.offre_lieu}</div> : null}
                      </td>
                      <td>{c.entreprise || '-'}</td>
                      <td>
                        <div><strong>{studentName}</strong></div>
                        {c.etudiant_email ? <div className="inline-note" style={{ marginTop: 2 }}>{c.etudiant_email}</div> : null}
                        {acadInfo ? <div className="inline-note" style={{ marginTop: 2 }}>{acadInfo}</div> : null}
                      </td>
                      <td>
                        {c.cv_fichier ? (
                          <div className="table-actions">
                            <a
                              href={getCandidatureCvUrl(c.id, false)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-sm btn-secondary"
                            >
                              Consulter
                            </a>
                            <a
                              href={getCandidatureCvUrl(c.id, true)}
                              className="btn btn-sm btn-outline"
                            >
                              Télécharger
                            </a>
                          </div>
                        ) : (
                          <span className="badge badge-muted">Aucun CV</span>
                        )}
                      </td>
                      <td>{formatDate(c.date_candidature)}</td>
                      <td><span className={statusBadge(c.statut)}>{statusLabel(c.statut)}</span></td>
                      {canManage ? (
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              onClick={() => setSelectedCandidate(c)}
                            >
                              Détails
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-success"
                              onClick={() => handleDecision(c, 'acceptee')}
                              disabled={busy || c.statut === 'acceptee'}
                            >
                              {busy ? '...' : 'Accepter'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDecision(c, 'refusee')}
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
