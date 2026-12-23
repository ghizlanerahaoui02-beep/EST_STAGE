import { Link } from 'react-router-dom'
function AuthShell({ children }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <img src="/logo-estn.png" alt="Logo EST Nador" />
        <h2>Votre stage commence ici</h2>
        <p>École Supérieure de Technologie de Nador : offres, candidatures et suivi au même endroit.</p>
        <ul>
          <li>Offres validées par l’administration</li>
          <li>Candidature avec CV en quelques clics</li>
          <li>Suivi clair de chaque réponse</li>
        </ul>
      </section>
      <main className="auth-form">
        <div className="login-card">
  {children}
  <p className="auth-switch">
    <Link to="/offres">Voir les offres sans compte</Link>
  </p>
</div>
      </main>
    </div>
  )
}

export default AuthShell
