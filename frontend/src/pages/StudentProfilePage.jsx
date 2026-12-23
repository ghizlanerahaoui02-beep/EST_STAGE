import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { getProfil, updateProfil } from '../services/etudiantsService.js'

const EMPTY_FORM = { nom: '', prenom: '', email: '', filiere: '', niveau: '' }

function formFromProfile(profile) {
  if (!profile) return EMPTY_FORM
  return {
    nom: profile.nom || '',
    prenom: profile.prenom || '',
    email: profile.email || '',
    filiere: profile.filiere || '',
    niveau: profile.niveau || '',
  }
}

function validateProfile(form) {
  const errors = {}
  const nom = form.nom.trim()
  const prenom = form.prenom.trim()
  const email = form.email.trim()
  const filiere = form.filiere.trim()
  const niveau = form.niveau.trim()

  if (!nom) {
    errors.nom = 'Le nom est requis.'
  } else if (nom.length > 100) {
    errors.nom = 'Le nom ne doit pas dépasser 100 caractères.'
  }

  if (!prenom) {
    errors.prenom = 'Le prénom est requis.'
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

  if (filiere.length > 100) {
    errors.filiere = 'La filière ne doit pas dépasser 100 caractères.'
  }

  if (niveau.length > 100) {
    errors.niveau = 'Le niveau ne doit pas dépasser 100 caractères.'
  }

  return errors
}

function StudentProfilePage() {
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
      const result = await getProfil()
      const data = result?.data || null
      setProfile(data)
      setForm(formFromProfile(data))
    } catch (err) {
      setError(err.message || 'Impossible de charger le profil.')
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
      const result = await updateProfil({
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim(),
        filiere: form.filiere.trim(),
        niveau: form.niveau.trim(),
      })
      const updated = result?.data || null
      if (updated) {
        setProfile(updated)
        setForm(formFromProfile(updated))
      }
      setNotice('Profil mis à jour avec succès.')
      if (typeof refreshUser === 'function') {
        await refreshUser()
      }
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le profil.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Mon profil</h2>
          <p>Consultez et mettez à jour vos informations personnelles et académiques.</p>
        </div>
      </div>

      {notice ? <div className="status-banner status-success">{notice}</div> : null}
      {error ? <div className="status-banner status-error">{error}</div> : null}

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Informations du profil</h3>
            <p>Votre adresse e-mail sert d&apos;identifiant de connexion.</p>
          </div>
        </div>

        {loading ? (
          <div className="loading-block">Chargement du profil...</div>
        ) : !profile ? (
          <div className="empty-state">
            <p>Impossible d&apos;afficher le profil.</p>
            <button type="button" className="btn btn-secondary" onClick={loadProfile}>
              Réessayer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="profile-prenom">Prénom</label>
                <input
                  id="profile-prenom"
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
                <label htmlFor="profile-nom">Nom</label>
                <input
                  id="profile-nom"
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
              <label htmlFor="profile-email">Adresse e-mail</label>
              <input
                id="profile-email"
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

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="profile-filiere">Filière</label>
                <input
                  id="profile-filiere"
                  name="filiere"
                  type="text"
                  placeholder="Ex. Génie Informatique"
                  value={form.filiere}
                  onChange={handleChange}
                  maxLength={100}
                  aria-invalid={Boolean(fieldErrors.filiere)}
                />
                {fieldErrors.filiere ? <p className="field-error">{fieldErrors.filiere}</p> : null}
              </div>
              <div className="form-group">
                <label htmlFor="profile-niveau">Niveau</label>
                <input
                  id="profile-niveau"
                  name="niveau"
                  type="text"
                  placeholder="Ex. DUT2, Licence Pro..."
                  value={form.niveau}
                  onChange={handleChange}
                  maxLength={100}
                  aria-invalid={Boolean(fieldErrors.niveau)}
                />
                {fieldErrors.niveau ? <p className="field-error">{fieldErrors.niveau}</p> : null}
              </div>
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

export default StudentProfilePage
