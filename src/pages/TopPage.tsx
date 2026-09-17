import { useNavigate } from 'react-router-dom'
import { mockCountries, getFeaturedExhibitions } from '../data/mockData'
import '../styles/pages/topPage.css'

export default function TopPage() {
  const navigate = useNavigate()
  const featuredExhibitions = getFeaturedExhibitions()

  const handleCountrySelect = () => {
    navigate('/country')
  }

  const handleExhibitionClick = (exhibitionId: string) => {
    navigate(`/exhibition/${exhibitionId}`)
  }

  return (
    <div className="top-page">
      <div className="top-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
        <div className="gradient-orb gradient-orb-3"></div>
      </div>

      <header className="top-header">
        <div className="top-header-content">
          <div className="logo">
            <span className="logo-text">8M</span>
            <span className="logo-sub">infinity moment</span>
          </div>
          <div className="header-nav">
            <button className="search-btn">🔍</button>
            <button className="notice-btn">お知らせ</button>
            <span className="nav-divider" aria-hidden="true"></span>
            <button className="menu-btn">≡ メニュー</button>
          </div>
        </div>
      </header>

      <main className="top-content">
        <section className="hero-section">
          <div className="hero-logo neon-glow">
            <span>8M∞</span>
          </div>
          <p className="hero-mark">infinity moment</p>
          <h1 className="hero-title">
            写真が、<br />
            空間になる。
          </h1>
          <p className="hero-subtitle">世界の写真展を、体験しよう。</p>
        </section>

        <section className="explore-section">
          <h2 className="section-title">EXPLORE BY COUNTRY / REGION</h2>
          <p className="section-subtitle">国・地域から探す</p>

          <div className="countries-orbit" aria-hidden="true"></div>
          <div className="countries-carousel">
            <button className="carousel-btn prev">‹</button>
            <div className="countries-grid">
              {mockCountries.map((country) => (
                <div
                  key={country.id}
                  className="country-card"
                  onClick={() => navigate(`/country/${country.id}/category`)}
                >
                  <img src={country.image} alt={country.name} />
                  <div className="country-info">
                    <h3>{country.name}</h3>
                    <p>{country.nameEn}</p>
                  </div>
                </div>
              ))}
            </div>
            <button className="carousel-btn next">›</button>
          </div>
        </section>

        <section className="category-section">
          <h2 className="section-title">EXPLORE EXHIBITIONS</h2>
          <p className="section-subtitle">展示を探す</p>

          <div className="category-grid">
            <div className="category-card gallery-card" onClick={handleCountrySelect}>
              <div className="category-image">
                <img
                  src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=800"
                  alt="Gallery"
                />
              </div>
              <div className="category-info">
                <h3>Gallery</h3>
                <p className="category-label">現実型</p>
                <p className="category-description">美術館・ギャラリーのような主流の写真展示</p>
                <span className="arrow">→</span>
              </div>
            </div>

            <div className="category-card dream-card" onClick={handleCountrySelect}>
              <div className="category-image">
                <img
                  src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800"
                  alt="Dream"
                />
              </div>
              <div className="category-info">
                <h3>Dream</h3>
                <p className="category-label">幻想型</p>
                <p className="category-description">光・空間・光の幻想的な没入型表示</p>
                <span className="arrow">→</span>
              </div>
            </div>
          </div>
        </section>

        <section className="featured-section">
          <div className="featured-header">
            <h2 className="section-title">FEATURED EXHIBITIONS</h2>
            <p className="section-subtitle">注目の展示</p>
            <a href="#" className="view-all">
              すべてを見る →
            </a>
          </div>

          <div className="featured-grid">
            {featuredExhibitions.map((exhibition) => (
              <div
                key={exhibition.id}
                className="featured-card"
                onClick={() => handleExhibitionClick(exhibition.id)}
              >
                <img src={exhibition.thumbnailImage} alt={exhibition.title} />
                <div className="featured-info">
                  <h3>{exhibition.title}</h3>
                  <p className="artist">{exhibition.artist}</p>
                  <div className="meta">
                    <span>📍 {exhibition.location}</span>
                    <span>👁️ {exhibition.viewCount}</span>
                    <span>⏱️ {exhibition.viewingTime}min</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="cta-section">
          <h2>あなたの写真展を、世界に。</h2>
          <p>8Mで、あなたの3D写真展をつくりましょう。</p>
          <button className="cta-button neon-button">写真展をつくる →</button>
        </section>
      </main>

      <footer className="top-footer">
        <p>&copy; 2026 8M infinity moment. All rights reserved.</p>
      </footer>
    </div>
  )
}