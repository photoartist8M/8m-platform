import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CountryData } from '../../types'
import TopButton from '../ui/TopButton'

type CountryCarouselProps = {
  countries: CountryData[]
  countriesWithExhibitions: ReadonlySet<CountryData['id']>
  activeCountry: CountryData['id']
  onSelect: (countryId: CountryData['id']) => void
}

function CountryCard({
  country,
  hasExhibitions,
  active,
  onSelect,
}: {
  country: CountryData
  hasExhibitions: boolean
  active: boolean
  onSelect: () => void
}) {
  const { t } = useTranslation()
  const [imageUnavailable, setImageUnavailable] = useState(false)
  const name = t(`countries.${country.id.toLowerCase()}`, { defaultValue: country.name })

  return (
    <button
      type="button"
      className={`top-country-card top-country-card--${country.id.toLowerCase()} ${active ? 'is-active' : ''}`}
      aria-pressed={active}
      onClick={onSelect}
    >
      {imageUnavailable ? (
        <span className="top-country-card__fallback" role="img" aria-label={name}>
          {name}
        </span>
      ) : (
        <img
          src={country.image}
          alt={name}
          onError={() => setImageUnavailable(true)}
        />
      )}
      <span className="top-country-card__shade" aria-hidden="true" />
      {!hasExhibitions && (
        <small className="top-country-card__coming-soon">{t('common.comingSoon')}</small>
      )}
      <span className="top-country-card__copy">
        <b>{country.nameEn}</b>
        <small>{name}</small>
      </span>
    </button>
  )
}

export default function CountryCarousel({
  countries,
  countriesWithExhibitions,
  activeCountry,
  onSelect,
}: CountryCarouselProps) {
  const { t } = useTranslation()
  const trackRef = useRef<HTMLDivElement | null>(null)

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current
    if (!track) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({
      left: direction * track.clientWidth * 0.75,
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }

  return (
    <div className="top-country-carousel">
      <TopButton
        variant="icon"
        className="top-country-carousel__arrow top-country-carousel__arrow--previous"
        aria-label={t('regions.previousCountry')}
        onClick={() => scroll(-1)}
      >
        ‹
      </TopButton>
      <div className="top-country-carousel__track" ref={trackRef}>
        {countries.map((country) => (
          <CountryCard
            key={country.id}
            country={country}
            hasExhibitions={countriesWithExhibitions.has(country.id)}
            active={activeCountry === country.id}
            onSelect={() => onSelect(country.id)}
          />
        ))}
      </div>
      <TopButton
        variant="icon"
        className="top-country-carousel__arrow top-country-carousel__arrow--next"
        aria-label={t('regions.nextCountry')}
        onClick={() => scroll(1)}
      >
        ›
      </TopButton>
    </div>
  )
}
