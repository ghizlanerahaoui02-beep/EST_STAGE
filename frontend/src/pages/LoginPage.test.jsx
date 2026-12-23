import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import LoginPage from './LoginPage.jsx'

const loginMock = vi.fn()
let mockAuth = { user: null, ready: true, login: loginMock, logout: vi.fn() }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<div>Dashboard admin</div>} />
        <Route path="/offres" element={<div>Page offres</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    loginMock.mockReset()
    mockAuth = { user: null, ready: true, login: loginMock, logout: vi.fn() }
  })

  it('connecte un admin et redirige vers /admin', async () => {
    loginMock.mockResolvedValue({ id: 1, role: 'admin', email: 'admin@est.ma' })
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/Adresse e-mail/i), 'admin@est.ma')
    await user.type(screen.getByLabelText(/Mot de passe/i), 'Password123!')
    await user.click(screen.getByRole('button', { name: /Se connecter/i }))

    expect(loginMock).toHaveBeenCalledWith({ email: 'admin@est.ma', password: 'Password123!' })
    expect(await screen.findByText('Dashboard admin')).toBeInTheDocument()
  })

  it('affiche une erreur quand la connexion échoue', async () => {
    loginMock.mockRejectedValue(new Error('Identifiants invalides.'))
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText(/Adresse e-mail/i), 'admin@est.ma')
    await user.type(screen.getByLabelText(/Mot de passe/i), 'mauvais')
    await user.click(screen.getByRole('button', { name: /Se connecter/i }))

    expect(await screen.findByText(/Identifiants invalides/i)).toBeInTheDocument()
  })
})
