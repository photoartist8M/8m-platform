type SectionLabelProps = {
  eyebrow: string
  title: string
  id?: string
  className?: string
}

export default function SectionLabel({
  eyebrow,
  title,
  id,
  className = '',
}: SectionLabelProps) {
  return (
    <div id={id} className={`top-section-label ${className}`.trim()}>
      <div className="top-section-label__copy">
        <span className="top-section-label__eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      <span className="top-section-label__line" aria-hidden="true" />
    </div>
  )
}
