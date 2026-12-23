import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import OffersPage from './OffersPage.jsx'

const getOffersMock = vi.fn()
const createOfferMock = vi.fn()
const createCandidatureMock = vi.fn()
let mockAuth = { user: null, ready: true }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('../services/offersService.js', () => ({
  getOffers: (...args) => getOffersMock(...args),
  createOffer: (...args) => createOfferMock(...args),
}))

vi.mock('../services/candidaturesService.js', () => ({
  createCandidature: (...args) => createCandidatureMock(...args),
}))

const offers = [
  { id: 1, titre: 'Stage Web', entreprise: 'TechMaroc', lieu: 'Casa', date_depot: '2026-05-01', statut: 'validee', description: 'React/PHP' },
]

describe('OffersPage', () => {
  beforeEach(() => {
    getOffersMock.mockReset()
    createOfferMock.mockReset()
    createCandidatureMock.mockReset()
    getOffersMock.mockResolvedValue({ data: offers })
    mockAuth = { user: null, ready: true }
  })

  it('affiche la liste des offres', async () => {
    render(<MemoryRouter><OffersPage /></MemoryRouter>)
    expect(await screen.findByText('Stage Web')).toBeInTheDocument()
    expect(screen.getByText('TechMaroc')).toBeInTheDocument()
  })

  it("permet à un étudiant de postuler", async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    createCandidatureMock.mockResolvedValue({ data: { id: 99 } })
    const user = userEvent.setup()
    render(<MemoryRouter><OffersPage /></MemoryRouter>)

    await screen.findByText('Stage Web')
    await user.click(screen.getByRole('button', { name: /Postuler/i }))

    await waitFor(() => {
      expect(createCandidatureMock).toHaveBeenCalledWith({ offre_id: 1 })
    })
    expect(await screen.findByText(/Candidature envoyée/i)).toBeInTheDocument()
  })

  it("permet à une entreprise de publier une offre", async () => {
    mockAuth = { user: { id: 4, role: 'entreprise' }, ready: true }
    createOfferMock.mockResolvedValue({ data: { id: 2 } })
    const user = userEvent.setup()
    render(<MemoryRouter><OffersPage /></MemoryRouter>)

    await screen.findByText('Stage Web')
    await user.type(screen.getByLabelText(/^Titre$/i), 'Stage Réseau')
    await user.type(screen.getByLabelText(/^Lieu$/i), 'Rabat')
    await user.type(screen.getByLabelText(/^Description$/i), 'Supervision réseau')
    await user.click(screen.getByRole('button', { name: /Publier l'offre/i }))

    await waitFor(() => {
      expect(createOfferMock).toHaveBeenCalledWith({
        titre: 'Stage Réseau',
        lieu: 'Rabat',
        description: 'Supervision réseau',
      })
    })
  })
})
