import { useTranslation } from 'react-i18next'

type ProfileNewExhibitionCardProps = {
  onClick: () => void
}

export default function ProfileNewExhibitionCard({
  onClick,
}: ProfileNewExhibitionCardProps) {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      className="profile-new-exhibition"
      onClick={onClick}
    >
      <span aria-hidden="true">＋</span>
      <span>{t('profilePage.actions.newExhibition')}</span>
    </button>
  )
}
