import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AdminDashboard from './AdminDashboard.jsx'

const getUsersMock = vi.fn()
const updateUserStatusMock = vi.fn()
const getOffersMock = vi.fn()
const updateOfferStatusMock = vi.fn()

vi.mock('../services/usersService.js', () => ({
  getUsers: (...args) => getUsersMock(...args),
  updateUserStatus: (...args) => updateUserStatusMock(...args),
}))

vi.mock('../services/offersService.js', () => ({
  getOffers: (...args) => getOffersMock(...args),
  updateOfferStatus: (...args) => updateOfferStatusMock(...args),
}))

describe('AdminDashboard', () => {
  beforeEach(() => {
    getUsersMock.mockReset()
    updateUserStatusMock.mockReset()
    getOffersMock.mockReset()
    updateOfferStatusMock.mockReset()

    getUsersMock.mockResolvedValue({
      data: [
        { id: 1, nom: 'Admin', prenom: 'EST', email: 'admin@est.ma', role: 'admin', statut: 'actif' },
        { id: 2, nom: 'El Amrani', prenom: 'Sara', email: 'sara@est.ma', role: 'etudiant', statut: 'actif' },
      ],
    })
    getOffersMock.mockResolvedValue({
      data: [
        { id: 10, titre: 'Stage Web', entreprise: 'TechMaroc', lieu: 'Casa', date_depot: '2026-05-01', statut: 'en_attente', description: 'Desc' },
      ],
    })
  })

  it('affiche les utilisateurs et les offres', async () => {
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>)
    expect(await screen.findByText('sara@est.ma')).toBeInTheDocument()
    expect(screen.getByText('Stage Web')).toBeInTheDocument()
  })

  it("permet de désactiver un utilisateur", async () => {
    updateUserStatusMock.mockResolvedValue({ data: { id: 2, statut: 'inactif' } })
    const user = userEvent.setup()
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>)

    const userRow = (await screen.findByText('sara@est.ma')).closest('tr')
    await user.click(within(userRow).getByRole('button', { name: /Désactiver/i }))

    await waitFor(() => {
      expect(updateUserStatusMock).toHaveBeenCalledWith(2, 'inactif')
    })
  })

  it("permet de valider une offre", async () => {
    updateOfferStatusMock.mockResolvedValue({ data: { id: 10, statut: 'validee' } })
    const user = userEvent.setup()
    render(<MemoryRouter><AdminDashboard /></MemoryRouter>)

    await screen.findByText('Stage Web')
    await user.click(screen.getByRole('button', { name: /^Valider$/i }))

    await waitFor(() => {
      expect(updateOfferStatusMock).toHaveBeenCalledWith(10, 'validee')
    })
  })
})
