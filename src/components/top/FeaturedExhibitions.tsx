import type { PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Exhibition } from '../../types'
import GlassPanel from '../ui/GlassPanel'
import SectionLabel from '../ui/SectionLabel'
import Reveal from './Reveal'

type FeaturedExhibitionsProps = {
  exhibitions: Exhibition[]
  onSelect: (exhibitionId: string) => void
}

export default function FeaturedExhibitions({
  exhibitions,
  onSelect,
}: FeaturedExhibitionsProps) {
  const { t } = useTranslation()

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    event.currentTarget.style.setProperty('--top-card-tilt-x', `${(0.5 - y) * 3}deg`)
    event.currentTarget.style.setProperty('--top-card-tilt-y', `${(x - 0.5) * 3}deg`)
    event.currentTarget.style.setProperty('--top-card-shine-x', `${x * 100}%`)
    event.currentTarget.style.setProperty('--top-card-shine-y', `${y * 100}%`)
  }

  const resetPointer = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.style.removeProperty('--top-card-tilt-x')
    event.currentTarget.style.removeProperty('--top-card-tilt-y')
    event.currentTarget.style.removeProperty('--top-card-shine-x')
    event.currentTarget.style.removeProperty('--top-card-shine-y')
  }

  return (
    <section
      id="featured-exhibitions"
      className="top-section top-section--featured"
      aria-labelledby="top-featured-title"
    >
      <Reveal className="top-content-width">
        <SectionLabel
          id="top-featured-title"
          eyebrow={t('featured.kicker')}
          title={t('featured.title')}
        />
        <div className="top-featured-grid">
          {exhibitions.map((exhibition) => (
            <button
              type="button"
              className="top-featured-card"
              key={exhibition.id}
              onClick={() => onSelect(exhibition.id)}
              onPointerMove={handlePointerMove}
              onPointerLeave={resetPointer}
            >
              <GlassPanel className="top-featured-card__panel">
                <div className="top-featured-card__image">
                  <img
                    src={exhibition.thumbnailImage}
                    alt={exhibition.title}
                    loading="lazy"
                  />
                </div>
                <div className="top-featured-card__copy">
                  <h3>{exhibition.title}</h3>
                  <p>{exhibition.artist}</p>
                  <small>{exhibition.location}</small>
                </div>
              </GlassPanel>
            </button>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
