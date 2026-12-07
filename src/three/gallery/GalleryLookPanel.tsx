import { useTranslation } from 'react-i18next'
import { FRAME_LINES, LIGHTING, WALL_TONES, withLook, type FrameLine, type GalleryLook, type Lighting, type WallTone } from './galleryLook'
import './GalleryLookPanel.css'

type Props = {
  look: GalleryLook
  onChange: (next: GalleryLook) => void
}

const wallKeys = Object.keys(WALL_TONES) as WallTone[]
const frameKeys = Object.keys(FRAME_LINES) as FrameLine[]
const lightingKeys = Object.keys(LIGHTING) as Lighting[]

export default function GalleryLookPanel({ look, onChange }: Props) {
  const { t } = useTranslation()
  const update = (patch: Partial<Omit<GalleryLook, 'templateVersion'>>) => onChange(withLook(look, patch))

  return (
    <section className="gallery-look-panel" aria-label="空間の見た目">
      <div className="glp-group">
        <p className="glp-label">壁の色</p>
        <div className="glp-swatches">
          {wallKeys.map((key) => {
            const tone = WALL_TONES[key]
            const active = look.wallTone === key
            return (
              <button
                key={key}
                type="button"
                className={`glp-swatch${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => update({ wallTone: key })}
              >
                <span className="glp-chip" style={{ background: tone.css }} aria-hidden="true" />
                <span className="glp-text">{t(tone.nameKey)}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="glp-group">
        <p className="glp-label">額縁</p>
        <div className="glp-options">
          {frameKeys.map((key) => (
            <button
              key={key}
              type="button"
              className={`glp-option${look.frameLine === key ? ' is-active' : ''}`}
              aria-pressed={look.frameLine === key}
              onClick={() => update({ frameLine: key })}
            >
              {t(FRAME_LINES[key].nameKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="glp-group">
        <p className="glp-label">マット（写真の周囲の余白）</p>
        <div className="glp-options">
          <button
            type="button"
            className={`glp-option${look.mat ? ' is-active' : ''}`}
            aria-pressed={look.mat}
            onClick={() => update({ mat: true })}
          >
            あり
          </button>
          <button
            type="button"
            className={`glp-option${!look.mat ? ' is-active' : ''}`}
            aria-pressed={!look.mat}
            onClick={() => update({ mat: false })}
          >
            なし
          </button>
        </div>
      </div>

      <div className="glp-group">
        <p className="glp-label">照明</p>
        <div className="glp-options">
          {lightingKeys.map((key) => (
            <button
              key={key}
              type="button"
              className={`glp-option${look.lighting === key ? ' is-active' : ''}`}
              aria-pressed={look.lighting === key}
              onClick={() => update({ lighting: key })}
            >
              {t(LIGHTING[key].nameKey)}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}