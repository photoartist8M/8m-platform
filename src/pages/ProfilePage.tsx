import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import ProfileButton from '../components/ui/ProfileButton'
import ProfileExhibitionCard, {
  type ProfileExhibitionCardData,
} from '../components/ui/ProfileExhibitionCard'
import ProfileLightbox, {
  type ProfileLightboxPhoto,
} from '../components/ui/ProfileLightbox'
import ProfileNewExhibitionCard from '../components/ui/ProfileNewExhibitionCard'
import ProfileSettingsPanel from '../components/ui/ProfileSettingsPanel'
import ProfileTabs, { type ProfileTabId } from '../components/ui/ProfileTabs'
import ProfileWorkTile from '../components/ui/ProfileWorkTile'
import { useAuth } from '../hooks/useAuth'
import { useEntitlements } from '../hooks/useEntitlements'
import type { User } from '../lib/supabase'
import { supabase } from '../lib/supabase'
import './profilePage.css'

type ProfileRecord = Pick<
  User,
  'id' | 'profile_name' | 'avatar_url' | 'bio' | 'status' | 'created_at'
> & {
  email?: string | null
}

type ProfileExhibition = {
  id: string
  title: string | null
  category: string | null
  country: string | null
  is_public: boolean
  created_at: string | null
  like_count: number | null
}

type ProfilePhoto = {
  exhibition_id: string
  image_url: string
  title: string | null
  order_index: number
}

type ProfilePageError = 'load' | 'notFound'

const EMPTY_EXHIBITIONS: ProfileExhibition[] = []
const EMPTY_PHOTOS: ProfilePhoto[] = []

type ProfilePageData = {
  profileId: string
  profile: ProfileRecord | null
  exhibitions: ProfileExhibition[]
  photos: ProfilePhoto[]
  error: ProfilePageError | null
  loadedAt: number
}

const getCreatedTime = (date: string | null) => (date ? Date.parse(date) : 0)

const getRemainingDays = (createdAt: string | null, duration: number, now: number) => {
  if (!createdAt || duration <= 0) return null
  const expiresAt = Date.parse(createdAt) + duration * 24 * 60 * 60 * 1000
  if (Number.isNaN(expiresAt)) return null
  return Math.max(0, Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000)))
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { profileId: routeProfileId } = useParams<{ profileId: string }>()
  const { t } = useTranslation()
  const { user, loading: authLoading, logout } = useAuth()
  const { plan, subscription, loading: planLoading, error: planError } = useEntitlements()
  const profileId = routeProfileId ?? user?.id
  const isOwnProfile = Boolean(user && profileId === user.id)
  const [pageData, setPageData] = useState<ProfilePageData | null>(null)
  const currentPage = pageData?.profileId === profileId ? pageData : null
  const profile = currentPage?.profile ?? null
  const exhibitions = currentPage?.exhibitions ?? EMPTY_EXHIBITIONS
  const photos = currentPage?.photos ?? EMPTY_PHOTOS
  const pageLoading =
    (authLoading && !routeProfileId) || Boolean(profileId && !currentPage)
  const pageError = currentPage?.error ?? (profileId ? null : 'notFound')
  const [activeTab, setActiveTab] = useState<ProfileTabId>('exhibitions')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null)
  const [portalLoading, setPortalLoading] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)

  useEffect(() => {
    if (!routeProfileId && !authLoading && !user) {
      navigate('/login', { replace: true })
    }
  }, [authLoading, navigate, routeProfileId, user])

  useEffect(() => {
    if (authLoading && !routeProfileId) return
    if (!profileId) return

    let cancelled = false

    const loadProfile = async () => {
      let profileData: ProfileRecord | null = null
      if (isOwnProfile && user) {
        profileData = user
      } else {
        const { data, error } = await supabase
          .from('users')
          .select('id, profile_name, avatar_url, bio, status, created_at')
          .eq('id', profileId)
          .maybeSingle()

        if (cancelled) return
        if (error) {
          setPageData({
            profileId,
            profile: null,
            exhibitions: [],
            photos: [],
            error: 'load',
            loadedAt: Date.now(),
          })
          return
        }
        profileData = data as ProfileRecord | null
      }

      if (!profileData) {
        setPageData({
          profileId,
          profile: null,
          exhibitions: [],
          photos: [],
          error: 'notFound',
          loadedAt: Date.now(),
        })
        return
      }

      let exhibitionQuery = supabase
        .from('exhibition_spaces')
        .select('id, title, category, country, is_public, created_at, like_count')
        .eq('user_id', profileId)

      if (!isOwnProfile) {
        exhibitionQuery = exhibitionQuery.eq('is_public', true)
      }

      const { data: exhibitionData, error: exhibitionError } = await exhibitionQuery
        .order('created_at', { ascending: true })

      if (cancelled) return
      if (exhibitionError) {
        setPageData({
          profileId,
          profile: null,
          exhibitions: [],
          photos: [],
          error: 'load',
          loadedAt: Date.now(),
        })
        return
      }

      const profileExhibitions = (exhibitionData ?? []) as ProfileExhibition[]
      let profilePhotos: ProfilePhoto[] = []
      if (profileExhibitions.length > 0) {
        const { data: photoData, error: photoError } = await supabase
          .from('media')
          .select('exhibition_id, image_url, title, order_index')
          .in('exhibition_id', profileExhibitions.map((exhibition) => exhibition.id))
          .order('order_index', { ascending: true })

        if (cancelled) return
        if (photoError) {
          setPageData({
            profileId,
            profile: null,
            exhibitions: [],
            photos: [],
            error: 'load',
            loadedAt: Date.now(),
          })
          return
        }
        profilePhotos = (photoData ?? []) as ProfilePhoto[]
      }

      if (cancelled) return
      setPageData({
        profileId,
        profile: profileData,
        exhibitions: profileExhibitions,
        photos: profilePhotos,
        error: null,
        loadedAt: Date.now(),
      })
    }

    void loadProfile()
    return () => {
      cancelled = true
    }
  }, [authLoading, isOwnProfile, profileId, routeProfileId, user])

  const photoItems = useMemo<ProfileLightboxPhoto[]>(() => {
    const exhibitionTitles = new Map(
      exhibitions.map((exhibition) => [exhibition.id, exhibition.title || '']),
    )
    return photos.map((photo) => ({
      exhibitionId: photo.exhibition_id,
      imageUrl: photo.image_url,
      title: photo.title || exhibitionTitles.get(photo.exhibition_id) || '',
      exhibitionTitle: exhibitionTitles.get(photo.exhibition_id) || '',
    }))
  }, [exhibitions, photos])

  const coverExhibition = exhibitions[0]
  const coverPhoto = coverExhibition
    ? photos.find((photo) => photo.exhibition_id === coverExhibition.id)
    : undefined
  const orderedExhibitions = [...exhibitions].sort(
    (first, second) => getCreatedTime(second.created_at) - getCreatedTime(first.created_at),
  )

  const maxPhotosInExhibition = exhibitions.reduce((maximum, exhibition) => {
    const count = photos.filter((photo) => photo.exhibition_id === exhibition.id).length
    return Math.max(maximum, count)
  }, 0)
  const longestDurationUsed = exhibitions.reduce((maximum, exhibition) => {
    const elapsedDays = exhibition.created_at
      ? Math.max(
          0,
          Math.floor(((currentPage?.loadedAt ?? 0) - Date.parse(exhibition.created_at)) / 86400000),
        )
      : 0
    return Math.max(maximum, Math.min(elapsedDays, plan?.exhibition_days ?? 0))
  }, 0)

  const handleManagePlan = async () => {
    setBillingError(null)
    if (!subscription?.stripe_customer_id) {
      navigate('/plans')
      return
    }

    setPortalLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke<{ url: string }>(
        'create-portal-session',
      )
      if (error) throw error
      if (!data?.url) throw new Error(t('profilePage.settings.portalUrlMissing'))
      window.location.assign(data.url)
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : t('profilePage.settings.portalError'))
      setPortalLoading(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const handleLightboxClose = useCallback(() => setActivePhotoIndex(null), [])
  const handleLightboxNavigate = useCallback(
    (direction: -1 | 1) => {
      setActivePhotoIndex((current) => {
        if (current === null || photoItems.length === 0) return current
        return (current + direction + photoItems.length) % photoItems.length
      })
    },
    [photoItems.length],
  )
  const handleOpenExhibition = useCallback(
    (exhibitionId: string) => {
      setActivePhotoIndex(null)
      navigate(`/exhibition/${exhibitionId}`)
    },
    [navigate],
  )

  const countryName = coverExhibition
    ? t(`countries.${coverExhibition.country?.toLowerCase()}`, {
        defaultValue: coverExhibition.country || '',
      })
    : ''
  const countryCode = coverExhibition?.country?.toUpperCase() || ''
  const details = [
    countryName
      ? { label: t('profilePage.about.location'), value: countryName }
      : null,
    coverExhibition?.category
      ? {
          label: t('profilePage.about.field'),
          value: t(`categories.${coverExhibition.category.toLowerCase()}`, {
            defaultValue: coverExhibition.category,
          }),
        }
      : null,
    profile?.created_at
      ? {
          label: t('profilePage.about.started'),
          value: String(new Date(profile.created_at).getFullYear()),
        }
      : null,
  ].filter((detail): detail is { label: string; value: string } => Boolean(detail))

  if (pageLoading || (authLoading && !routeProfileId)) {
    return (
      <main className="profile-page profile-page--loading">
        <p className="profile-loading" role="status">{t('profilePage.loading')}</p>
      </main>
    )
  }

  if (pageError || !profile) {
    return (
      <main className="profile-page profile-page--message">
        <section className="profile-message">
          <p className="profile-eyebrow">{t('profilePage.eyebrow')}</p>
          <h1>{pageError === 'notFound' ? t('profilePage.notFound') : t('profilePage.loadError')}</h1>
          <ProfileButton variant="outline" onClick={() => navigate('/')}>
            {t('profilePage.backHome')}
          </ProfileButton>
        </section>
      </main>
    )
  }

  const profileTabs = {
    exhibitions: t('profilePage.tabs.exhibitions'),
    works: t('profilePage.tabs.works'),
    about: t('profilePage.tabs.about'),
  }

  return (
    <main className="profile-page">
      <div className="profile-cover">
        {coverPhoto && (
          <img
            className="profile-cover__image"
            src={coverPhoto.image_url}
            alt=""
            loading="lazy"
          />
        )}
        <span className="profile-cover__vignette" aria-hidden="true" />
      </div>

      <div className="profile-shell">
        <header className="profile-identity">
          <div className="profile-avatar">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" loading="lazy" />
            ) : (
              <span aria-hidden="true">
                {(profile.profile_name || t('profilePage.fallbackName')).slice(0, 1)}
              </span>
            )}
          </div>
          <div className="profile-identity__copy">
            <p className="profile-eyebrow">
              {countryCode || profile.status?.toUpperCase() || t('profilePage.eyebrow')}
            </p>
            <h1>{profile.profile_name || t('profilePage.fallbackName')}</h1>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          </div>
          <div className="profile-identity__actions">
            {isOwnProfile ? (
              <>
                <ProfileButton
                  variant="outline"
                  onClick={() => navigate('/create-exhibition')}
                >
                  {t('profilePage.actions.create')}
                </ProfileButton>
                <ProfileButton onClick={() => navigate('/profile/edit')}>
                  {t('profilePage.actions.editProfile')}
                </ProfileButton>
                <ProfileButton
                  variant="icon"
                  className="profile-settings-trigger"
                  onClick={() => setSettingsOpen(true)}
                  aria-label={t('profilePage.actions.settings')}
                  title={t('profilePage.actions.settings')}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
                    <path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3H3.7a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 0 1 3.6 0V4a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" />
                  </svg>
                </ProfileButton>
              </>
            ) : (
              <>
                <ProfileButton variant="outline" disabled>
                  {t('profilePage.actions.follow')}
                  <span>{t('profilePage.actions.preparing')}</span>
                </ProfileButton>
                <ProfileButton disabled>
                  {t('profilePage.actions.share')}
                  <span>{t('profilePage.actions.preparing')}</span>
                </ProfileButton>
              </>
            )}
          </div>
        </header>

        <section className="profile-stats" aria-label={t('profilePage.stats.label')}>
          <div>
            <strong>{exhibitions.length}</strong>
            <span>{t('profilePage.stats.exhibitions')}</span>
          </div>
          <div>
            <strong>{photos.length}</strong>
            <span>{t('profilePage.stats.photos')}</span>
          </div>
        </section>

        <ProfileTabs
          activeTab={activeTab}
          labels={profileTabs}
          onChange={setActiveTab}
          ariaLabel={t('profilePage.tabs.label')}
        />

        <section
          className="profile-tab-panel"
          id={`profile-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`profile-tab-${activeTab}`}
          tabIndex={0}
        >
          {activeTab === 'exhibitions' && (
            orderedExhibitions.length > 0 ? (
              <div className="profile-exhibition-grid">
                {orderedExhibitions.map((exhibition) => {
                  const card: ProfileExhibitionCardData = {
                    id: exhibition.id,
                    title: exhibition.title || t('profilePage.card.untitled'),
                    category: exhibition.category,
                    isPublic: exhibition.is_public,
                    imageUrl:
                      photos.find((photo) => photo.exhibition_id === exhibition.id)?.image_url ??
                      null,
                    score: exhibition.like_count,
                    remainingDays:
                      isOwnProfile && plan
                      ? getRemainingDays(
                          exhibition.created_at,
                          plan.exhibition_days,
                          currentPage?.loadedAt ?? 0,
                        )
                        : null,
                  }
                  return (
                    <ProfileExhibitionCard
                      key={exhibition.id}
                      exhibition={card}
                      isOwnProfile={isOwnProfile}
                      onOpen={() => navigate(`/exhibition/${exhibition.id}`)}
                    />
                  )
                })}
                {isOwnProfile && (
                  <ProfileNewExhibitionCard
                    onClick={() => navigate('/create-exhibition')}
                  />
                )}
              </div>
            ) : (
              <div className="profile-empty">
                <p className="profile-eyebrow">{t('profilePage.empty.exhibitionsEyebrow')}</p>
                <h2>{t('profilePage.empty.exhibitionsTitle')}</h2>
                <p>{t('profilePage.empty.exhibitionsDescription')}</p>
                {isOwnProfile && (
                  <ProfileButton
                    variant="outline"
                    onClick={() => navigate('/create-exhibition')}
                  >
                    {t('profilePage.actions.create')}
                  </ProfileButton>
                )}
              </div>
            )
          )}

          {activeTab === 'works' && (
            photoItems.length > 0 ? (
              <div className="profile-work-grid">
                {photos.map((photo, index) => {
                  const exhibitionTitle =
                    exhibitions.find((item) => item.id === photo.exhibition_id)?.title ||
                    t('profilePage.card.untitled')
                  return (
                    <ProfileWorkTile
                      key={`${photo.exhibition_id}-${photo.order_index}-${photo.image_url}`}
                      imageUrl={photo.image_url}
                      title={photo.title || exhibitionTitle}
                      exhibitionTitle={exhibitionTitle}
                      onClick={() => setActivePhotoIndex(index)}
                    />
                  )
                })}
              </div>
            ) : (
              <div className="profile-empty">
                <p className="profile-eyebrow">{t('profilePage.empty.worksEyebrow')}</p>
                <h2>{t('profilePage.empty.worksTitle')}</h2>
                <p>{t('profilePage.empty.worksDescription')}</p>
              </div>
            )
          )}

          {activeTab === 'about' && (
            details.length > 0 ? (
              <dl className="profile-about-list">
                {details.map((detail) => (
                  <div key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="profile-empty">
                <p className="profile-eyebrow">{t('profilePage.empty.aboutEyebrow')}</p>
                <h2>{t('profilePage.empty.aboutTitle')}</h2>
                <p>{t('profilePage.empty.aboutDescription')}</p>
              </div>
            )
          )}
        </section>
      </div>

      <ProfileSettingsPanel
        open={settingsOpen && isOwnProfile}
        email={profile.email || ''}
        plan={plan}
        planLoading={planLoading}
        planError={planError}
        boothUsage={{ used: exhibitions.length, limit: plan?.max_booths ?? 1 }}
        photoUsage={{ used: maxPhotosInExhibition, limit: plan?.max_images ?? 1 }}
        durationUsage={{
          used: longestDurationUsed,
          limit: plan?.exhibition_days ?? 1,
        }}
        portalLoading={portalLoading}
        billingError={billingError}
        onClose={() => setSettingsOpen(false)}
        onManagePlan={() => void handleManagePlan()}
        onViewPlans={() => navigate('/plans')}
        onLogout={() => void handleLogout()}
      />

      {activePhotoIndex !== null && (
        <ProfileLightbox
          photos={photoItems}
          activeIndex={activePhotoIndex}
          onClose={handleLightboxClose}
          onNavigate={handleLightboxNavigate}
          onOpenExhibition={handleOpenExhibition}
        />
      )}
    </main>
  )
}
