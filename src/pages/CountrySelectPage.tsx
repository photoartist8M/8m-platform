import { useNavigate } from 'react-router-dom'
import { mockCountries } from '../data/mockData'
import '../styles/pages/countrySelectPage.css'

export default function CountrySelectPage() {
  const navigate = useNavigate()

  const handleCountryClick = (countryId: string) => {
    navigate(`/country/${countryId}/category`)
  }

  const handleBack = () => {
    navigate(-1)
  }

  return (
    <div className="country-select-page">
      <div className="country-background">
        <div className="gradient-orb gradient-orb-1"></div>
        <div className="gradient-orb gradient-orb-2"></div>
      </div>

      <header className="page-header">
        <button className="back-btn" onClick={handleBack}>
          ← 戻る
        </button>
        <h1>国・地域から探す</h1>
        <div className="spacer"></div>
      </header>

      <main className="country-content">
        <div className="country-grid">
          {mockCountries.map((country) => (
            <div
              key={country.id}
              className="country-card-large"
              onClick={() => handleCountryClick(country.id)}
            >
              <div className="country-image-wrapper">
                <img src={country.image} alt={country.name} />
                <div className="country-overlay"></div>
              </div>
              <div className="country-details">
                <h2>{country.name}</h2>
                <p className="country-name-en">{country.nameEn}</p>
                <p className="country-description">{country.description}</p>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}