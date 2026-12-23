import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StudentProfilePage from './StudentProfilePage.jsx'

const getProfilMock = vi.fn()
const updateProfilMock = vi.fn()
const refreshUserMock = vi.fn()
let mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true, refreshUser: refreshUserMock }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('../services/etudiantsService.js', () => ({
  getProfil: (...args) => getProfilMock(...args),
  updateProfil: (...args) => updateProfilMock(...args),
}))

const profile = {
  id: 1,
  utilisateur_id: 2,
  nom: 'El Amrani',
  prenom: 'Sara',
  email: 'sara@est.ma',
  filiere: 'Génie Informatique',
  niveau: 'DUT2',
  statut: 'actif',
}

describe('StudentProfilePage', () => {
  beforeEach(() => {
    getProfilMock.mockReset()
    updateProfilMock.mockReset()
    refreshUserMock.mockReset()
    getProfilMock.mockResolvedValue({ data: profile })
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true, refreshUser: refreshUserMock }
  })

  it('affiche et pré-remplit les informations du profil', async () => {
    render(<StudentProfilePage />)

    expect(await screen.findByLabelText(/^Prénom$/i)).toHaveValue('Sara')
    expect(screen.getByLabelText(/^Nom$/i)).toHaveValue('El Amrani')
    expect(screen.getByLabelText(/^Adresse e-mail$/i)).toHaveValue('sara@est.ma')
    expect(screen.getByLabelText(/^Filière$/i)).toHaveValue('Génie Informatique')
    expect(screen.getByLabelText(/^Niveau$/i)).toHaveValue('DUT2')
  })

  it('enregistre les modifications et affiche un message de succès', async () => {
    updateProfilMock.mockResolvedValue({
      data: { ...profile, filiere: 'Génie Logiciel', niveau: 'DUT3' },
    })
    const user = userEvent.setup()
    render(<StudentProfilePage />)

    const filiereInput = await screen.findByLabelText(/^Filière$/i)
    await user.clear(filiereInput)
    await user.type(filiereInput, 'Génie Logiciel')
    const niveauInput = screen.getByLabelText(/^Niveau$/i)
    await user.clear(niveauInput)
    await user.type(niveauInput, 'DUT3')
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }))

    await waitFor(() => {
      expect(updateProfilMock).toHaveBeenCalledWith({
        nom: 'El Amrani',
        prenom: 'Sara',
        email: 'sara@est.ma',
        filiere: 'Génie Logiciel',
        niveau: 'DUT3',
      })
    })
    expect(await screen.findByText('Profil mis à jour avec succès.')).toBeInTheDocument()
    expect(refreshUserMock).toHaveBeenCalled()
  })

  it('valide le formulaire côté client avant envoi', async () => {
    const user = userEvent.setup()
    render(<StudentProfilePage />)

    const emailInput = await screen.findByLabelText(/^Adresse e-mail$/i)
    await user.clear(emailInput)
    await user.type(emailInput, 'email-invalide')
    const prenomInput = screen.getByLabelText(/^Prénom$/i)
    await user.clear(prenomInput)
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }))

    expect(await screen.findByText("L'adresse e-mail est invalide.")).toBeInTheDocument()
    expect(screen.getByText('Le prénom est requis.')).toBeInTheDocument()
    expect(updateProfilMock).not.toHaveBeenCalled()
  })

  it("affiche l'erreur renvoyée par le serveur", async () => {
    updateProfilMock.mockRejectedValue(new Error('Cet e-mail est déjà utilisé.'))
    const user = userEvent.setup()
    render(<StudentProfilePage />)

    await screen.findByLabelText(/^Prénom$/i)
    await user.click(screen.getByRole('button', { name: /Enregistrer les modifications/i }))

    expect(await screen.findByText('Cet e-mail est déjà utilisé.')).toBeInTheDocument()
  })
})
