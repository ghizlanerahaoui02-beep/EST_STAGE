import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { createOffer, getOffers } from '../services/offersService.js'

const EMPTY_FILTERS = { q: '', lieu: '', entreprise: '' }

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

function buildFilters(filters) {
  const next = {}
  const q = filters.q.trim()
  const lieu = filters.lieu.trim()
  const entreprise = filters.entreprise.trim()
  if (q) next.q = q
  if (lieu) next.lieu = lieu
  if (entreprise) next.entreprise = entreprise
  return next
}

function sameFilters(a, b) {
  return ['q', 'lieu', 'entreprise'].every((key) => (a[key] || '') === (b[key] || ''))
}

function OffersPage() {
  const { user } = useAuth()
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState({})

  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [lieu, setLieu] = useState('')
  const [creating, setCreating] = useState(false)

  const canCreate = user?.role === 'entreprise'

  const loadOffers = useCallback(async (params) => {
    setLoading(true)
    setError('')
    try {
      const result = await getOffers(params)
      setOffers(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les offres.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Filtrage automatique et progressif dès que l'utilisateur modifie un critère.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = buildFilters(filters)
      setAppliedFilters((prev) => (sameFilters(prev, next) ? prev : next))
    }, 350)
    return () => clearTimeout(timer)
  }, [filters])

  useEffect(() => {
    loadOffers(appliedFilters)
  }, [loadOffers, appliedFilters])

  function handleFilterChange(e) {
    const { name, value } = e.target
    setFilters((prev) => ({ ...prev, [name]: value }))
  }

  function handleSearchSubmit(e) {
    e.preventDefault()
    setAppliedFilters(buildFilters(filters))
  }

  function handleResetFilters() {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters({})
  }

  async function handleCreateOffer(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setCreating(true)
    try {
      await createOffer({ titre, description, lieu })
      setTitre('')
      setDescription('')
      setLieu('')
      setNotice("Offre déposée. Elle sera visible après validation par l'administrateur.")
      await loadOffers(appliedFilters)
    } catch (err) {
      setError(err.message || "Impossible de publier l'offre.")
    } finally {
      setCreating(false)
    }
  }

  const hasActiveFilters = Boolean(appliedFilters.q || appliedFilters.lieu || appliedFilters.entreprise)
  const hasFilterInput = Boolean(filters.q.trim() || filters.lieu.trim() || filters.entreprise.trim())
  const offerCountLabel = `${offers.length} offre${offers.length > 1 ? 's' : ''} trouvée${offers.length > 1 ? 's' : ''}`

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Offres de stage</h2>
          <p>Consultez les offres disponibles et postulez selon votre profil.</p>
        </div>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      {canCreate ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Publier une offre</h3>
              <p>Déposez une offre de stage. Elle sera soumise à validation.</p>
            </div>
          </div>
          <form onSubmit={handleCreateOffer}>
            <div className="form-group">
              <label htmlFor="titre">Titre</label>
              <input id="titre" value={titre} onChange={(e) => setTitre(e.target.value)} required maxLength={150} />
            </div>
            <div className="form-group">
              <label htmlFor="lieu">Lieu</label>
              <input id="lieu" value={lieu} onChange={(e) => setLieu(e.target.value)} required maxLength={150} />
            </div>
            <div className="form-group">
              <label htmlFor="description">Description</label>
              <input id="description" value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={2000} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Publication...' : "Publier l'offre"}
            </button>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Offres disponibles</h3>
            <p>{user?.role === 'admin' ? 'Toutes les offres (tous statuts).' : "Offres validées par l'administration."}</p>
          </div>
        </div>

        <form className="filters-form" onSubmit={handleSearchSubmit}>
          <div className="form-group">
            <label htmlFor="filter-q">Recherche</label>
            <input
              id="filter-q"
              name="q"
              type="text"
              placeholder="Titre, description, entreprise..."
              value={filters.q}
              onChange={handleFilterChange}
              maxLength={100}
            />
          </div>
          <div className="form-group">
            <label htmlFor="filter-lieu">Localisation</label>
            <input
              id="filter-lieu"
              name="lieu"
              type="text"
              placeholder="Ex. Casablanca"
              value={filters.lieu}
              onChange={handleFilterChange}
              maxLength={150}
            />
          </div>
          <div className="form-group">
            <label htmlFor="filter-entreprise">Entreprise</label>
            <input
              id="filter-entreprise"
              name="entreprise"
              type="text"
              placeholder="Ex. TechMaroc"
              value={filters.entreprise}
              onChange={handleFilterChange}
              maxLength={150}
            />
          </div>
          <div className="filters-actions">
            <button type="submit" className="btn btn-secondary">Rechercher</button>
            {hasActiveFilters || hasFilterInput ? (
              <button type="button" className="btn btn-outline" onClick={handleResetFilters}>
                Réinitialiser
              </button>
            ) : null}
          </div>
        </form>

        {loading ? (
          <div className="loading-block">Chargement des offres...</div>
        ) : offers.length === 0 ? (
          <div className="empty-state">
            <p>Aucune offre trouvée.</p>
            {hasActiveFilters ? (
              <p className="inline-note">Essayez d&apos;élargir vos critères de recherche.</p>
            ) : null}
          </div>
        ) : (
          <>
            <p className="inline-note results-count">{offerCountLabel}</p>
            <div className="table-wrap offer-cards">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Titre</th>
                    <th>Entreprise</th>
                    <th>Lieu</th>
                    <th>Date de dépôt</th>
                    <th>Statut</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((offer) => (
                    <tr key={offer.id}>
                      <td>
                        <Link to={`/offres/${offer.id}`} className="offer-link">
                          <strong>{offer.titre || '-'}</strong>
                        </Link>
                        {offer.description ? <div className="inline-note offer-description">{offer.description}</div> : null}
                      </td>
                      <td>{offer.entreprise || '-'}</td>
                      <td>{offer.lieu || '-'}</td>
                      <td>{formatDate(offer.date_depot)}</td>
                      <td><span className={statusBadge(offer.statut)}>{statusLabel(offer.statut)}</span></td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/offres/${offer.id}`} className="btn btn-sm btn-primary">
                            Voir l&apos;offre
                          </Link>
                          {user?.role === 'etudiant' && offer.deja_postule ? (
                            <span className="badge badge-success">Déjà postulé</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default OffersPage
