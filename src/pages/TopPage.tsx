import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { SupportedLanguage } from '../i18n'
import { useAuth } from '../hooks/useAuth'
import { getFeaturedExhibitions, mockCountries, mockExhibitions } from '../data/mockData'
import type { Country } from '../types'
import CallToAction from '../components/top/CallToAction'
import ExploreSection from '../components/top/ExploreSection'
import FeaturedExhibitions from '../components/top/FeaturedExhibitions'
import Hero from '../components/top/Hero'
import SiteHeader from '../components/top/SiteHeader'
import TopFooter from '../components/top/TopFooter'
import useEarthGlobe from '../components/top/useEarthGlobe'
import '../components/ui/topUi.css'
import '../components/top/topPage.css'

export default function TopPage() {
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const { user, logout } = useAuth()
  const [activeCountry, setActiveCountry] = useState<Country>('USA')
  const [comingSoonCountry, setComingSoonCountry] = useState<Country | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const navigationTimerRef = useRef<number | null>(null)
  const countriesWithExhibitions = useMemo(
    () => new Set(mockExhibitions.map((exhibition) => exhibition.country)),
    [],
  )
  const selectEarthCountry = useEarthGlobe(canvasRef, countriesWithExhibitions)
  const featuredExhibitions = getFeaturedExhibitions()

  useEffect(() => () => {
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current)
    }
  }, [])

  const handleCountryCardSelect = (countryId: Country) => {
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current)
      navigationTimerRef.current = null
    }

    setActiveCountry(countryId)
    if (!selectEarthCountry(countryId)) return

    if (!countriesWithExhibitions.has(countryId)) {
      setComingSoonCountry(countryId)
      return
    }

    setComingSoonCountry(null)
    navigationTimerRef.current = window.setTimeout(() => {
      navigationTimerRef.current = null
      navigate(`/country/${countryId}/category`)
    }, 1800)
  }

  const handleExplore = () => navigate('/country')
  const handleRegister = () => navigate('/register')
  const handleLogin = () => navigate('/login')
  const handleProfile = () => navigate('/profile')
  const handleScrollToFeatured = () => {
    document.getElementById('featured-exhibitions')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  const handleLanguageChange = (language: SupportedLanguage) => {
    document.documentElement.lang = language
    void i18n.changeLanguage(language)
  }

  return (
    <div className="top-unified">
      <SiteHeader
        userName={user ? user.profile_name || user.email : undefined}
        onExplore={handleExplore}
        onScrollToFeatured={handleScrollToFeatured}
        onProfile={handleProfile}
        onRegister={handleRegister}
        onLogin={handleLogin}
        onLogout={logout}
        onLanguageChange={handleLanguageChange}
      />
      <main>
        <Hero
          canvasRef={canvasRef}
          countries={mockCountries}
          countriesWithExhibitions={countriesWithExhibitions}
          activeCountry={activeCountry}
          onCountrySelect={handleCountryCardSelect}
          comingSoonCountry={comingSoonCountry}
          onDismissComingSoon={() => setComingSoonCountry(null)}
          onCreateExhibition={() => navigate('/create-exhibition')}
          onExploreAll={() => navigate('/country?region=WORLD')}
        />
        <ExploreSection onExplore={handleExplore} />
        <FeaturedExhibitions
          exhibitions={featuredExhibitions}
          onSelect={(exhibitionId) => navigate(`/exhibition/${exhibitionId}`)}
        />
        <CallToAction onCreate={handleExplore} />
      </main>
      <TopFooter />
    </div>
  )
}
