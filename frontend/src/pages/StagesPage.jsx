import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { getCandidatureCvUrl } from '../services/candidaturesService.js'
import { getStages, updateStage, updateStageStatus } from '../services/stagesService.js'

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
  const [notice, setNotice] = useState('')
  const [actionKey, setActionKey] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedStage, setSelectedStage] = useState(null)
  const [editForm, setEditForm] = useState({ statut: 'en_cours', date_debut: '', date_fin: '' })
  const [savingDetail, setSavingDetail] = useState(false)

  const canManage = user?.role === 'admin' || user?.role === 'entreprise'

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = statusFilter ? { statut: statusFilter } : {}
      const result = await getStages(params)
      setItems(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les stages.')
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
      enCours: items.filter((s) => s.statut === 'en_cours').length,
      termines: items.filter((s) => s.statut === 'termine').length,
      annules: items.filter((s) => s.statut === 'annule').length,
    }
  }, [items])

  function openDetail(stage) {
    setSelectedStage(stage)
    setEditForm({
      statut: stage.statut || 'en_cours',
      date_debut: stage.date_debut || '',
      date_fin: stage.date_fin || '',
    })
    setError('')
    setNotice('')
  }

  async function handleStatus(id, statut) {
    setActionKey(`s-${id}`)
    setError('')
    setNotice('')
    try {
      const result = await updateStageStatus(id, statut)
      const updated = result?.data || { id, statut }
      setItems((prev) => prev.map((s) => (s.id === id ? { ...s, ...updated } : s)))
      setSelectedStage((prev) => (prev && prev.id === id ? { ...prev, ...updated } : prev))
      if (selectedStage?.id === id) {
        setEditForm((prev) => ({ ...prev, statut: updated.statut || statut }))
      }
      setNotice('Statut du stage mis à jour.')
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le stage.')
    } finally {
      setActionKey('')
    }
  }

  async function handleDetailSave(e) {
    e.preventDefault()
    if (!selectedStage) return

    if (editForm.date_debut && editForm.date_fin && editForm.date_fin < editForm.date_debut) {
      setError('La date de fin ne peut pas être antérieure à la date de début.')
      return
    }

    setSavingDetail(true)
    setError('')
    setNotice('')
    try {
      const result = await updateStage(selectedStage.id, {
        statut: editForm.statut,
        date_debut: editForm.date_debut || null,
        date_fin: editForm.date_fin || null,
      })
      const updated = result?.data
      if (updated) {
        setItems((prev) => prev.map((s) => (s.id === selectedStage.id ? { ...s, ...updated } : s)))
        setSelectedStage(updated)
        setEditForm({
          statut: updated.statut || 'en_cours',
          date_debut: updated.date_debut || '',
          date_fin: updated.date_fin || '',
        })
      }
      setNotice('Suivi du stage enregistré avec succès.')
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le suivi du stage.')
    } finally {
      setSavingDetail(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Suivi des stages</h2>
          <p>Consultez et mettez à jour les stages issus des candidatures acceptées.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total affiché</span>
          <strong className="stat-value">{stats.total}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">En cours</span>
          <strong className="stat-value">{stats.enCours}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Terminés</span>
          <strong className="stat-value">{stats.termines}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Annulés</span>
          <strong className="stat-value">{stats.annules}</strong>
        </div>
      </div>

      {selectedStage ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Détails du stage : {selectedStage.offre_titre || '-'}</h3>
              <p>Candidature acceptée le {formatDate(selectedStage.date_candidature)}.</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedStage(null)}
            >
              Fermer
            </button>
          </div>

          <dl className="detail-grid">
            <div className="detail-item">
              <dt>Étudiant</dt>
              <dd>{`${selectedStage.etudiant_prenom || ''} ${selectedStage.etudiant_nom || ''}`.trim() || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>E-mail étudiant</dt>
              <dd>{selectedStage.etudiant_email || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Filière / Niveau</dt>
              <dd>{[selectedStage.etudiant_filiere, selectedStage.etudiant_niveau].filter(Boolean).join(' — ') || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Entreprise</dt>
              <dd>{selectedStage.entreprise || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Lieu</dt>
              <dd>{selectedStage.offre_lieu || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Statut actuel</dt>
              <dd><span className={statusBadge(selectedStage.statut)}>{statusLabel(selectedStage.statut)}</span></dd>
            </div>
          </dl>

          {selectedStage.offre_description ? (
            <div style={{ marginTop: 16 }}>
              <strong style={{ display: 'block', marginBottom: 4 }}>Description de l&apos;offre</strong>
              <p className="offer-description-full">{selectedStage.offre_description}</p>
            </div>
          ) : null}

          {selectedStage.cv_fichier ? (
            <div className="form-actions" style={{ marginTop: 16 }}>
              <a
                href={getCandidatureCvUrl(selectedStage.candidature_id, false)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Consulter le CV
              </a>
              <a
                href={getCandidatureCvUrl(selectedStage.candidature_id, true)}
                className="btn btn-outline btn-sm"
              >
                Télécharger le CV
              </a>
            </div>
          ) : null}

          {canManage ? (
            <form onSubmit={handleDetailSave} style={{ marginTop: 20 }}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="stage-statut">Statut du stage</label>
                  <select
                    id="stage-statut"
                    value={editForm.statut}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, statut: e.target.value }))}
                  >
                    <option value="en_cours">En cours</option>
                    <option value="termine">Terminé</option>
                    <option value="annule">Annulé</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="stage-date-debut">Date de début</label>
                  <input
                    id="stage-date-debut"
                    type="date"
                    value={editForm.date_debut}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, date_debut: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="stage-date-fin">Date de fin</label>
                  <input
                    id="stage-date-fin"
                    type="date"
                    value={editForm.date_fin}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, date_fin: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={savingDetail}>
                  {savingDetail ? 'Enregistrement...' : 'Mettre à jour le suivi'}
                </button>
              </div>
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Stages</h3>
            <p>Le suivi est filtré côté serveur selon votre rôle.</p>
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 180 }}>
            <label htmlFor="stage-filter-statut" className="sr-only">Filtrer par statut</label>
            <select
              id="stage-filter-statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="en_cours">En cours</option>
              <option value="termine">Terminé</option>
              <option value="annule">Annulé</option>
            </select>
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
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((s) => {
                  const busy = actionKey === `s-${s.id}`
                  const studentName = `${s.etudiant_prenom || ''} ${s.etudiant_nom || ''}`.trim() || s.etudiant_email || '-'
                  return (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.offre_titre || '-'}</strong>
                        {s.offre_lieu ? <div className="inline-note">{s.offre_lieu}</div> : null}
                      </td>
                      <td>{s.entreprise || '-'}</td>
                      <td>
                        <div><strong>{studentName}</strong></div>
                        {s.etudiant_email ? <div className="inline-note" style={{ marginTop: 2 }}>{s.etudiant_email}</div> : null}
                      </td>
                      <td>{formatDate(s.date_debut)}</td>
                      <td>{formatDate(s.date_fin)}</td>
                      <td><span className={statusBadge(s.statut)}>{statusLabel(s.statut)}</span></td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => openDetail(s)}
                          >
                            Détails
                          </button>
                          {canManage ? (
                            <>
                              {s.statut !== 'en_cours' ? (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-secondary"
                                  onClick={() => handleStatus(s.id, 'en_cours')}
                                  disabled={busy}
                                >
                                  {busy ? '...' : 'En cours'}
                                </button>
                              ) : null}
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
                            </>
                          ) : null}
                        </div>
                      </td>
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
