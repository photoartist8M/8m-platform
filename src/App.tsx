import ProfilePage from './pages/ProfilePage'
import ProfileEditPage from './pages/ProfileEditPage'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

// Pages
import TopPage from './pages/TopPage'
import CountrySelectPage from './pages/CountrySelectPage'
import CategorySelectPage from './pages/CategorySelectPage'
import ExhibitionListPage from './pages/ExhibitionListPage'
import ExhibitionDetailPage from './pages/ExhibitionDetailPage'
import BoothPage from './pages/BoothPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import CreateExhibitionPage from './pages/CreateExhibitionPage'
import PlansPage from './pages/PlansPage'
import BillingSuccessPage from './pages/BillingSuccessPage'
import MyExhibitionsPage from './pages/MyExhibitionsPage'

import './App.css'

function App() {
  return (
    <Router basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<TopPage />} />
          <Route path="/country" element={<CountrySelectPage />} />
          <Route path="/country/:country/category" element={<CategorySelectPage />} />
          <Route path="/country/:country/category/:category" element={<ExhibitionListPage />} />
          <Route path="/exhibition/:exhibitionId" element={<ExhibitionDetailPage />} />
          <Route path="/booth/:exhibitionId" element={<BoothPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/plans" element={<PlansPage />} />
          <Route path="/billing/success" element={<BillingSuccessPage />} />
          <Route path="/profile/:profileId" element={<ProfilePage />} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/profile/edit" element={<ProtectedRoute><ProfileEditPage /></ProtectedRoute>} />
          <Route path="/my-exhibitions" element={<ProtectedRoute><MyExhibitionsPage /></ProtectedRoute>} />
          <Route path="/create-exhibition" element={<ProtectedRoute><CreateExhibitionPage /></ProtectedRoute>} />
          {/* Fallback */}
          <Route path="*" element={<TopPage />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App