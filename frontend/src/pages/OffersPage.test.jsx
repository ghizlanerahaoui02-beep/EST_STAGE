import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import OffersPage from './OffersPage.jsx'

const getOffersMock = vi.fn()
const createOfferMock = vi.fn()
let mockAuth = { user: null, ready: true }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('../services/offersService.js', () => ({
  getOffers: (...args) => getOffersMock(...args),
  createOffer: (...args) => createOfferMock(...args),
}))

const offers = [
  { id: 1, titre: 'Stage Web', entreprise: 'TechMaroc', lieu: 'Casa', date_depot: '2026-05-01', statut: 'validee', description: 'React/PHP' },
]

describe('OffersPage', () => {
  beforeEach(() => {
    getOffersMock.mockReset()
    createOfferMock.mockReset()
    getOffersMock.mockResolvedValue({ data: offers })
    mockAuth = { user: null, ready: true }
  })

  it('affiche la liste des offres avec un lien vers le détail', async () => {
    render(<MemoryRouter><OffersPage /></MemoryRouter>)
    expect(await screen.findByText('Stage Web')).toBeInTheDocument()
    expect(screen.getByText('TechMaroc')).toBeInTheDocument()

    const titleLink = screen.getByRole('link', { name: 'Stage Web' })
    expect(titleLink).toHaveAttribute('href', '/offres/1')
    expect(screen.getByRole('link', { name: /Voir l'offre/i })).toHaveAttribute('href', '/offres/1')
  })

  it('transmet les filtres recherche, lieu et entreprise à l’API', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><OffersPage /></MemoryRouter>)

    await screen.findByText('Stage Web')
    await user.type(screen.getByLabelText(/^Recherche$/i), 'Web')
    await user.type(screen.getByLabelText(/^Localisation$/i), 'Casa')
    await user.type(screen.getByLabelText(/^Entreprise$/i), 'TechMaroc')
    await user.click(screen.getByRole('button', { name: /^Rechercher$/i }))

    await waitFor(() => {
      expect(getOffersMock).toHaveBeenLastCalledWith({ q: 'Web', lieu: 'Casa', entreprise: 'TechMaroc' })
    })

    await user.click(screen.getByRole('button', { name: /Réinitialiser/i }))

    await waitFor(() => {
      expect(getOffersMock).toHaveBeenLastCalledWith({})
    })
    expect(screen.getByLabelText(/^Recherche$/i)).toHaveValue('')
    expect(screen.getByLabelText(/^Localisation$/i)).toHaveValue('')
    expect(screen.getByLabelText(/^Entreprise$/i)).toHaveValue('')
  })

  it("affiche 'Déjà postulé' pour un étudiant ayant déjà postulé à une offre", async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    getOffersMock.mockResolvedValue({ data: [{ ...offers[0], deja_postule: true }] })
    render(<MemoryRouter><OffersPage /></MemoryRouter>)

    expect(await screen.findByText('Déjà postulé')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Voir l'offre/i })).toHaveAttribute('href', '/offres/1')
  })

  it('affiche un état vide quand aucune offre ne correspond', async () => {
    getOffersMock.mockResolvedValue({ data: [] })
    render(<MemoryRouter><OffersPage /></MemoryRouter>)

    expect(await screen.findByText('Aucune offre trouvée.')).toBeInTheDocument()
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
