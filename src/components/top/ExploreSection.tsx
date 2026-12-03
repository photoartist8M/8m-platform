import { useTranslation } from 'react-i18next'
import GlassPanel from '../ui/GlassPanel'
import SectionLabel from '../ui/SectionLabel'
import Reveal from './Reveal'

type ExploreSectionProps = {
  onExplore: () => void
}

const categoryCards = [
  {
    id: 'gallery',
    image: 'https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=1000',
    typeKey: 'discover.galleryType',
    descriptionKey: 'discover.galleryDescription',
  },
  {
    id: 'dream',
    image: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1000',
    typeKey: 'discover.dreamType',
    descriptionKey: 'discover.dreamDescription',
  },
] as const

export default function ExploreSection({ onExplore }: ExploreSectionProps) {
  const { t } = useTranslation()

  return (
    <section className="top-section top-section--explore" aria-labelledby="top-explore-title">
      <Reveal className="top-content-width">
        <SectionLabel
          id="top-explore-title"
          eyebrow={t('discover.kicker')}
          title={t('discover.title')}
        />
        <div className="top-explore-grid">
          {categoryCards.map((card) => (
            <button
              type="button"
              className={`top-explore-card top-explore-card--${card.id}`}
              key={card.id}
              onClick={onExplore}
            >
              <GlassPanel className="top-explore-card__panel">
                <img
                  src={card.image}
                  alt={t(`categories.${card.id}`)}
                  loading="lazy"
                />
                <span className="top-explore-card__shade" aria-hidden="true" />
                <span className="top-explore-card__copy">
                  <b>{t(`categories.${card.id}`)}</b>
                  <strong>{t(card.typeKey)}</strong>
                  <small>{t(card.descriptionKey)}</small>
                </span>
                <span className="top-explore-card__arrow" aria-hidden="true">↗</span>
              </GlassPanel>
            </button>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
