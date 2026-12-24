import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CompanyProfilePage from './CompanyProfilePage.jsx'

const getProfilMock = vi.fn()
const updateProfilMock = vi.fn()
const refreshUserMock = vi.fn()

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => ({ user: { id: 4, role: 'entreprise' }, ready: true, refreshUser: refreshUserMock }),
}))

vi.mock('../services/entreprisesService.js', () => ({
  getEntrepriseProfil: (...args) => getProfilMock(...args),
  updateEntrepriseProfil: (...args) => updateProfilMock(...args),
}))

const profile = {
  id: 1,
  utilisateur_id: 4,
  nom: 'RH',
  prenom: 'TechMaroc',
  email: 'contact@techmaroc.ma',
  nom_entreprise: 'TechMaroc',
  adresse: 'Casablanca',
  statut: 'actif',
  created_at: '2026-05-01 10:00:00',
}

describe('CompanyProfilePage', () => {
  beforeEach(() => {
    getProfilMock.mockReset()
    updateProfilMock.mockReset()
    refreshUserMock.mockReset()
    getProfilMock.mockResolvedValue({ data: profile })
  })

  it('affiche et pré-remplit le profil entreprise', async () => {
    render(<CompanyProfilePage />)
    expect(await screen.findByLabelText(/Nom de l'entreprise/i)).toHaveValue('TechMaroc')
    expect(screen.getByLabelText(/^Adresse$/i)).toHaveValue('Casablanca')
    expect(screen.getByLabelText(/^Adresse e-mail$/i)).toHaveValue('contact@techmaroc.ma')
  })

  it('met à jour le profil entreprise avec succès', async () => {
    updateProfilMock.mockResolvedValue({
      data: { ...profile, nom_entreprise: 'TechMaroc SA', adresse: 'Technopark' },
    })
    const user = userEvent.setup()
    render(<CompanyProfilePage />)

    const companyInput = await screen.findByLabelText(/Nom de l'entreprise/i)
    await user.clear(companyInput)
    await user.type(companyInput, 'TechMaroc SA')
    const addressInput = screen.getByLabelText(/^Adresse$/i)
    await user.clear(addressInput)
    await user.type(addressInput, 'Technopark')
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }))

    await waitFor(() => {
      expect(updateProfilMock).toHaveBeenCalledWith({
        nom: 'RH',
        prenom: 'TechMaroc',
        email: 'contact@techmaroc.ma',
        nom_entreprise: 'TechMaroc SA',
        adresse: 'Technopark',
      })
    })
    expect(await screen.findByText('Profil entreprise mis à jour avec succès.')).toBeInTheDocument()
    expect(refreshUserMock).toHaveBeenCalled()
  })
})
