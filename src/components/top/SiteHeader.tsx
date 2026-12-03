import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import i18n, { supportedLanguages, type SupportedLanguage } from '../../i18n'
import TopButton from '../ui/TopButton'

type SiteHeaderProps = {
  userName?: string | null
  onExplore: () => void
  onScrollToFeatured: () => void
  onProfile: () => void
  onRegister: () => void
  onLogin: () => void
  onLogout: () => void
  onLanguageChange: (language: SupportedLanguage) => void
}

export default function SiteHeader({
  userName,
  onExplore,
  onScrollToFeatured,
  onProfile,
  onRegister,
  onLogin,
  onLogout,
  onLanguageChange,
}: SiteHeaderProps) {
  const { t } = useTranslation()
  const [isScrolled, setIsScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const currentLanguage = (i18n.resolvedLanguage ?? i18n.language).split('-')[0]

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24)
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  const changeLanguage = (language: SupportedLanguage) => {
    window.localStorage.setItem('8m-language', language)
    onLanguageChange(language)
    setMenuOpen(false)
  }

  return (
    <header className={`top-site-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="top-site-header__inner">
        <Link
          className="top-site-header__brand"
          to="/"
          aria-label="8M infinity moment"
        >
          <span>8M<em>∞</em></span>
          <small>infinity moment</small>
        </Link>

        <nav className="top-site-header__nav" aria-label={t('header.navigation')}>
          <TopButton
            variant="icon"
            className="top-site-header__icon"
            aria-label={t('header.explore')}
            title={t('header.explore')}
            onClick={onExplore}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </TopButton>
          <div className="top-site-header__action">
            <TopButton
              className="top-site-header__text-button"
              aria-expanded={noticeOpen}
              onClick={() => {
                setNoticeOpen((open) => !open)
                setMenuOpen(false)
              }}
            >
              {t('header.notice')}
            </TopButton>
            {noticeOpen && (
              <div className="top-site-header__notice" role="status">
                {t('header.noNotices')}
              </div>
            )}
          </div>
          <span className="top-site-header__divider" aria-hidden="true" />
          <div className="top-site-header__action">
            <TopButton
              variant="icon"
              className="top-site-header__icon top-site-header__menu-button"
              aria-label={t('header.menu')}
              aria-expanded={menuOpen}
              onClick={() => {
                setMenuOpen((open) => !open)
                setNoticeOpen(false)
              }}
            >
              <svg viewBox="0 0 20 14" aria-hidden="true">
                <path d="M1 1h18M1 7h18M1 13h18" />
              </svg>
            </TopButton>
            <span className="top-site-header__menu-label">{t('header.menu')}</span>
            {menuOpen && (
              <div className="top-site-header__menu">
                <button type="button" onClick={onExplore}>{t('header.menuExplore')}</button>
                <button type="button" onClick={onScrollToFeatured}>{t('header.menuFeatured')}</button>
                <div className="top-site-header__menu-account">
                  {userName ? (
                    <>
                      <button
                        type="button"
                        className="top-site-header__username"
                        title={userName}
                        onClick={onProfile}
                      >
                        {userName}
                      </button>
                      <button type="button" onClick={onLogout}>{t('header.logout')}</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={onRegister}>{t('header.register')}</button>
                      <button type="button" onClick={onLogin}>{t('header.login')}</button>
                    </>
                  )}
                </div>
                <div className="top-site-header__languages" role="group" aria-label={t('header.language')}>
                  {supportedLanguages.map((language) => (
                    <button
                      type="button"
                      key={language}
                      aria-pressed={currentLanguage === language}
                      onClick={() => changeLanguage(language)}
                    >
                      {t(`language.${language}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
