import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { getOffer } from '../services/offersService.js'
import { createCandidature } from '../services/candidaturesService.js'

const MAX_CV_SIZE = 2 * 1024 * 1024 // 2 Mo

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

function validateCvFile(file) {
  if (!file) {
    return 'Veuillez joindre votre CV au format PDF.'
  }
  const isPdfName = file.name.toLowerCase().endsWith('.pdf')
  const isPdfType = !file.type || file.type === 'application/pdf'
  if (!isPdfName || !isPdfType) {
    return 'Le CV doit être un fichier PDF.'
  }
  if (file.size === 0) {
    return 'Le fichier CV est vide.'
  }
  if (file.size > MAX_CV_SIZE) {
    return 'Le CV ne doit pas dépasser 2 Mo.'
  }
  return ''
}

function OfferDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [offer, setOffer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [cvFile, setCvFile] = useState(null)
  const [applied, setApplied] = useState(false)
  const [applying, setApplying] = useState(false)
  const [applyError, setApplyError] = useState('')
  const [success, setSuccess] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await getOffer(id)
        if (!cancelled) {
          const data = result?.data || null
          setOffer(data)
          setApplied(Boolean(data?.deja_postule))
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

  function handleCvChange(e) {
    const file = e.target.files?.[0] || null
    setCvFile(file)
    setApplyError('')
  }

  async function handleApply(e) {
    e.preventDefault()
    setApplyError('')
    setSuccess('')

    const validationError = validateCvFile(cvFile)
    if (validationError) {
      setApplyError(validationError)
      return
    }

    setApplying(true)
    try {
      const formData = new FormData()
      formData.append('offre_id', String(offer.id))
      formData.append('cv', cvFile)
      await createCandidature(formData)

      setApplied(true)
      setSuccess('Candidature envoyée avec succès.')
      setCvFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      if (err?.status === 409) {
        setApplied(true)
        setApplyError(err.message || 'Vous avez déjà postulé à cette offre.')
      } else {
        setApplyError(err.message || "Impossible d'envoyer la candidature.")
      }
    } finally {
      setApplying(false)
    }
  }

  const isStudent = user?.role === 'etudiant'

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

          {isStudent ? (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h3>Candidature</h3>
                  <p>Déposez votre CV au format PDF pour postuler à cette offre.</p>
                </div>
              </div>

              {success ? <div className="status-banner status-success">{success}</div> : null}
              {applyError ? <div className="status-banner status-error">{applyError}</div> : null}

              {applied ? (
                <div className="apply-done">
                  <div className="status-banner status-info">
                    Vous avez déjà postulé à cette offre.
                  </div>
                  <button type="button" className="btn btn-primary" disabled>
                    Déjà postulé
                  </button>
                  <Link to="/candidatures" className="btn btn-secondary">
                    Voir mes candidatures
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleApply} noValidate>
                  <div className="form-group">
                    <label htmlFor="cv">CV (PDF uniquement, 2 Mo maximum)</label>
                    <input
                      ref={fileInputRef}
                      id="cv"
                      name="cv"
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleCvChange}
                      required
                    />
                    <p className="inline-note">
                      {cvFile
                        ? `Fichier sélectionné : ${cvFile.name}`
                        : 'Formats acceptés : .pdf — taille maximale : 2 Mo.'}
                    </p>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={applying}>
                    {applying ? 'Envoi en cours...' : 'Postuler'}
                  </button>
                </form>
              )}
            </section>
          ) : user ? (
            <div className="status-banner status-info">
              Seuls les comptes étudiants peuvent déposer une candidature.
            </div>
          ) : (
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
          )}
        </>
      ) : null}
    </div>
  )
}

export default OfferDetailPage
