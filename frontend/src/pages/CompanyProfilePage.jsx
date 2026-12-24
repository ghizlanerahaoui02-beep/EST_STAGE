import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { getEntrepriseProfil, updateEntrepriseProfil } from '../services/entreprisesService.js'

const EMPTY_FORM = {
  nom: '',
  prenom: '',
  email: '',
  nom_entreprise: '',
  adresse: '',
}

function formFromProfile(profile) {
  if (!profile) return EMPTY_FORM
  return {
    nom: profile.nom || '',
    prenom: profile.prenom || '',
    email: profile.email || '',
    nom_entreprise: profile.nom_entreprise || '',
    adresse: profile.adresse || '',
  }
}

function validateProfile(form) {
  const errors = {}
  const nom = form.nom.trim()
  const prenom = form.prenom.trim()
  const email = form.email.trim()
  const nomEntreprise = form.nom_entreprise.trim()
  const adresse = form.adresse.trim()

  if (!nom) {
    errors.nom = 'Le nom du contact est requis.'
  } else if (nom.length > 100) {
    errors.nom = 'Le nom ne doit pas dépasser 100 caractères.'
  }

  if (!prenom) {
    errors.prenom = 'Le prénom du contact est requis.'
  } else if (prenom.length > 100) {
    errors.prenom = 'Le prénom ne doit pas dépasser 100 caractères.'
  }

  if (!email) {
    errors.email = "L'adresse e-mail est requise."
  } else if (email.length > 190) {
    errors.email = "L'adresse e-mail ne doit pas dépasser 190 caractères."
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "L'adresse e-mail est invalide."
  }

  if (!nomEntreprise) {
    errors.nom_entreprise = "Le nom de l'entreprise est requis."
  } else if (nomEntreprise.length > 150) {
    errors.nom_entreprise = "Le nom de l'entreprise ne doit pas dépasser 150 caractères."
  }

  if (adresse.length > 255) {
    errors.adresse = "L'adresse ne doit pas dépasser 255 caractères."
  }

  return errors
}

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-FR')
}

function CompanyProfilePage() {
  const { refreshUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getEntrepriseProfil()
      const data = result?.data || null
      setProfile(data)
      setForm(formFromProfile(data))
    } catch (err) {
      setError(err.message || 'Impossible de charger le profil entreprise.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function handleCancel() {
    setForm(formFromProfile(profile))
    setFieldErrors({})
    setError('')
    setNotice('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    const errors = validateProfile(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setError('Veuillez corriger les erreurs du formulaire.')
      return
    }

    setSaving(true)
    try {
      const result = await updateEntrepriseProfil({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        nom_entreprise: form.nom_entreprise.trim(),
        adresse: form.adresse.trim(),
      })
      const updated = result?.data || null
      if (updated) {
        setProfile(updated)
        setForm(formFromProfile(updated))
      }
      setNotice('Profil entreprise mis à jour avec succès.')
      if (typeof refreshUser === 'function') {
        await refreshUser()
      }
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le profil entreprise.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Profil de l&apos;entreprise</h2>
          <p>Consultez et mettez à jour les informations de votre entreprise et de votre contact.</p>
        </div>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      {!loading && profile ? (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Aperçu du compte</h3>
              <p>Identifiants principaux enregistrés dans la plateforme.</p>
            </div>
            <span className={profile.statut === 'actif' ? 'badge badge-success' : 'badge badge-danger'}>
              {profile.statut === 'actif' ? 'Actif' : 'Inactif'}
            </span>
          </div>
          <dl className="detail-grid">
            <div className="detail-item">
              <dt>Entreprise</dt>
              <dd>{profile.nom_entreprise || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Adresse</dt>
              <dd>{profile.adresse || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Contact</dt>
              <dd>{`${profile.prenom || ''} ${profile.nom || ''}`.trim() || '-'}</dd>
            </div>
            <div className="detail-item">
              <dt>Inscrite le</dt>
              <dd>{formatDate(profile.created_at)}</dd>
            </div>
          </dl>
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Modifier les informations</h3>
            <p>Votre adresse e-mail sert d&apos;identifiant de connexion.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement du profil...</div>
        ) : !profile ? (
          <div className="empty-state">
            <p>Impossible d&apos;afficher le profil entreprise.</p>
            <button type="button" className="btn btn-secondary" onClick={loadProfile}>
              Réessayer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="company-nom">Nom de l&apos;entreprise</label>
                <input
                  id="company-nom"
                  name="nom_entreprise"
                  type="text"
                  value={form.nom_entreprise}
                  onChange={handleChange}
                  maxLength={150}
                  required
                  aria-invalid={Boolean(fieldErrors.nom_entreprise)}
                />
                {fieldErrors.nom_entreprise ? <p className="field-error">{fieldErrors.nom_entreprise}</p> : null}
              </div>
              <div className="form-group">
                <label htmlFor="company-adresse">Adresse</label>
                <input
                  id="company-adresse"
                  name="adresse"
                  type="text"
                  placeholder="Ex. Boulevard Zerktouni, Casablanca"
                  value={form.adresse}
                  onChange={handleChange}
                  maxLength={255}
                  aria-invalid={Boolean(fieldErrors.adresse)}
                />
                {fieldErrors.adresse ? <p className="field-error">{fieldErrors.adresse}</p> : null}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="contact-prenom">Prénom du contact</label>
                <input
                  id="contact-prenom"
                  name="prenom"
                  type="text"
                  autoComplete="given-name"
                  value={form.prenom}
                  onChange={handleChange}
                  maxLength={100}
                  required
                  aria-invalid={Boolean(fieldErrors.prenom)}
                />
                {fieldErrors.prenom ? <p className="field-error">{fieldErrors.prenom}</p> : null}
              </div>
              <div className="form-group">
                <label htmlFor="contact-nom">Nom du contact</label>
                <input
                  id="contact-nom"
                  name="nom"
                  type="text"
                  autoComplete="family-name"
                  value={form.nom}
                  onChange={handleChange}
                  maxLength={100}
                  required
                  aria-invalid={Boolean(fieldErrors.nom)}
                />
                {fieldErrors.nom ? <p className="field-error">{fieldErrors.nom}</p> : null}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="contact-email">Adresse e-mail</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                maxLength={190}
                required
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
                Annuler
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

export default CompanyProfilePage
