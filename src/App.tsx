import ProfilePage from './pages/ProfilePage'
import ProfileEditPage from './pages/ProfileEditPage'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'

// Pages
import TopPage from './pages/TopPage'
import CountrySelectPage from './pages/CountrySelectPage'
import CategorySelectPage from './pages/CategorySelectPage'
import ExhibitionListPage from './pages/ExhibitionListPage'
import ExhibitionDetailPage from './pages/ExhibitionDetailPage'
import BoothPage from './pages/BoothPage'
import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import CreateExhibitionPage from './styles/pages/CreateExhibitionPage'

import './App.css'

function App() {
  return (
    <Router>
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
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/edit" element={<ProfileEditPage />} />
          <Route path="/create-exhibition" element={<CreateExhibitionPage />} />
          {/* Fallback */}
          <Route path="*" element={<TopPage />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App