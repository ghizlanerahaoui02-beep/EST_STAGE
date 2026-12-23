import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OfferDetailPage from './OfferDetailPage.jsx'

const getOfferMock = vi.fn()
let mockAuth = { user: null, ready: true }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('../services/offersService.js', () => ({
  getOffer: (...args) => getOfferMock(...args),
}))

const offer = {
  id: 7,
  titre: 'Stage Développement Web',
  description: 'Développement d’une application web React/PHP.',
  lieu: 'Casablanca',
  date_depot: '2026-05-10',
  statut: 'validee',
  entreprise_id: 1,
  entreprise: 'TechMaroc',
  entreprise_adresse: 'Casablanca',
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/offres/7']}>
      <Routes>
        <Route path="/offres/:id" element={<OfferDetailPage />} />
        <Route path="/offres" element={<div>Liste des offres</div>} />
        <Route path="/login" element={<div>Page connexion</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('OfferDetailPage', () => {
  beforeEach(() => {
    getOfferMock.mockReset()
    getOfferMock.mockResolvedValue({ data: offer })
    mockAuth = { user: null, ready: true }
  })

  it("affiche toutes les informations de l'offre", async () => {
    renderDetail()

    expect(await screen.findByRole('heading', { name: 'Stage Développement Web' })).toBeInTheDocument()
    expect(getOfferMock).toHaveBeenCalledWith('7')
    expect(screen.getByText('TechMaroc')).toBeInTheDocument()
    expect(screen.getAllByText('Casablanca').length).toBeGreaterThan(0)
    expect(screen.getByText('Validée')).toBeInTheDocument()
    expect(screen.getByText('Développement d’une application web React/PHP.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Retour aux offres/i })).toHaveAttribute('href', '/offres')
  })

  it('invite un visiteur non connecté à se connecter', async () => {
    renderDetail()

    expect(await screen.findByText(/Connectez-vous pour postuler/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Se connecter/i })).toHaveAttribute('href', '/login')
  })

  it("affiche une erreur quand l'offre est introuvable", async () => {
    getOfferMock.mockRejectedValue(new Error('Offre introuvable.'))
    renderDetail()

    expect(await screen.findByText(/Offre introuvable/i)).toBeInTheDocument()
  })
})
