import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import CompanyOffersPage from './CompanyOffersPage.jsx'

const getMyOffersMock = vi.fn()
const createOfferMock = vi.fn()
const updateOfferMock = vi.fn()
const deleteOfferMock = vi.fn()

vi.mock('../services/offersService.js', () => ({
  getMyOffers: (...args) => getMyOffersMock(...args),
  createOffer: (...args) => createOfferMock(...args),
  updateOffer: (...args) => updateOfferMock(...args),
  deleteOffer: (...args) => deleteOfferMock(...args),
}))

const sampleOffers = [
  { id: 10, titre: 'Stage React', lieu: 'Casablanca', description: 'Frontend React', date_depot: '2026-05-01', statut: 'validee' },
]

describe('CompanyOffersPage', () => {
  beforeEach(() => {
    getMyOffersMock.mockReset()
    createOfferMock.mockReset()
    updateOfferMock.mockReset()
    deleteOfferMock.mockReset()
    getMyOffersMock.mockResolvedValue({ data: sampleOffers })
  })

  it('affiche les offres de l’entreprise et permet la modification', async () => {
    updateOfferMock.mockResolvedValue({ data: { ...sampleOffers[0], titre: 'Stage React Senior', statut: 'en_attente' } })
    const user = userEvent.setup()
    render(<MemoryRouter><CompanyOffersPage /></MemoryRouter>)

    expect(await screen.findByText('Stage React')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Modifier$/i }))

    const titreInput = screen.getByLabelText(/^Titre$/i)
    await user.clear(titreInput)
    await user.type(titreInput, 'Stage React Senior')
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }))

    await waitFor(() => {
      expect(updateOfferMock).toHaveBeenCalledWith(10, {
        titre: 'Stage React Senior',
        lieu: 'Casablanca',
        description: 'Frontend React',
      })
    })
  })

  it('permet de supprimer une offre après confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    deleteOfferMock.mockResolvedValue({ data: { id: 10, deleted: true } })
    const user = userEvent.setup()
    render(<MemoryRouter><CompanyOffersPage /></MemoryRouter>)

    await screen.findByText('Stage React')
    await user.click(screen.getByRole('button', { name: /^Supprimer$/i }))

    await waitFor(() => {
      expect(deleteOfferMock).toHaveBeenCalledWith(10)
    })
    expect(await screen.findByText('Offre supprimée avec succès.')).toBeInTheDocument()
  })
})
