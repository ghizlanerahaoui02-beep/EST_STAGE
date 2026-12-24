import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { createOffer, deleteOffer, getMyOffers, updateOffer } from '../services/offersService.js'

const EMPTY_FORM = { titre: '', lieu: '', description: '' }

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-FR')
}

function statusLabel(status) {
  const labels = { en_attente: 'En attente', validee: 'Validée', refusee: 'Refusée' }
  return labels[status] || status || '-'
}

function statusBadge(status) {
  if (status === 'validee') return 'badge badge-success'
  if (status === 'refusee') return 'badge badge-danger'
  if (status === 'en_attente') return 'badge badge-warning'
  return 'badge badge-muted'
}

function validateOfferForm(form) {
  const errors = {}
  const titre = form.titre.trim()
  const lieu = form.lieu.trim()
  const description = form.description.trim()

  if (!titre) {
    errors.titre = 'Le titre est requis.'
  } else if (titre.length > 150) {
    errors.titre = 'Le titre ne doit pas dépasser 150 caractères.'
  }

  if (!lieu) {
    errors.lieu = 'Le lieu est requis.'
  } else if (lieu.length > 150) {
    errors.lieu = 'Le lieu ne doit pas dépasser 150 caractères.'
  }

  if (!description) {
    errors.description = 'La description est requise.'
  } else if (description.length > 5000) {
    errors.description = 'La description ne doit pas dépasser 5000 caractères.'
  }

  return errors
}

function CompanyOffersPage() {
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const loadOffers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = statusFilter ? { statut: statusFilter } : {}
      const result = await getMyOffers(params)
      setOffers(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger vos offres.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    loadOffers()
  }, [loadOffers])

  const stats = useMemo(() => {
    return {
      total: offers.length,
      validees: offers.filter((o) => o.statut === 'validee').length,
      enAttente: offers.filter((o) => o.statut === 'en_attente').length,
      refusees: offers.filter((o) => o.statut === 'refusee').length,
    }
  }, [offers])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function startEdit(offer) {
    setEditingId(offer.id)
    setForm({
      titre: offer.titre || '',
      lieu: offer.lieu || '',
      description: offer.description || '',
    })
    setFieldErrors({})
    setError('')
    setNotice('')
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    const errors = validateOfferForm(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setError('Veuillez corriger les erreurs du formulaire.')
      return
    }

    const payload = {
      titre: form.titre.trim(),
      lieu: form.lieu.trim(),
      description: form.description.trim(),
    }

    setSubmitting(true)
    try {
      if (editingId !== null) {
        await updateOffer(editingId, payload)
        setNotice("Offre mise à jour. Elle a été soumise de nouveau à validation par l'administration.")
      } else {
        await createOffer(payload)
        setNotice("Offre publiée. Elle sera visible publiquement après validation par l'administration.")
      }
      setEditingId(null)
      setForm(EMPTY_FORM)
      setFieldErrors({})
      await loadOffers()
    } catch (err) {
      setError(err.message || (editingId !== null ? "Impossible de modifier l'offre." : "Impossible de publier l'offre."))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(offer) {
    const confirmed = window.confirm(
      `Supprimer définitivement l'offre « ${offer.titre} » ? Les candidatures associées seront également supprimées.`,
    )
    if (!confirmed) return

    setDeletingId(offer.id)
    setError('')
    setNotice('')
    try {
      await deleteOffer(offer.id)
      if (editingId === offer.id) {
        cancelEdit()
      }
      setOffers((prev) => prev.filter((item) => item.id !== offer.id))
      setNotice('Offre supprimée avec succès.')
    } catch (err) {
      setError(err.message || "Impossible de supprimer l'offre.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Mes offres de stage</h2>
          <p>Publiez, modifiez et supprimez uniquement les offres de votre entreprise.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadOffers} disabled={loading}>
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Offres affichées</span>
          <strong className="stat-value">{stats.total}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Validées</span>
          <strong className="stat-value">{stats.validees}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">En attente</span>
          <strong className="stat-value">{stats.enAttente}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Refusées</span>
          <strong className="stat-value">{stats.refusees}</strong>
        </div>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>{editingId !== null ? "Modifier l'offre" : 'Publier une nouvelle offre'}</h3>
            <p>
              {editingId !== null
                ? "Toute modification soumet de nouveau l'offre à validation par l'administration."
                : "Votre offre sera en attente jusqu'à validation par l'administration."}
            </p>
          </div>
          {editingId !== null ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={cancelEdit}>
              Annuler la modification
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="offer-titre">Titre</label>
              <input
                id="offer-titre"
                name="titre"
                type="text"
                value={form.titre}
                onChange={handleChange}
                maxLength={150}
                placeholder="Ex. Stage Développement Full-Stack"
                required
                aria-invalid={Boolean(fieldErrors.titre)}
              />
              {fieldErrors.titre ? <p className="field-error">{fieldErrors.titre}</p> : null}
            </div>
            <div className="form-group">
              <label htmlFor="offer-lieu">Lieu</label>
              <input
                id="offer-lieu"
                name="lieu"
                type="text"
                value={form.lieu}
                onChange={handleChange}
                maxLength={150}
                placeholder="Ex. Casablanca"
                required
                aria-invalid={Boolean(fieldErrors.lieu)}
              />
              {fieldErrors.lieu ? <p className="field-error">{fieldErrors.lieu}</p> : null}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="offer-description">Description</label>
            <textarea
              id="offer-description"
              name="description"
              rows={4}
              value={form.description}
              onChange={handleChange}
              maxLength={5000}
              placeholder="Décrivez les missions, compétences attendues et la durée du stage..."
              required
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description ? <p className="field-error">{fieldErrors.description}</p> : null}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Enregistrement...'
                : editingId !== null
                  ? 'Enregistrer les modifications'
                  : "Publier l'offre"}
            </button>
            {editingId !== null ? (
              <button type="button" className="btn btn-secondary" onClick={cancelEdit} disabled={submitting}>
                Annuler
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Liste de mes offres</h3>
            <p>Seules les offres rattachées à votre entreprise sont affichées.</p>
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 180 }}>
            <label htmlFor="filter-statut" className="sr-only">Filtrer par statut</label>
            <select
              id="filter-statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="en_attente">En attente</option>
              <option value="validee">Validée</option>
              <option value="refusee">Refusée</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement de vos offres...</div>
        ) : offers.length === 0 ? (
          <div className="empty-state">
            <p>Aucune offre trouvée pour votre entreprise.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Lieu</th>
                  <th>Date de dépôt</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => {
                  const isDeleting = deletingId === offer.id
                  return (
                    <tr key={offer.id}>
                      <td>
                        <Link to={`/offres/${offer.id}`} className="offer-link">
                          <strong>{offer.titre || '-'}</strong>
                        </Link>
                        {offer.description ? <div className="inline-note offer-description">{offer.description}</div> : null}
                      </td>
                      <td>{offer.lieu || '-'}</td>
                      <td>{formatDate(offer.date_depot)}</td>
                      <td>
                        <span className={statusBadge(offer.statut)}>{statusLabel(offer.statut)}</span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/offres/${offer.id}`} className="btn btn-sm btn-outline">
                            Voir
                          </Link>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => startEdit(offer)}
                            disabled={isDeleting}
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(offer)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? 'Suppression...' : 'Supprimer'}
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
      </section>
    </div>
  )
}

export default CompanyOffersPage
