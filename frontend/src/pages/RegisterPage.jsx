import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../services/apiClient.js'
import { useAuth } from '../context/useAuth.js'
import AuthShell from '../components/AuthShell.jsx'

const FIELDS = {
  common: [['prenom', 'Prénom'], ['nom', 'Nom'], ['email', 'Adresse e-mail', 'email'], ['password', 'Mot de passe (8 caractères min.)', 'password']],
  etudiant: [['filiere', 'Filière'], ['niveau', 'Niveau']],
  entreprise: [['nom_entreprise', 'Nom de l’entreprise'], ['adresse', 'Adresse']],
}
const REQUIRED = ['prenom', 'nom', 'email', 'password', 'nom_entreprise']

function RegisterPage() {
  const [role, setRole] = useState('etudiant')
  const [form, setForm] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/auth/register.php', { ...form, role })
      await login({ email: form.email, password: form.password })
      navigate('/offres', { replace: true })
    } catch (err) {
      setError(err.message || 'Inscription impossible.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <h1>Créer un compte</h1>
      {error ? <div className="status-banner status-error" role="alert">{error}</div> : null}
      <div className="role-switch" role="group" aria-label="Type de compte">
        {[['etudiant', 'Étudiant'], ['entreprise', 'Entreprise']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="auth-grid">
        {[...FIELDS.common, ...FIELDS[role]].map(([name, label, type = 'text']) => (
          <div className={`form-group${type === 'text' ? '' : ' wide'}`} key={name}>
            <label htmlFor={name}>{label}</label>
            <input
              id={name}
              type={type}
              value={form[name] || ''}
              onChange={(e) => setForm({ ...form, [name]: e.target.value })}
              minLength={name === 'password' ? 8 : undefined}
              required={REQUIRED.includes(name)}
            />
          </div>
        ))}
        <button type="submit" className="btn btn-primary wide" disabled={loading}>
          {loading ? 'Création...' : 'Créer mon compte'}
        </button>
      </form>
      <p className="auth-switch">Déjà inscrit ? <Link to="/login">Se connecter</Link></p>
    </AuthShell>
  )
}

export default RegisterPage
