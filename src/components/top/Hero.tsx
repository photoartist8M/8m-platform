import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import type { Country, CountryData } from '../../types'
import CountryCarousel from './CountryCarousel'
import SectionLabel from '../ui/SectionLabel'
import TopButton from '../ui/TopButton'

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

  return (
    <section className="top-hero">
      <canvas ref={canvasRef} className="top-hero__earth-canvas" aria-hidden="true" />
      <div className="top-hero__copy">
        <div className="top-hero__logo">8M<em>∞</em></div>
        <p className="top-hero__mark">infinity moment</p>
        <h1 className="top-hero__title" aria-label={title}>
          {Array.from(title).map((character, index) => (
            <span
              key={`${character}-${index}`}
              className="top-hero__title-character"
              aria-hidden="true"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              {character}
            </span>
          ))}
        </h1>
        <p className="top-hero__subtitle">{t('hero.subtitle')}</p>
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
