import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import ProfileButton from './ProfileButton'

export type ProfileLightboxPhoto = {
  exhibitionId: string
  imageUrl: string
  title: string
  exhibitionTitle: string
}

type ProfileLightboxProps = {
  photos: ProfileLightboxPhoto[]
  activeIndex: number
  onClose: () => void
  onNavigate: (direction: -1 | 1) => void
  onOpenExhibition: (exhibitionId: string) => void
}

export default function ProfileLightbox({
  photos,
  activeIndex,
  onClose,
  onNavigate,
  onOpenExhibition,
}: ProfileLightboxProps) {
  const { t } = useTranslation()
  const photo = photos[activeIndex]

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        onNavigate(-1)
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        onNavigate(1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose, onNavigate])

  if (!photo) return null

  return (
    <div
      className="profile-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t('profilePage.lightbox.title')}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <ProfileButton
        variant="icon"
        className="profile-lightbox__close"
        onClick={onClose}
        aria-label={t('profilePage.lightbox.close')}
      >
        ×
      </ProfileButton>
      <ProfileButton
        variant="icon"
        className="profile-lightbox__previous"
        onClick={() => onNavigate(-1)}
        aria-label={t('profilePage.lightbox.previous')}
      >
        ←
      </ProfileButton>
      <figure className="profile-lightbox__figure">
        <img src={photo.imageUrl} alt={photo.title} loading="lazy" />
        <figcaption>
          <strong>{photo.title}</strong>
          <span>{photo.exhibitionTitle}</span>
          <span className="profile-lightbox__count" aria-live="polite">
            {activeIndex + 1} / {photos.length}
          </span>
          <ProfileButton
            variant="outline"
            className="profile-lightbox__exhibition-link"
            onClick={() => onOpenExhibition(photo.exhibitionId)}
          >
            {t('profilePage.lightbox.enterExhibition')}
          </ProfileButton>
        </figcaption>
      </figure>
      <ProfileButton
        variant="icon"
        className="profile-lightbox__next"
        onClick={() => onNavigate(1)}
        aria-label={t('profilePage.lightbox.next')}
      >
        →
      </ProfileButton>
    </div>
  )
}
