import { useTranslation } from 'react-i18next'

export default function TopFooter() {
  const { t } = useTranslation()

  return (
    <footer className="top-footer">
      <span className="num">© 2026 8M / infinity moment</span>
      <span>{t('footer.tagline')}</span>
    </footer>
  )
}
