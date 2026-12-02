import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { supportedLanguages, type SupportedLanguage } from '../../i18n'
import type { Plan } from '../../hooks/useEntitlements'
import ProfileButton from './ProfileButton'

const changeProfileLanguage = async (language: SupportedLanguage) => {
  await i18n.changeLanguage(language)
  window.localStorage.setItem('8m-language', language)
  document.documentElement.lang = language
}

type Usage = {
  used: number
  limit: number
}

type ProfileSettingsPanelProps = {
  open: boolean
  email: string
  plan: Plan | null
  planLoading: boolean
  planError: string | null
  boothUsage: Usage
  photoUsage: Usage
  durationUsage: Usage
  portalLoading: boolean
  billingError: string | null
  onClose: () => void
  onManagePlan: () => void
  onViewPlans: () => void
  onLogout: () => void
}

export default function ProfileSettingsPanel({
  open,
  email,
  plan,
  planLoading,
  planError,
  boothUsage,
  photoUsage,
  durationUsage,
  portalLoading,
  billingError,
  onClose,
  onManagePlan,
  onViewPlans,
  onLogout,
}: ProfileSettingsPanelProps) {
  const { t, i18n: activeI18n } = useTranslation()
  const currentLanguage = (activeI18n.resolvedLanguage ?? activeI18n.language).split('-')[0]

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, open])

  if (!open) return null

  const usageRow = (label: string, usage: Usage) => (
    <div className="profile-usage" key={label}>
      <div className="profile-usage__heading">
        <span>{label}</span>
        <span>{t('profilePage.settings.usageValue', usage)}</span>
      </div>
      <progress
        className="profile-usage__bar"
        value={Math.min(usage.used, usage.limit)}
        max={Math.max(usage.limit, 1)}
        aria-label={label}
      />
    </div>
  )

  return (
    <div className="profile-settings">
      <button
        type="button"
        className="profile-settings__backdrop"
        onClick={onClose}
        aria-label={t('profilePage.settings.close')}
      />
      <aside
        className="profile-settings__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-settings-title"
      >
        <header className="profile-settings__header">
          <div>
            <span className="profile-eyebrow">{t('profilePage.settings.eyebrow')}</span>
            <h2 id="profile-settings-title">{t('profilePage.settings.title')}</h2>
          </div>
          <ProfileButton
            variant="icon"
            onClick={onClose}
            aria-label={t('profilePage.settings.close')}
          >
            ×
          </ProfileButton>
        </header>

        <section className="profile-settings__section">
          <h3>{t('profilePage.settings.account')}</h3>
          <dl className="profile-settings__account">
            <dt>{t('profilePage.settings.email')}</dt>
            <dd>{email}</dd>
          </dl>
          <ProfileButton disabled title={t('profilePage.actions.preparing')}>
            {t('profilePage.settings.changePassword')}
            <span>{t('profilePage.actions.preparing')}</span>
          </ProfileButton>
        </section>

        <section className="profile-settings__section">
          <h3>{t('profilePage.settings.plan')}</h3>
          {planLoading ? (
            <p className="profile-settings__muted">{t('profilePage.loading')}</p>
          ) : planError ? (
            <p className="profile-settings__error" role="alert">{planError}</p>
          ) : plan ? (
            <>
              <p className="profile-settings__plan-name">{plan.name}</p>
              {usageRow(t('profilePage.settings.booths'), boothUsage)}
              {usageRow(t('profilePage.settings.photos'), photoUsage)}
              {usageRow(t('profilePage.settings.duration'), durationUsage)}
              <div className="profile-settings__plan-actions">
                <ProfileButton variant="outline" onClick={onViewPlans}>
                  {t('profilePage.settings.viewPlans')}
                </ProfileButton>
                <ProfileButton onClick={onManagePlan} disabled={portalLoading}>
                  {portalLoading
                    ? t('profilePage.settings.billingLoading')
                    : t('profilePage.settings.manageBilling')}
                </ProfileButton>
              </div>
              {billingError && (
                <p className="profile-settings__error" role="alert">{billingError}</p>
              )}
            </>
          ) : null}
        </section>

        <section className="profile-settings__section">
          <h3>{t('profilePage.settings.language')}</h3>
          <div className="profile-language-list">
            {supportedLanguages.map((language) => (
              <button
                type="button"
                key={language}
                className="profile-language"
                aria-pressed={currentLanguage === language}
                onClick={() => void changeProfileLanguage(language)}
              >
                {t(`language.${language}`)}
              </button>
            ))}
          </div>
        </section>

        <section className="profile-settings__section profile-settings__session">
          <h3>{t('profilePage.settings.session')}</h3>
          <ProfileButton variant="danger" onClick={onLogout}>
            {t('profilePage.settings.logout')}
          </ProfileButton>
        </section>
      </aside>
    </div>
  )
}
