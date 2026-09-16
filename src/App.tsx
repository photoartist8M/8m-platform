import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import TopPage from './pages/TopPage'
import CountrySelectPage from './pages/CountrySelectPage'
import CategorySelectPage from './pages/CategorySelectPage'
import ExhibitionListPage from './pages/ExhibitionListPage'
import ExhibitionDetailPage from './pages/ExhibitionDetailPage'
import BoothPage from './pages/BoothPage'
import './styles/global.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* TOP ページ */}
        <Route path="/" element={<TopPage />} />

        {/* 国・地域選択 */}
        <Route path="/country" element={<CountrySelectPage />} />

        {/* Gallery / Dream 選択 */}
        <Route path="/country/:country/category" element={<CategorySelectPage />} />

        {/* 展示一覧 */}
        <Route path="/country/:country/category/:category" element={<ExhibitionListPage />} />

        {/* 展示詳細 */}
        <Route path="/exhibition/:exhibitionId" element={<ExhibitionDetailPage />} />

        {/* 3D ブース */}
        <Route path="/booth/:exhibitionId" element={<BoothPage />} />

        {/* その他のパスはTOPへリダイレクト */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App