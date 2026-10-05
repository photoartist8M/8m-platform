import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useState, useEffect } from 'react'
import { fetchExhibitionById } from '../lib/supabase'
import type { Exhibition } from '../types'
import '../styles/pages/exhibitionDetailPage.css'

export default function ExhibitionDetailPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { exhibitionId } = useParams<{ exhibitionId: string }>()
  const [exhibition, setExhibition] = useState<Exhibition | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadExhibition = async () => {
      if (!exhibitionId) return

      setLoading(true)
      const data = await fetchExhibitionById(exhibitionId)
      setExhibition(data)
      setLoading(false)
    }

    loadExhibition()
  }, [exhibitionId])

  if (loading) {
    return (
      <div className="exhibition-detail-page">
        <div className="loading">読み込み中...</div>
      </div>
    )
  }

  if (!exhibition) {
    return (
      <div className="exhibition-detail-page">
        <div className="not-found">
          <p>{t('detail.notFound')}</p>
          <button onClick={() => navigate('/')}>{t('detail.top')}</button>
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
          ← {t('detail.back')}
        </button>
        <h1>{t('detail.title')}</h1>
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
            <h3>{t('detail.artist')}</h3>
            <p>{exhibition.artist}</p>
          </div>

          <div className="meta-block">
            <div className="meta-item">
              <span className="meta-label">{t('detail.location')}</span>
              <span className="meta-value">{exhibition.location}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">{t('detail.category')}</span>
              <span className="meta-value">
                {t(exhibition.category === 'Dream' ? 'categories.dream' : 'categories.gallery')}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">{t('detail.country')}</span>
              <span className="meta-value">
                {t(`countries.${exhibition.country.toLowerCase()}`, { defaultValue: exhibition.country })}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">{t('detail.viewingTime')}</span>
              <span className="meta-value">
                {exhibition.viewingTime} {t('common.minutes')}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">❤️ {t('detail.likes')}</span>
              <span className="meta-value">{exhibition.likeCount}</span>
            </div>
          </div>

          <div className="description-block">
            <h3>{t('detail.about')}</h3>
            <p>{exhibition.description}</p>
          </div>

          {exhibition.descriptionEn && (
            <div className="description-block description-en">
              <h3>{t('detail.aboutEnglish')}</h3>
              <p>{exhibition.descriptionEn}</p>
            </div>
          )}

          <div className="cta-block">
            <button className="enter-booth-btn neon-button" onClick={handleEnterBooth}>
              {t('detail.enterBooth')}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}