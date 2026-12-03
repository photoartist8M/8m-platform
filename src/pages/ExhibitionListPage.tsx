import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useState, useEffect } from 'react'
import { fetchExhibitionsByCountryAndCategory, fetchPublicExhibitionCountByCountry } from '../lib/supabase'
import { mockCountries } from '../data/mockData'
import type { Country, Exhibition } from '../types'
import '../styles/pages/exhibitionListPage.css'

export default function ExhibitionListPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { country = '', category = '' } = useParams<{ country: string; category: string }>()
  const selectedCountry = country.toUpperCase() as Country
  const selectedCategory = category === 'Dream' ? 'Dream' : 'Gallery'
  const [exhibitions, setExhibitions] = useState<Exhibition[]>([])
  const [publicExhibitionCount, setPublicExhibitionCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const countryName = t(`countries.${country.toLowerCase()}`, {
    defaultValue: mockCountries.find((item) => item.id === selectedCountry)?.name ?? country,
  })
  const categoryName = t(selectedCategory === 'Dream' ? 'categories.dream' : 'categories.gallery')

  useEffect(() => {
    const loadExhibitions = async () => {
      setLoading(true)
      setLoadError(false)
      try {
        const [data, count] = await Promise.all([
          fetchExhibitionsByCountryAndCategory(selectedCountry, selectedCategory),
          fetchPublicExhibitionCountByCountry(selectedCountry),
        ])
        setExhibitions(data)
        setPublicExhibitionCount(count)
      } catch (error) {
        console.error('Exhibition list load error:', error)
        setLoadError(true)
      } finally {
        setLoading(false)
      }
    }

    loadExhibitions()
  }, [selectedCountry, selectedCategory])

  return (
    <div className="exhibition-list-page">
      <header className="exhibition-list-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          ← {t('common.back')}
        </button>
        <h1>{t('exhibitionList.title', { country: countryName, category: categoryName })}</h1>
        <button className="back-btn" onClick={() => navigate('/')}>{t('common.top')}</button>
      </header>

      <main className="exhibition-list-content">
        {loading ? (
          <p className="exhibition-list-loading">{t('common.loading')}</p>
        ) : loadError ? (
          <p className="exhibition-list-empty" role="alert">{t('countryAvailability.loadError')}</p>
        ) : publicExhibitionCount === 0 ? (
          <section className="exhibition-list-country-empty" aria-labelledby="country-empty-title">
            <h2 id="country-empty-title">{t('countryAvailability.empty')}</h2>
            <div className="exhibition-list-country-empty__actions">
              <button type="button" onClick={() => navigate('/create-exhibition')}>
                {t('create.button')}
              </button>
              <button type="button" onClick={() => navigate('/')}>
                {t('countryAvailability.chooseAgain')}
              </button>
            </div>
          </section>
        ) : exhibitions.length > 0 ? (
          <div className="exhibition-list-grid">
            {exhibitions.map((exhibition) => (
              <button
                className="exhibition-list-card"
                key={exhibition.id}
                onClick={() => navigate(`/exhibition/${exhibition.id}`)}
              >
                <img src={exhibition.thumbnailImage} alt={exhibition.title} />
                <span className="exhibition-list-card-copy">
                  <strong>{exhibition.title}</strong>
                  <span>{exhibition.artist}</span>
                  <small>
                    {exhibition.location} / {t(exhibition.category === 'Dream' ? 'categories.dream' : 'categories.gallery')}
                  </small>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="exhibition-list-empty">{t('exhibitionList.empty')}</p>
        )}
      </main>
    </div>
  )
}