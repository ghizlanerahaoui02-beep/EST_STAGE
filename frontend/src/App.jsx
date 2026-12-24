import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import AppLayout from './components/AppLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import LoginPage from './pages/LoginPage.jsx'
import OffersPage from './pages/OffersPage.jsx'
import OfferDetailPage from './pages/OfferDetailPage.jsx'
import StudentProfilePage from './pages/StudentProfilePage.jsx'
import CompanyProfilePage from './pages/CompanyProfilePage.jsx'
import CompanyOffersPage from './pages/CompanyOffersPage.jsx'
import CandidaturesPage from './pages/CandidaturesPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import StagesPage from './pages/StagesPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import './App.css'
import './theme.css'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/inscription" element={<RegisterPage />} />
        <Route
          path="/*"
          element={
            <AppLayout>
              <Routes>
                <Route path="/" element={<Navigate to="/offres" replace />} />
                <Route path="/offres" element={<OffersPage />} />
                <Route path="/offres/:id" element={<OfferDetailPage />} />
                <Route
                  path="/profil"
                  element={
                    <ProtectedRoute roles={['etudiant']}>
                      <StudentProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/entreprise/profil"
                  element={
                    <ProtectedRoute roles={['entreprise']}>
                      <CompanyProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/entreprise/offres"
                  element={
                    <ProtectedRoute roles={['entreprise']}>
                      <CompanyOffersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/candidatures"
                  element={
                    <ProtectedRoute roles={['admin', 'etudiant', 'entreprise']}>
                      <CandidaturesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute roles={['admin', 'etudiant', 'entreprise']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/stages"
                  element={
                    <ProtectedRoute roles={['admin', 'etudiant', 'entreprise']}>
                      <StagesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/offres" replace />} />
              </Routes>
            </AppLayout>
          }
        />
      </Routes>
    </AuthProvider>
  )
}

export default App
