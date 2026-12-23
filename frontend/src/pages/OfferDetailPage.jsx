import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { getOffer } from '../services/offersService.js'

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

function OfferDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [offer, setOffer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await getOffer(id)
        if (!cancelled) {
          setOffer(result?.data || null)
        }
      } catch (err) {
        if (!cancelled) {
          setOffer(null)
          setError(err.message || "Impossible de charger l'offre.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/offres" className="back-link">← Retour aux offres</Link>
          <h2>{offer?.titre || "Détail de l'offre"}</h2>
          {offer ? (
            <p>{offer.entreprise || 'Entreprise non renseignée'} — {offer.lieu || 'Lieu non renseigné'}</p>
          ) : null}
        </div>
      </div>

      {loading ? <div className="loading-block">Chargement de l&apos;offre...</div> : null}

      {!loading && error ? (
        <div className="status-banner status-error">
          {error}{' '}
          <Link to="/offres" className="offer-link">Retour à la liste des offres</Link>
        </div>
      ) : null}

      {!loading && offer ? (
        <>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Informations générales</h3>
                <p>Détails de l&apos;offre publiée par l&apos;entreprise.</p>
              </div>
              <span className={statusBadge(offer.statut)}>{statusLabel(offer.statut)}</span>
            </div>

            <dl className="detail-grid">
              <div className="detail-item">
                <dt>Entreprise</dt>
                <dd>{offer.entreprise || '-'}</dd>
              </div>
              <div className="detail-item">
                <dt>Adresse de l&apos;entreprise</dt>
                <dd>{offer.entreprise_adresse || '-'}</dd>
              </div>
              <div className="detail-item">
                <dt>Lieu du stage</dt>
                <dd>{offer.lieu || '-'}</dd>
              </div>
              <div className="detail-item">
                <dt>Date de dépôt</dt>
                <dd>{formatDate(offer.date_depot)}</dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Description de l&apos;offre</h3>
                <p>Missions, compétences attendues et informations complémentaires.</p>
              </div>
            </div>
            <p className="offer-description-full">{offer.description || 'Aucune description fournie.'}</p>
          </section>

          {!user ? (
            <div className="status-banner status-info">
              Connectez-vous pour postuler à cette offre.{' '}
              <Link
                to="/login"
                state={{ from: { pathname: `/offres/${offer.id}` } }}
                className="offer-link"
              >
                Se connecter
              </Link>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

export default OfferDetailPage
