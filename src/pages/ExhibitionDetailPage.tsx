import { useNavigate, useParams } from 'react-router-dom'
import { getExhibitionById } from '../data/mockData'
import '../styles/pages/exhibitionDetailPage.css'

export default function ExhibitionDetailPage() {
  const navigate = useNavigate()
  const { exhibitionId } = useParams<{ exhibitionId: string }>()

  const exhibition = getExhibitionById(exhibitionId!)

  if (!exhibition) {
    return (
      <div className="exhibition-detail-page">
        <div className="not-found">
          <p>展示が見つかりません</p>
          <button onClick={() => navigate('/')}>TOPに戻る</button>
        </div>
      </div>
    )
  }

  const handleEnterBooth = () => {
    navigate(`/booth/${exhibition.id}`)
  }

  const handleBack = () => {
    navigate(-1)
  }

  return (
    <div className="exhibition-detail-page">
      <div className="detail-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
      </div>

      <header className="page-header">
        <button className="back-btn" onClick={handleBack}>
          ← 戻る
        </button>
        <h1>展示詳細</h1>
        <div className="spacer"></div>
      </header>

      <main className="detail-content">
        <section className="gallery-section">
          <div className="main-image">
            <img src={exhibition.thumbnailImage} alt={exhibition.title} />
          </div>

          {exhibition.images.length > 1 && (
            <div className="thumbnail-strip">
              {exhibition.images.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`${exhibition.title} ${index + 1}`}
                  className="thumbnail"
                />
              ))}
            </div>
          )}
        </section>

        <section className="info-section">
          <div className="title-block">
            <h1>{exhibition.title}</h1>
            <p className="title-en">{exhibition.titleEn}</p>
          </div>

          <div className="artist-block">
            <h3>アーティスト</h3>
            <p>{exhibition.artist}</p>
          </div>

          <div className="meta-block">
            <div className="meta-item">
              <span className="meta-label">場所</span>
              <span className="meta-value">{exhibition.location}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">タイプ</span>
              <span className="meta-value">{exhibition.category}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">国</span>
              <span className="meta-value">{exhibition.country}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">観覧時間</span>
              <span className="meta-value">{exhibition.viewingTime}分</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">ビュー数</span>
              <span className="meta-value">{exhibition.viewCount}</span>
            </div>
          </div>

          <div className="description-block">
            <h3>について</h3>
            <p>{exhibition.description}</p>
          </div>

          {exhibition.descriptionEn && (
            <div className="description-block description-en">
              <h3>About</h3>
              <p>{exhibition.descriptionEn}</p>
            </div>
          )}

          <div className="cta-block">
            <button className="enter-booth-btn neon-button" onClick={handleEnterBooth}>
              3D ブースを体験する →
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}