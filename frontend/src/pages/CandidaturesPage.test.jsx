import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CandidaturesPage from './CandidaturesPage.jsx'

const getCandidaturesMock = vi.fn()
const updateCandidatureStatusMock = vi.fn()

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => ({ user: { id: 4, role: 'entreprise' }, ready: true }),
}))

vi.mock('../services/candidaturesService.js', () => ({
  getCandidatures: (...args) => getCandidaturesMock(...args),
  updateCandidatureStatus: (...args) => updateCandidatureStatusMock(...args),
  getCandidatureCvUrl: (id, download) => `/api/candidatures/cv.php?id=${id}${download ? '&download=1' : ''}`,
}))

const candidatures = [
  {
    id: 5,
    offre_id: 1,
    offre_titre: 'Stage Dev Web',
    offre_lieu: 'Casablanca',
    entreprise: 'TechMaroc',
    etudiant_prenom: 'Sara',
    etudiant_nom: 'El Amrani',
    etudiant_email: 'sara@est.ma',
    etudiant_filiere: 'Génie Informatique',
    etudiant_niveau: 'DUT2',
    date_candidature: '2026-05-10',
    statut: 'en_attente',
    cv_fichier: 'uploads/cvs/abc.pdf',
  },
]

describe('CandidaturesPage', () => {
  beforeEach(() => {
    getCandidaturesMock.mockReset()
    updateCandidatureStatusMock.mockReset()
    getCandidaturesMock.mockResolvedValue({ data: candidatures })
  })

  it('affiche les informations du candidat et les liens de consultation/téléchargement du CV', async () => {
    render(<CandidaturesPage />)

    expect(await screen.findByText('Sara El Amrani')).toBeInTheDocument()
    expect(screen.getByText('sara@est.ma')).toBeInTheDocument()
    expect(screen.getByText(/Génie Informatique — DUT2/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^Consulter$/i })).toHaveAttribute('href', '/api/candidatures/cv.php?id=5')
    expect(screen.getByRole('link', { name: /^Télécharger$/i })).toHaveAttribute('href', '/api/candidatures/cv.php?id=5&download=1')
  })

  it('accepte une candidature et affiche la confirmation de notification', async () => {
    updateCandidatureStatusMock.mockResolvedValue({ data: { id: 5, statut: 'acceptee', notification_sent: true } })
    const user = userEvent.setup()
    render(<CandidaturesPage />)

    await screen.findByText('Sara El Amrani')
    await user.click(screen.getByRole('button', { name: /^Accepter$/i }))

    await waitFor(() => {
      expect(updateCandidatureStatusMock).toHaveBeenCalledWith(5, 'acceptee')
    })
    expect(await screen.findByText(/notifié automatiquement/i)).toBeInTheDocument()
  })
})
