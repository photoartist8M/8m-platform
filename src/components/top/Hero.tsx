import { useEffect, useRef, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country, CountryData } from '../../types'
import CountryCarousel from './CountryCarousel'
import SectionLabel from '../ui/SectionLabel'
import TopButton from '../ui/TopButton'

declare global {
  interface Window {
    __meteor?: () => void
  }
}

type HeroProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>
  countries: CountryData[]
  countriesWithExhibitions: ReadonlySet<Country>
  activeCountry: Country
  onCountrySelect: (countryId: Country) => void
  comingSoonCountry: Country | null
  onDismissComingSoon: () => void
  onCreateExhibition: () => void
  onExploreAll: () => void
}

export default function Hero({
  canvasRef,
  countries,
  countriesWithExhibitions,
  activeCountry,
  onCountrySelect,
  comingSoonCountry,
  onDismissComingSoon,
  onCreateExhibition,
  onExploreAll,
}: HeroProps) {
  const { t } = useTranslation()
  const title = `${t('hero.titleBefore')}${t('hero.titleEmphasis')}${t('hero.titleAfter')}`
  const shootingStarRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const star = shootingStarRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!star) return

    let timerId: number | null = null
    let isAnimating = false

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId)
        timerId = null
      }
    }

    const scheduleNext = () => {
      if (document.hidden || reducedMotion.matches || isAnimating) return
      timerId = window.setTimeout(startAnimation, 6000 + Math.random() * 8000)
    }

    const finishAnimation = () => {
      timerId = null
      isAnimating = false
      star.classList.remove('is-active')
      scheduleNext()
    }

    const startAnimation = () => {
      clearTimer()
      timerId = null
      if (document.hidden || reducedMotion.matches) return

      if (isAnimating) {
        star.classList.remove('is-active')
        void star.offsetWidth
      }

      const duration = 0.9 + Math.random() * 0.5
      isAnimating = true
      star.style.left = `${Math.random() * 100}%`
      star.style.top = `${Math.random() * 60}%`
      star.style.setProperty('--shooting-star-duration', `${duration}s`)
      star.style.setProperty('--shooting-star-length', `${120 + Math.random() * 60}px`)
      star.classList.add('is-active')
      timerId = window.setTimeout(finishAnimation, duration * 1000)
    }

    const handleVisibilityChange = () => {
      clearTimer()
      if (document.hidden) {
        isAnimating = false
        star.classList.remove('is-active')
        return
      }
      scheduleNext()
    }

    const handleMotionChange = () => {
      clearTimer()
      if (reducedMotion.matches) {
        isAnimating = false
        star.classList.remove('is-active')
        return
      }
      scheduleNext()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    reducedMotion.addEventListener('change', handleMotionChange)
    if (import.meta.env.DEV) window.__meteor = startAnimation
    scheduleNext()

    return () => {
      clearTimer()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      reducedMotion.removeEventListener('change', handleMotionChange)
      if (import.meta.env.DEV && window.__meteor === startAnimation) {
        delete window.__meteor
      }
      star.classList.remove('is-active')
    }
  }, [])

  return (
    <section className="top-hero">
      <canvas ref={canvasRef} className="top-hero__earth-canvas" aria-hidden="true" />
      <div ref={shootingStarRef} className="top-hero__shooting-star" aria-hidden="true" />
      <div className="top-hero__copy">
        <div className="top-hero__logo top-hero__intro-fade">8M<em>∞</em></div>
        <p className="top-hero__mark top-hero__intro-fade">infinity moment</p>
        <h1 className="top-hero__title" aria-label={title}>
          {Array.from(title).map((character, index) => (
            <span
              key={`${character}-${index}`}
              className="top-hero__title-character"
              aria-hidden="true"
              style={{ animationDelay: `${index * 70}ms` }}
            >
              {character}
            </span>
          ))}
        </h1>
        <p className="top-hero__subtitle top-hero__intro-fade">{t('hero.subtitle')}</p>
      </div>
      <div className="top-hero__countries">
        <div className="top-hero__country-heading">
          <SectionLabel eyebrow={t('regions.kicker')} title={t('regions.title')} />
          <TopButton
            className="top-hero__explore-all"
            onClick={onExploreAll}
          >
            {t('regions.worldTitle')} <span aria-hidden="true">→</span>
          </TopButton>
        </div>
        <CountryCarousel
          countries={countries}
          countriesWithExhibitions={countriesWithExhibitions}
          activeCountry={activeCountry}
          onSelect={onCountrySelect}
        />
        <div className="top-country-notice" aria-live="polite" aria-atomic="true">
          {comingSoonCountry && (
            <div className="top-country-notice__content" role="status">
              <p>
                {t('countryAvailability.notice', {
                  country: t(`countries.${comingSoonCountry.toLowerCase()}`, {
                    defaultValue: countries.find((item) => item.id === comingSoonCountry)?.name ?? comingSoonCountry,
                  }),
                })}
              </p>
              <div className="top-country-notice__actions">
                <TopButton variant="primary" onClick={onCreateExhibition}>
                  {t('create.button')}
                </TopButton>
                <TopButton
                  variant="icon"
                  aria-label={t('common.close')}
                  title={t('common.close')}
                  onClick={onDismissComingSoon}
                >
                  ×
                </TopButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
