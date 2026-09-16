import { useNavigate, useParams } from 'react-router-dom'
import '../styles/pages/categorySelectPage.css'

export default function CategorySelectPage() {
  const navigate = useNavigate()
  const { country } = useParams<{ country: string }>()

  const handleCategorySelect = (category: 'Gallery' | 'Dream') => {
    navigate(`/country/${country}/category/${category}`)
  }

  const handleBack = () => {
    navigate(-1)
  }

  return (
    <div className="category-select-page">
      <div className="category-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
      </div>

      <header className="page-header">
        <button className="back-btn" onClick={handleBack}>
          ← 戻る
        </button>
        <h1>展示タイプを選択</h1>
        <div className="spacer"></div>
      </header>

      <main className="category-content">
        <div className="category-selector">
          <div
            className="category-option gallery"
            onClick={() => handleCategorySelect('Gallery')}
          >
            <div className="category-visual">
              <img
                src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=600"
                alt="Gallery"
              />
              <div className="category-overlay"></div>
            </div>
            <div className="category-text">
              <h2>Gallery</h2>
              <p className="category-type">現実型</p>
              <p className="category-desc">
                美術館・ギャラリーのような主流の写真展示。落ち着いた環境で、作品の細部を丁寧に鑑賞できます。
              </p>
              <button className="select-btn">選択する</button>
            </div>
          </div>

          <div
            className="category-option dream"
            onClick={() => handleCategorySelect('Dream')}
          >
            <div className="category-visual">
              <img
                src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=600"
                alt="Dream"
              />
              <div className="category-overlay"></div>
            </div>
            <div className="category-text">
              <h2>Dream</h2>
              <p className="category-type">幻想型</p>
              <p className="category-desc">
                光・空間・音が織りなす幻想的な没入型展示。光に包まれ、作品の世界に完全に浸ることができます。
              </p>
              <button className="select-btn">選択する</button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}