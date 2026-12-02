import { useTranslation } from 'react-i18next'
import ProfileButton from './ProfileButton'

export type ProfileExhibitionCardData = {
  id: string
  title: string
  category: string | null
  isPublic: boolean
  imageUrl: string | null
  score: number | null
  remainingDays: number | null
}

type ProfileExhibitionCardProps = {
  exhibition: ProfileExhibitionCardData
  isOwnProfile: boolean
  onOpen: () => void
}

export default function ProfileExhibitionCard({
  exhibition,
  isOwnProfile,
  onOpen,
}: ProfileExhibitionCardProps) {
  const { t } = useTranslation()
  const categoryKey = exhibition.category?.toLowerCase()
  const templateLabel = categoryKey === 'dream' ? 'DREAM' : 'GALLERY'

  return (
    <article className="profile-exhibition-card">
      <button
        type="button"
        className="profile-exhibition-card__visual"
        onClick={onOpen}
        aria-label={t('profilePage.card.openExhibition', { title: exhibition.title })}
      >
        {exhibition.imageUrl ? (
          <img
            className="profile-exhibition-card__image"
            src={exhibition.imageUrl}
            alt=""
            loading="lazy"
          />
        ) : (
          <span className="profile-exhibition-card__image-fallback" aria-hidden="true" />
        )}
        <span className="profile-exhibition-card__shade" aria-hidden="true" />
        <span className="profile-exhibition-card__copy">
          <span className="profile-exhibition-card__title">{exhibition.title}</span>
          <span className="profile-exhibition-card__status">
            <span
              className={`profile-status-dot${exhibition.isPublic ? ' is-public' : ''}`}
              aria-hidden="true"
            />
            {exhibition.isPublic
              ? t('profilePage.card.public')
              : t('profilePage.card.private')}
            <span className="profile-exhibition-card__template">{templateLabel}</span>
          </span>
          <span className="profile-exhibition-card__details">
            {exhibition.score !== null && (
              <span>
                {t('profilePage.card.score')} {exhibition.score}
              </span>
            )}
            {exhibition.remainingDays !== null && (
              <span>
                {t('profilePage.card.daysRemaining', {
                  count: exhibition.remainingDays,
                })}
              </span>
            )}
          </span>
        </span>
      </button>
      {isOwnProfile && (
        <div className="profile-exhibition-card__actions">
          <ProfileButton
            className="profile-card-action"
            disabled
            title={t('profilePage.actions.preparing')}
          >
            {t('profilePage.card.edit')}
            <span>{t('profilePage.actions.preparing')}</span>
          </ProfileButton>
          <ProfileButton
            className="profile-card-action"
            disabled
            title={t('profilePage.actions.preparing')}
          >
            {exhibition.isPublic
              ? t('profilePage.card.makePrivate')
              : t('profilePage.card.makePublic')}
            <span>{t('profilePage.actions.preparing')}</span>
          </ProfileButton>
        </div>
      )}
    </article>
  )
}
