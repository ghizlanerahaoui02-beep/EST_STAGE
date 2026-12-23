import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OfferDetailPage from './OfferDetailPage.jsx'

const getOfferMock = vi.fn()
const createCandidatureMock = vi.fn()
let mockAuth = { user: null, ready: true }

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => mockAuth,
}))

vi.mock('../services/offersService.js', () => ({
  getOffer: (...args) => getOfferMock(...args),
}))

vi.mock('../services/candidaturesService.js', () => ({
  createCandidature: (...args) => createCandidatureMock(...args),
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
  deja_postule: false,
}

function renderDetail() {
  return render(
    <MemoryRouter initialEntries={['/offres/7']}>
      <Routes>
        <Route path="/offres/:id" element={<OfferDetailPage />} />
        <Route path="/offres" element={<div>Liste des offres</div>} />
        <Route path="/candidatures" element={<div>Mes candidatures</div>} />
        <Route path="/login" element={<div>Page connexion</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

function pdfFile(name = 'cv-sara.pdf') {
  return new File(['%PDF-1.4\n1 0 obj\n%%EOF\n'], name, { type: 'application/pdf' })
}

describe('OfferDetailPage', () => {
  beforeEach(() => {
    getOfferMock.mockReset()
    createCandidatureMock.mockReset()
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
    expect(screen.queryByLabelText(/CV/i)).not.toBeInTheDocument()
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

  it('permet à un étudiant de postuler avec un CV PDF', async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    createCandidatureMock.mockResolvedValue({ data: { id: 99, cv_fichier: 'uploads/cvs/abc.pdf' } })
    const user = userEvent.setup()
    const file = pdfFile()
    renderDetail()

    await screen.findByRole('heading', { name: 'Stage Développement Web' })
    await user.upload(screen.getByLabelText(/CV/i), file)
    expect(screen.getByText(/Fichier sélectionné : cv-sara.pdf/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Postuler$/i }))

    await waitFor(() => {
      expect(createCandidatureMock).toHaveBeenCalledTimes(1)
    })
    const formData = createCandidatureMock.mock.calls[0][0]
    expect(formData).toBeInstanceOf(FormData)
    expect(formData.get('offre_id')).toBe('7')
    expect(formData.get('cv').name).toBe('cv-sara.pdf')

    expect(await screen.findByText('Candidature envoyée avec succès.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Déjà postulé' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /^Postuler$/i })).not.toBeInTheDocument()
  })

  it('valide le CV côté client (fichier manquant, type, taille)', async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    const user = userEvent.setup()
    renderDetail()

    await screen.findByRole('heading', { name: 'Stage Développement Web' })
    const submit = screen.getByRole('button', { name: /^Postuler$/i })

    await user.click(submit)
    expect(await screen.findByText('Veuillez joindre votre CV au format PDF.')).toBeInTheDocument()

    const input = screen.getByLabelText(/CV/i)
    const txtFile = new File(['texte'], 'cv.txt', { type: 'text/plain' })
    fireEvent.change(input, { target: { files: [txtFile] } })
    await user.click(submit)
    expect(await screen.findByText('Le CV doit être un fichier PDF.')).toBeInTheDocument()

    const bigFile = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'cv.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [bigFile] } })
    await user.click(submit)
    expect(await screen.findByText('Le CV ne doit pas dépasser 2 Mo.')).toBeInTheDocument()

    expect(createCandidatureMock).not.toHaveBeenCalled()
  })

  it("désactive le bouton et affiche 'Déjà postulé' si l'étudiant a déjà postulé", async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    getOfferMock.mockResolvedValue({ data: { ...offer, deja_postule: true } })
    renderDetail()

    expect(await screen.findByText('Vous avez déjà postulé à cette offre.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Déjà postulé' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: /^Postuler$/i })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/CV/i)).not.toBeInTheDocument()
  })

  it('gère un refus 409 du serveur en affichant déjà postulé', async () => {
    mockAuth = { user: { id: 2, role: 'etudiant' }, ready: true }
    const conflict = new Error('Vous avez déjà postulé à cette offre.')
    conflict.status = 409
    createCandidatureMock.mockRejectedValue(conflict)
    const user = userEvent.setup()
    renderDetail()

    await screen.findByRole('heading', { name: 'Stage Développement Web' })
    await user.upload(screen.getByLabelText(/CV/i), pdfFile())
    await user.click(screen.getByRole('button', { name: /^Postuler$/i }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Déjà postulé' })).toBeDisabled()
    })
    expect(screen.getAllByText('Vous avez déjà postulé à cette offre.').length).toBeGreaterThan(0)
  })

  it('indique aux autres rôles que seuls les étudiants peuvent postuler', async () => {
    mockAuth = { user: { id: 4, role: 'entreprise' }, ready: true }
    renderDetail()

    expect(await screen.findByText(/Seuls les comptes étudiants peuvent déposer une candidature/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/CV/i)).not.toBeInTheDocument()
  })
})
