function AuthShell({ children }) {
  return (
    <div className="auth">
      <section className="auth-brand">
        <img src="/logo-estn.png" alt="Logo EST Nador" />
        <h2>Votre stage commence ici</h2>
        <p>École Supérieure de Technologie de Nador : offres, candidatures et suivi au même endroit.</p>
      </section>
      <main className="auth-form">
        <div className="login-card">{children}</div>
      </main>
    </div>
  )
}

export default AuthShell
