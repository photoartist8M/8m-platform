import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { fetchPublicExhibitionCountByCountry } from '../lib/supabase'
import type { Country } from '../types'
import '../styles/pages/categorySelectPage.css'

export default function CategorySelectPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { country } = useParams<{ country: string }>()
  const selectedCountry = (country ?? '').toUpperCase() as Country
  const [availability, setAvailability] = useState<{
    country: Country
    status: 'success' | 'error'
    count?: number
  } | null>(null)

  useEffect(() => {
    let active = true

    fetchPublicExhibitionCountByCountry(selectedCountry)
      .then((count) => {
        if (active) setAvailability({ country: selectedCountry, status: 'success', count })
      })
      .catch((error: unknown) => {
        console.error('Country exhibition count fetch error:', error)
        if (active) setAvailability({ country: selectedCountry, status: 'error' })
      })

    return () => {
      active = false
    }
  }, [selectedCountry])
  const currentAvailability = availability?.country === selectedCountry ? availability : null

  const handleCategorySelect = (category: 'Gallery' | 'Dream') => {
    navigate(`/country/${country}/category/${category}`)
  }

  const handleBack = () => {
    navigate(-1)
  }

  return (
    <div className="category-select-page">
      <div className="category-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
      </div>

      <header className="page-header">
        <button className="back-btn" onClick={handleBack}>
          ← {t('common.back')}
        </button>
        <h1>{t('categories.pageTitle')}</h1>
        <div className="spacer"></div>
      </header>

      <main className="category-content">
        {!currentAvailability ? (
          <p role="status">{t('common.loading')}</p>
        ) : currentAvailability.status === 'error' ? (
          <p role="alert">{t('countryAvailability.loadError')}</p>
        ) : currentAvailability.count === 0 ? (
          <section className="category-empty-state" aria-labelledby="category-empty-title">
            <h2 id="category-empty-title">{t('countryAvailability.empty')}</h2>
            <div className="category-empty-state__actions">
              <button type="button" className="select-btn" onClick={() => navigate('/create-exhibition')}>
                {t('create.button')}
              </button>
              <button type="button" className="back-btn" onClick={() => navigate('/')}>
                {t('countryAvailability.chooseAgain')}
              </button>
            </div>
          </section>
        ) : (
        <div className="category-selector">
          <div
            className="category-option gallery"
            onClick={() => handleCategorySelect('Gallery')}
          >
            <div className="category-visual">
              <img
                src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=600"
                alt={t('categories.gallery')}
              />
              <div className="category-overlay"></div>
            </div>
            <div className="category-text">
              <h2>{t('categories.gallery')}</h2>
              <p className="category-type">{t('categories.reality')}</p>
              <p className="category-desc">{t('categories.galleryDescription')}</p>
              <button
                className="select-btn"
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  handleCategorySelect('Gallery')
                }}
              >
                {t('categories.select')}
              </button>
            </div>
          </div>

          <div
            className="category-option dream"
            onClick={() => handleCategorySelect('Dream')}
          >
            <div className="category-visual">
              <img
                src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=600"
                alt={t('categories.dream')}
              />
              <div className="category-overlay"></div>
            </div>
            <div className="category-text">
              <h2>{t('categories.dream')}</h2>
              <p className="category-type">{t('categories.immersive')}</p>
              <p className="category-desc">{t('categories.dreamDescription')}</p>
              <button
                className="select-btn"
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  handleCategorySelect('Dream')
                }}
              >
                {t('categories.select')}
              </button>
            </div>
          </div>
        </div>
        )}
      </main>
    </div>
  )
}