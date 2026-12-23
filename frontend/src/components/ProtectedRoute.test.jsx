import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute.jsx'

let mockAuth = { user: null, ready: true }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

function renderWithRouter(initialPath = '/admin') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Page login</div>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <div>Contenu admin</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockAuth = { user: null, ready: true }
  })

  it('redirige vers la connexion quand utilisateur non authentifié', () => {
    renderWithRouter()
    expect(screen.getByText('Page login')).toBeInTheDocument()
  })

  it("refuse l'accès quand le rôle ne correspond pas", () => {
    mockAuth = { user: { id: 2, role: 'etudiant', email: 'sara@est.ma' }, ready: true }
    renderWithRouter()
    expect(screen.getByText(/Accès refusé/i)).toBeInTheDocument()
    expect(screen.queryByText('Contenu admin')).not.toBeInTheDocument()
  })

  it("affiche le contenu quand le rôle est autorisé", () => {
    mockAuth = { user: { id: 1, role: 'admin', email: 'admin@est.ma' }, ready: true }
    renderWithRouter()
    expect(screen.getByText('Contenu admin')).toBeInTheDocument()
  })
})
