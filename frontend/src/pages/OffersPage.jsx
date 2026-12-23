import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { createOffer, getOffers } from '../services/offersService.js'
import { createCandidature } from '../services/candidaturesService.js'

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

function OffersPage() {
  const { user } = useAuth()
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [applyingId, setApplyingId] = useState(null)

  const [titre, setTitre] = useState('')
  const [description, setDescription] = useState('')
  const [lieu, setLieu] = useState('')
  const [creating, setCreating] = useState(false)

  const canCreate = user?.role === 'entreprise'
  const canApply = user?.role === 'etudiant'

  const loadOffers = useCallback(async (q) => {
    setLoading(true)
    setError('')
    try {
      const result = await getOffers(q ? { q } : {})
      setOffers(Array.isArray(result?.data) ? result.data : [])
    } catch (err) {
      setError(err.message || 'Impossible de charger les offres.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOffers(query)
  }, [loadOffers, query])

  function handleSearchSubmit(e) {
    e.preventDefault()
    setQuery(search.trim())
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
      await loadOffers(query)
    } catch (err) {
      setError(err.message || "Impossible de publier l'offre.")
    } finally {
      setCreating(false)
    }
  }

  async function handleApply(offerId) {
    setError('')
    setNotice('')
    setApplyingId(offerId)
    try {
      await createCandidature({ offre_id: offerId })
      setNotice('Candidature envoyée avec succès.')
    } catch (err) {
      setError(err.message || "Impossible d'envoyer la candidature.")
    } finally {
      setApplyingId(null)
    }
  }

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
            <p>{user?.role === 'admin' ? 'Toutes les offres (tous statuts).' : 'Offres validées par l\'administration.'}</p>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Rechercher (titre, lieu, entreprise...)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 220, padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
          <button type="submit" className="btn btn-secondary">Rechercher</button>
          {query ? (
            <button type="button" className="btn btn-ghost" style={{ color: '#334155', borderColor: '#cbd5e1' }} onClick={() => { setSearch(''); setQuery('') }}>
              Effacer
            </button>
          ) : null}
        </form>

        {loading ? (
          <div className="loading-block">Chargement des offres...</div>
        ) : offers.length === 0 ? (
          <div className="empty-state">Aucune offre trouvée.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Titre</th>
                  <th>Entreprise</th>
                  <th>Lieu</th>
                  <th>Date</th>
                  <th>Statut</th>
                  {canApply ? <th>Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer.id}>
                    <td>
                      <strong>{offer.titre || '-'}</strong>
                      {offer.description ? <div className="inline-note">{offer.description}</div> : null}
                    </td>
                    <td>{offer.entreprise || '-'}</td>
                    <td>{offer.lieu || '-'}</td>
                    <td>{formatDate(offer.date_depot)}</td>
                    <td><span className={statusBadge(offer.statut)}>{statusLabel(offer.statut)}</span></td>
                    {canApply ? (
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => handleApply(offer.id)}
                          disabled={applyingId === offer.id || offer.statut !== 'validee'}
                        >
                          {applyingId === offer.id ? 'Envoi...' : 'Postuler'}
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default OffersPage
