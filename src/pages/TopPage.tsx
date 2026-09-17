import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { mockCountries, getFeaturedExhibitions } from '../data/mockData'
import '../styles/pages/topPage.css'

export default function TopPage() {
  const navigate = useNavigate()
  const [activeCountry, setActiveCountry] = useState('JAPAN')
  const featuredExhibitions = getFeaturedExhibitions()

  const handleCountrySelect = () => navigate('/country')
  const handleCountryCardSelect = (countryId: string) => {
    setActiveCountry(countryId)
    navigate(`/country/${countryId}/category`)
  }
  const handleExhibitionClick = (exhibitionId: string) => navigate(`/exhibition/${exhibitionId}`)

  return (
    <div className="top-page">
      <div className="top-background" aria-hidden="true">
        <div className="ambient ambient-one"></div>
        <div className="ambient ambient-two"></div>
        <div className="ambient ambient-three"></div>
      </div>

      <header className="top-header">
        <div className="top-header-content">
          <div className="logo">
            <span className="logo-text">8M∞</span>
            <span className="logo-sub">infinity moment</span>
          </div>
          <nav className="header-nav" aria-label="メインナビゲーション">
            <button className="search-btn" aria-label="展示を探す">⌕ <span>展示を探す</span></button>
            <button className="notice-btn">お知らせ</button>
            <span className="nav-divider" aria-hidden="true"></span>
            <button className="menu-btn">≡ メニュー</button>
          </nav>
        </div>
      </header>

      <main className="top-content">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-logo"><span>8M∞</span></div>
            <p className="hero-mark">infinity moment</p>
            <h1 className="hero-title">写真が、<em>空間</em>になる。</h1>
            <p className="hero-subtitle">世界の写真展を、体験しよう。</p>
          </div>
          <div className="hero-figure" aria-hidden="true">
            <span className="hero-figure-light"></span>
            <span className="hero-figure-frame"></span>
          </div>
          <div className="hero-orbit" aria-hidden="true"></div>
        </section>

        <section className="region-section content-width">
          <div className="section-heading center-heading">
            <span>EXPLORE BY COUNTRY / REGION</span>
            <h2>国・地域から探す</h2>
          </div>
          <div className="region-carousel">
            <button className="circle-control" aria-label="前の地域">‹</button>
            <div className="region-list">
              {mockCountries.map((country) => (
                <button
                  className={`region-card ${activeCountry === country.id ? 'selected' : ''}`}
                  key={country.id}
                  onClick={() => handleCountryCardSelect(country.id)}
                >
                  <img src={country.image} alt={country.name} />
                  <span className="image-shade"></span>
                  <span className="region-name">{country.name}<small>{country.nameEn}</small></span>
                </button>
              ))}
            </div>
            <button className="circle-control" aria-label="次の地域">›</button>
          </div>
        </section>

        <section className="discover-section content-width">
          <div className="section-heading center-heading">
            <span>EXPLORE EXHIBITIONS</span>
            <h2>展示を探す</h2>
          </div>
          <div className="feature-grid">
            <button className="feature-card gallery" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=1000" alt="暗いギャラリーの展示" />
              <span className="feature-overlay"></span>
              <span className="feature-text"><strong>Gallery</strong><small>現実型</small><em>美術館・ギャラリーのような<br />主流の写真展示</em></span>
              <span className="feature-arrow">↗</span>
            </button>
            <button className="feature-card dream" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1000" alt="幻想的な没入型展示" />
              <span className="feature-overlay"></span>
              <span className="feature-text"><strong>Dream</strong><small>幻想型</small><em>光・空間・音が織りなす<br />幻想的な没入型展示</em></span>
              <span className="feature-arrow">↗</span>
            </button>
          </div>
        </section>

        <section className="featured-section content-width">
          <div className="featured-header">
            <div className="section-heading"><span>FEATURED EXHIBITIONS</span><h2>注目の展示</h2></div>
            <a className="view-all" href="#featured-exhibitions">すべて見る →</a>
          </div>
          <div className="exhibition-grid" id="featured-exhibitions">
            {featuredExhibitions.map((exhibition) => (
              <button className="exhibition-card" key={exhibition.id} onClick={() => handleExhibitionClick(exhibition.id)}>
                <div className="exhibition-image"><img src={exhibition.thumbnailImage} alt={exhibition.title} /><span></span></div>
                <div className="exhibition-copy"><h3>{exhibition.title}</h3><p>{exhibition.titleEn}</p><b>{exhibition.artist}</b></div>
                <div className="card-meta"><span>⌖ {exhibition.location}</span><span>◉ {exhibition.viewCount}</span><span>◷ {exhibition.viewingTime} min</span></div>
              </button>
            ))}
          </div>
        </section>

        <section className="create-section">
          <div className="create-orbit" aria-hidden="true"></div>
          <span className="create-symbol">✦</span>
          <h2>あなたの写真展を、世界に。</h2>
          <p>8Mで、あなたの3D写真展をつくりましょう。</p>
          <button className="primary-button" onClick={handleCountrySelect}>写真展をつくる <span>→</span></button>
        </section>
      </main>

      <footer className="top-footer"><span>© 2026 8M / infinity moment</span><span>写真は、無限の瞬間。</span></footer>
    </div>
  )
}
