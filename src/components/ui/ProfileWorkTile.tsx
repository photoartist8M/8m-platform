type ProfileWorkTileProps = {
  imageUrl: string
  title: string
  exhibitionTitle: string
  onClick: () => void
}

export default function ProfileWorkTile({
  imageUrl,
  title,
  exhibitionTitle,
  onClick,
}: ProfileWorkTileProps) {
  return (
    <button
      type="button"
      className="profile-work-tile"
      onClick={onClick}
      aria-label={`${title} — ${exhibitionTitle}`}
    >
      <img src={imageUrl} alt="" loading="lazy" />
      <span className="profile-work-tile__shade" aria-hidden="true" />
      <span className="profile-work-tile__caption">
        <strong>{title}</strong>
        <span>{exhibitionTitle}</span>
      </span>
    </button>
  )
}
