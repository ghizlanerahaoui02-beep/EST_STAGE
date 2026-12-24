import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import StagesPage from './StagesPage.jsx'

const getStagesMock = vi.fn()
const updateStageMock = vi.fn()
const updateStageStatusMock = vi.fn()

vi.mock('../context/useAuth.js', () => ({
  useAuth: () => ({ user: { id: 4, role: 'entreprise' }, ready: true }),
}))

vi.mock('../services/stagesService.js', () => ({
  getStages: (...args) => getStagesMock(...args),
  updateStage: (...args) => updateStageMock(...args),
  updateStageStatus: (...args) => updateStageStatusMock(...args),
}))

vi.mock('../services/candidaturesService.js', () => ({
  getCandidatureCvUrl: (id, download) => `/api/candidatures/cv.php?id=${id}${download ? '&download=1' : ''}`,
}))

const stages = [
  {
    id: 7,
    candidature_id: 5,
    offre_titre: 'Stage Dev Web',
    offre_description: 'Mission React/PHP',
    offre_lieu: 'Casablanca',
    entreprise: 'TechMaroc',
    etudiant_prenom: 'Sara',
    etudiant_nom: 'El Amrani',
    etudiant_email: 'sara@est.ma',
    etudiant_filiere: 'GI',
    etudiant_niveau: 'DUT2',
    date_candidature: '2026-05-10',
    date_debut: '2026-06-01',
    date_fin: null,
    statut: 'en_cours',
    cv_fichier: 'uploads/cvs/abc.pdf',
  },
]

describe('StagesPage', () => {
  beforeEach(() => {
    getStagesMock.mockReset()
    updateStageMock.mockReset()
    updateStageStatusMock.mockReset()
    getStagesMock.mockResolvedValue({ data: stages })
  })

  it('affiche les détails du stage et permet de mettre à jour dates et statut', async () => {
    updateStageMock.mockResolvedValue({
      data: { ...stages[0], statut: 'termine', date_fin: '2026-08-31' },
    })
    const user = userEvent.setup()
    render(<StagesPage />)

    expect(await screen.findByText('Stage Dev Web')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Détails$/i }))
    expect(await screen.findByText('Mission React/PHP')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(/Statut du stage/i), 'termine')
    await user.type(screen.getByLabelText(/Date de fin/i), '2026-08-31')
    await user.click(screen.getByRole('button', { name: /Mettre à jour le suivi/i }))

    await waitFor(() => {
      expect(updateStageMock).toHaveBeenCalledWith(7, {
        statut: 'termine',
        date_debut: '2026-06-01',
        date_fin: '2026-08-31',
      })
    })
    expect(await screen.findByText('Suivi du stage enregistré avec succès.')).toBeInTheDocument()
  })
})
