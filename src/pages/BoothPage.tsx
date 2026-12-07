import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useState, useEffect, useMemo, lazy, Suspense } from 'react'
import { fetchExhibitionById } from '../lib/supabase'
import type { Exhibition } from '../types'
import { normalizeLook } from '../three/look/catalog'
import '../styles/pages/boothPage.css'

// 3D 表示は Gallery のときだけ読み込む（TOP や一覧には three.js を含めない）
const GalleryViewer = lazy(() => import('../three/gallery/GalleryViewer'))

export default function BoothPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { exhibitionId } = useParams<{ exhibitionId: string }>()
  const [exhibition, setExhibition] = useState<Exhibition | null>(null)
  const [loading, setLoading] = useState(true)
  const galleryLook = useMemo(
    () => exhibition ? normalizeLook(exhibition.look) : undefined,
    [exhibition],
  )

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
      <div className="booth-page">
        <div className="booth-not-found">
          <p>読み込み中...</p>
        </div>
      </div>
    )
  }

  if (!exhibition) {
    return (
      <div className="booth-page">
        <div className="booth-not-found">
          <p>{t('booth.notFound')}</p>
          <button onClick={() => navigate('/')}>{t('booth.top')}</button>
        </div>
      </div>
    )
  }

  const handleExitBooth = () => {
    navigate(`/exhibition/${exhibition.id}`)
  }

  const boothTypeClass = exhibition.boothType === 'gallery' ? 'gallery-booth' : 'dream-booth'

  return (
    <div className={`booth-page ${boothTypeClass}`}>
      <div className="booth-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
        <div className="gradient-orb gradient-orb-3"></div>
        {exhibition.boothType === 'dream' && (
          <>
            <div className="particle particle-1"></div>
            <div className="particle particle-2"></div>
            <div className="particle particle-3"></div>
          </>
        )}
      </div>

      <div className="booth-container">
        <header className="booth-header">
          <button className="exit-btn" onClick={handleExitBooth}>
            ← {t('booth.exit')}
          </button>
          <h1>{exhibition.title}</h1>
          <div className="booth-artist">{exhibition.artist}</div>
        </header>

        <main className="booth-content">
          {exhibition.boothType === 'gallery' ? (
            <div className="gallery-booth-content">
              <Suspense fallback={<div className="booth-not-found"><p>読み込み中...</p></div>}>
                <GalleryViewer
                  images={exhibition.images}
                  look={galleryLook}
                  title={exhibition.title}
                  artist={exhibition.artist}
                  captions={exhibition.artworkTitles}
                />
              </Suspense>
              <div className="gallery-info">
                <h2>{exhibition.title}</h2>
                <p className="artist-name">{exhibition.artist}</p>
                <p className="exhibition-description">{exhibition.description}</p>
                <div className="gallery-meta">
                  <span>📍 {t('booth.location')}: {exhibition.location}</span>
                  <span>⏱️ {exhibition.viewingTime} {t('booth.viewingTime')}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="dream-booth-content">
              <div className="dream-experience">
                <div className="dream-main-image">
                  <img src={exhibition.images[0]} alt={exhibition.title} />
                  <div className="dream-overlay"></div>
                </div>
                <div className="dream-info">
                  <h2 className="dream-title">{exhibition.title}</h2>
                  <p className="dream-subtitle">{exhibition.artist}</p>
                  <p className="dream-description">{exhibition.description}</p>
                  <div className="dream-gallery">
                    {exhibition.images.map((image, index) => (
                      <div key={index} className="dream-thumbnail">
                        <img src={image} alt={t('booth.imageAlt', { index: index + 1 })} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        <footer className="booth-footer">
          <button className="back-btn-footer" onClick={handleExitBooth}>
            ← {t('booth.detailBack')}
          </button>
          <p>© 2026 8M infinity moment</p>
        </footer>
      </div>
    </div>
  )
}