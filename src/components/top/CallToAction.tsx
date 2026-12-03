import { useTranslation } from 'react-i18next'
import TopButton from '../ui/TopButton'
import Reveal from './Reveal'

type CallToActionProps = {
  onCreate: () => void
}

export default function CallToAction({ onCreate }: CallToActionProps) {
  const { t } = useTranslation()

  return (
    <section className="top-cta">
      <Reveal className="top-cta__content">
        <span className="top-cta__symbol" aria-hidden="true">✦</span>
        <h2>{t('create.title')}</h2>
        <p>{t('create.description')}</p>
        <TopButton variant="primary" onClick={onCreate}>
          {t('create.button')} <span aria-hidden="true">→</span>
        </TopButton>
      </Reveal>
    </section>
  )
}
