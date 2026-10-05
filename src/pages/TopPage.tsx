import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supportedLanguages, type SupportedLanguage } from '../i18n'
import { useAuth } from '../hooks/useAuth'
import * as THREE from 'three'
import { gsap } from 'gsap'
import {
  mockCountries,
  mockExhibitions,
  getFeaturedExhibitions,
} from '../data/mockData'
import '../styles/pages/topPage.css'

const COUNTRY_COORDS: Record<string, { lat: number; lng: number }> = {
  JAPAN: { lat: 35.6762, lng: 139.6503 },
  USA: { lat: 37.0902, lng: -95.7129 },
  UK: { lat: 55.3781, lng: -3.436 },
  GERMANY: { lat: 51.1657, lng: 10.4515 },
  AUSTRALIA: { lat: -25.2744, lng: 133.7751 },
  FRANCE: { lat: 46.2276, lng: 2.2137 },
  ITALY: { lat: 41.8719, lng: 12.5674 },
  NETHERLANDS: { lat: 52.1326, lng: 5.2913 },
}

const COUNTRY_GEOJSON_NAMES: Record<string, string> = {
  JAPAN: 'Japan',
  USA: 'United States of America',
  UK: 'United Kingdom',
  GERMANY: 'Germany',
  AUSTRALIA: 'Australia',
  FRANCE: 'France',
  ITALY: 'Italy',
  NETHERLANDS: 'Netherlands',
}

let geojsonCache: Record<string, any> = {}

const neonStyles = {
  logoText: {
    fontFamily: "'Playfair Display', serif",
    textShadow: '0 0 8px #ffffff, 0 0 20px #c0c0ff, 0 0 40px #0099ff, 0 0 80px #0055ff, 0 0 120px #0033cc',
    color: '#e8e8ff',
  },
  logoSub: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff, 0 0 30px #0066ff',
  },
  heroLogo: {
    fontFamily: "'Playfair Display', serif",
    textShadow: '0 0 10px #ffffff, 0 0 25px #c0c0ff, 0 0 50px #0099ff, 0 0 100px #0055ff',
    color: '#e8e8ff',
  },
  heroMark: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff, 0 0 30px #0066ff, 0 0 50px #0055ff',
  },
  heroTitle: {
    textShadow: '0 0 10px #fff, 0 0 20px #00f0ff, 0 0 40px #00f0ff, 0 0 60px #00aaff, 0 0 100px #0055ff',
  },
  heroTitleEm: {
    textShadow: '0 0 10px #fff, 0 0 20px #00ffcc, 0 0 40px #00ffcc, 0 0 60px #00ffaa',
  },
  heroSubtitle: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff, 0 0 30px #0066ff, 0 0 50px #0055ff',
  },
  sectionTitle: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff, 0 0 30px #0066ff',
  },
  sectionSubtitle: {
    textShadow: '0 0 10px #fff, 0 0 20px #00f0ff, 0 0 40px #00f0ff',
  },
  button: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  countryCard: {
    textShadow: '0 0 8px #fff, 0 0 16px #00e1ff, 0 0 30px #0088ff',
  },
  countryCardSmall: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  categoryTitle: {
    textShadow: '0 0 10px #fff, 0 0 20px #0059ff, 0 0 40px #0084ff, 0 0 60px #0099ff',
  },
  categoryLabel: {
    textShadow: '0 0 8px #00b7ff, 0 0 16px #00c8ff',
  },
  arrow: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  featuredTitle: {
    textShadow: '0 0 10px #fff, 0 0 20px #00f0ff, 0 0 40px #00f0ff',
  },
  featuredArtist: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  meta: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  ctaTitle: {
    fontFamily: "'Playfair Display', serif",
    textShadow: '0 0 10px #ffffff, 0 0 25px #c0c0ff, 0 0 50px #0099ff, 0 0 100px #0055ff',
    color: '#e8e8ff',
  },
  ctaText: {
    textShadow: '0 0 8px #00ffff, 0 0 16px #00c8ff',
  },
  footer: {
    textShadow: '0 0 8px #006eff, 0 0 16px #00c8ff',
  },
}

export default function TopPage() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
 const [activeCountry, setActiveCountry] = useState('USA')
  const [menuOpen, setMenuOpen] = useState(false)
  const [noticeOpen, setNoticeOpen] = useState(false)
  const resolvedLanguage = i18n.resolvedLanguage?.split('-')[0]
  const currentLanguage = supportedLanguages.includes(resolvedLanguage as SupportedLanguage)
    ? resolvedLanguage as SupportedLanguage
    : 'ja'
  const featuredExhibitions = getFeaturedExhibitions()

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const earthRef = useRef<THREE.Mesh | null>(null)
  const cloudsRef = useRef<THREE.Mesh | null>(null)
  const countryOutlineGroupRef = useRef<THREE.Group | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)

  const createCountryOutline = (geojsonFeature: any): THREE.Group => {
    const group = new THREE.Group()
    if (!geojsonFeature || !geojsonFeature.geometry) return group

    const geometry = geojsonFeature.geometry
    const radius = 1.02

    const superGlowMaterial = new THREE.LineBasicMaterial({
      color: 0xffff88,
      opacity: 0.7,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      linewidth: 4,
    })

    const glowMaterial = new THREE.LineBasicMaterial({
      color: 0xffff44,
      opacity: 0.6,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      linewidth: 2.5,
    })

    const coreMaterial = new THREE.LineBasicMaterial({
      color: 0xffff00,
      opacity: 1.0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      linewidth: 1,
    })

    let lineCount = 0

    const processPolygon = (coordinates: any[][], depth: number = 0) => {
      if (!Array.isArray(coordinates) || coordinates.length === 0) return

      if (depth === 0 && geometry.type === 'MultiPolygon') {
        for (const polygon of coordinates) {
          processPolygon(polygon, depth + 1)
        }
        return
      }

      for (const ring of coordinates) {
        if (!Array.isArray(ring) || ring.length < 2) continue

        const points: THREE.Vector3[] = []

        for (const coord of ring) {
          if (!Array.isArray(coord) || coord.length < 2) continue

          const lng = coord[0]
          const lat = coord[1]

          const phi = (90 - lat) * (Math.PI / 180)
          const theta = (lng + 180) * (Math.PI / 180)

          const x = -radius * Math.sin(phi) * Math.cos(theta)
          const y = radius * Math.cos(phi)
          const z = radius * Math.sin(phi) * Math.sin(theta)

          points.push(new THREE.Vector3(x, y, z))
        }

        if (points.length > 1) {
          const superGlowGeo = new THREE.BufferGeometry().setFromPoints(points)
          const superGlowLine = new THREE.Line(superGlowGeo, superGlowMaterial.clone())
          group.add(superGlowLine)

          const glowGeo = new THREE.BufferGeometry().setFromPoints(points)
          const glowLine = new THREE.Line(glowGeo, glowMaterial.clone())
          group.add(glowLine)

          const coreGeo = new THREE.BufferGeometry().setFromPoints(points)
          const coreLine = new THREE.Line(coreGeo, coreMaterial.clone())
          group.add(coreLine)

          lineCount++
        }
      }
    }

    if (geometry.type === 'Polygon') {
      processPolygon(geometry.coordinates, 0)
    } else if (geometry.type === 'MultiPolygon') {
      processPolygon(geometry.coordinates, 0)
    }

    group.children.forEach((line, idx) => {
      const mat = (line as THREE.Line).material as THREE.LineBasicMaterial
      const layerType = idx % 3
      let targetOpacity = 0.7
      
      if (layerType === 1) targetOpacity = 0.6
      if (layerType === 2) targetOpacity = 1.0
      
      mat.opacity = 0
      gsap.to(mat, {
        opacity: targetOpacity,
        duration: 1.0,
        ease: 'power2.out',
      })
    })

    return group
  }

  const updateCountryOutline = async (countryId: string) => {
    if (!sceneRef.current || !countryOutlineGroupRef.current) return

    countryOutlineGroupRef.current.clear()

    const geojsonCountryName = COUNTRY_GEOJSON_NAMES[countryId]
    if (!geojsonCountryName) return

    try {
      let countryFeature = geojsonCache[geojsonCountryName]
      
      if (!countryFeature) {
        const response = await fetch(
          'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson'
        )
        
        if (!response.ok) return

        const data = await response.json()
        
        countryFeature = data.features.find((f: any) => 
          f.properties.ADMIN === geojsonCountryName || 
          f.properties.NAME === geojsonCountryName
        )

        if (!countryFeature) return

        geojsonCache[geojsonCountryName] = countryFeature
      }

      const outlineGroup = createCountryOutline(countryFeature)
      countryOutlineGroupRef.current.add(outlineGroup)
    } catch (error) {
      console.error('Error updating country outline:', error)
    }
  }

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const scene = new THREE.Scene()
    sceneRef.current = scene
    
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
    camera.position.z = 2.8

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const textureLoader = new THREE.TextureLoader()

    const earthGeo = new THREE.SphereGeometry(1, 64, 64)
    const earthMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
    const bumpMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-topology.png')

    const earthMat = new THREE.MeshStandardMaterial({
      map: earthMap,
      bumpMap: bumpMap,
      bumpScale: 0.05,
      roughness: 0.65,
      metalness: 0.05,
      emissive: new THREE.Color(0x123b68),
      emissiveIntensity: 0.22,
    })

    earthRef.current = new THREE.Mesh(earthGeo, earthMat)
    scene.add(earthRef.current)

    const cloudsGeo = new THREE.SphereGeometry(1.008, 64, 64)
    const cloudsMat = new THREE.MeshStandardMaterial({
      transparent: true,
      opacity: 0.4,
      roughness: 0.8,
      metalness: 0,
    })

    cloudsRef.current = new THREE.Mesh(cloudsGeo, cloudsMat)
    earthRef.current.add(cloudsRef.current)

    const starsGeo = new THREE.BufferGeometry()
    const starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.02,
      transparent: true,
      opacity: 0.6,
    })

    const starsVertices = []
    for (let i = 0; i < 10000; i++) {
      const x = (Math.random() - 0.5) * 100
      const y = (Math.random() - 0.5) * 100
      const z = (Math.random() - 0.5) * 100
      starsVertices.push(x, y, z)
    }

    starsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(starsVertices), 3))
    const stars = new THREE.Points(starsGeo, starsMat)
    scene.add(stars)

    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = 256
    glowCanvas.height = 256
    const glowCtx = glowCanvas.getContext('2d')
    if (glowCtx) {
      const gradient = glowCtx.createRadialGradient(128, 128, 0, 128, 128, 128)
      gradient.addColorStop(0, 'rgba(100, 200, 255, 0.8)')
      gradient.addColorStop(0.5, 'rgba(0, 150, 255, 0.3)')
      gradient.addColorStop(1, 'rgba(0, 100, 200, 0)')
      glowCtx.fillStyle = gradient
      glowCtx.fillRect(0, 0, 256, 256)
    }

    const glowTexture = new THREE.CanvasTexture(glowCanvas)
    glowTexture.needsUpdate = true

    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

    const atmosphereGlow = new THREE.Sprite(glowMaterial)
    atmosphereGlow.scale.set(2.75, 2.75, 1)
    atmosphereGlow.position.set(0, 0, -0.08)
    scene.add(atmosphereGlow)

    const atmosphereGeo = new THREE.SphereGeometry(1.15, 64, 64)
    const atmosphereMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.6 - dot(vNormal, vec3(0, 0, 1.0)), 2.0);
          gl_FragColor = vec4(0.0, 0.4, 1.0, 1.0) * intensity;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true
    })
    const atmosphere = new THREE.Mesh(atmosphereGeo, atmosphereMat)
    scene.add(atmosphere)

    const ambientLight = new THREE.AmbientLight(0x333355, 1.2)
    scene.add(ambientLight)

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.5)
    sunLight.position.set(5, 3, 5)
    scene.add(sunLight)

    const countryOutlineGroup = new THREE.Group()
    countryOutlineGroupRef.current = countryOutlineGroup
    scene.add(countryOutlineGroup)

rotateEarthTo(37.0902, -95.7129, 0)
updateCountryOutline('USA')

    let animationFrameId: number
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      if (cloudsRef.current) {
        cloudsRef.current.rotation.y += 0.0003
      }

      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight, false)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
    }
  }, [])

  const rotateEarthTo = (lat: number, lng: number, duration = 1.8) => {
    if (!earthRef.current) return

    const targetY = -(lng + 90) * (Math.PI / 180)
    const targetX = lat * (Math.PI / 180)

    gsap.to(earthRef.current.rotation, {
      x: targetX,
      y: targetY,
      z: 0,
      duration: duration,
      ease: 'power2.inOut',
    })

    if (cloudsRef.current) {
      gsap.to(cloudsRef.current.rotation, {
        x: targetX,
        y: targetY,
        z: 0,
        duration: duration,
        ease: 'power2.inOut',
      })
    }

    if (countryOutlineGroupRef.current) {
      gsap.to(countryOutlineGroupRef.current.rotation, {
        x: targetX,
        y: targetY,
        z: 0,
        duration: duration,
        ease: 'power2.inOut',
      })
    }
  }

const handleCountryCardSelect = (countryId: string) => {
  setActiveCountry(countryId)
  const coords = COUNTRY_COORDS[countryId]
  if (coords) {
    rotateEarthTo(coords.lat, coords.lng)
    updateCountryOutline(countryId)
    
    // 地球の回転完了後にカテゴリ選択ページへ遷移
    setTimeout(() => {
      navigate(`/country/${countryId}/category`)
    }, 1800)  // rotateEarthTo の duration と同じ
  }
}
  const handleCountrySelect = () => navigate('/country')
  const handleExhibitionClick = (exhibitionId: string) => navigate(`/exhibition/${exhibitionId}`)

  const handleRegister = () => {
    navigate('/register')
  }

  const handleLogin = () => {
    navigate('/login')
  }

  const handleLogout = () => {
    logout()
  }

  const handleLanguageChange = (language: SupportedLanguage) => {
    window.localStorage.setItem('8m-language', language)
    document.documentElement.lang = language
    void i18n.changeLanguage(language)
  }

  const handleScrollToFeatured = () => {
    setMenuOpen(false)
    document.getElementById('featured-exhibitions')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="top-page">
      <canvas ref={canvasRef} className="earth-canvas" />

      <div className="top-background" aria-hidden="true">
        <div className="ambient ambient-one"></div>
        <div className="ambient ambient-two"></div>
        <div className="ambient ambient-three"></div>
      </div>

      <header className="top-header">
        <div className="top-header-content">
          <div className="logo">
            <span className="logo-text" style={neonStyles.logoText}>8M</span>
            <span className="logo-sub" style={neonStyles.logoSub}>infinity moment</span>
          </div>
          <nav className="header-nav" aria-label={t('header.navigation')}>
            <button className="search-btn" aria-label={t('header.explore')} onClick={handleCountrySelect} style={neonStyles.button}>⌕ <span>{t('header.explore')}</span></button>
            <div className="header-action-wrap">
              <button className="notice-btn" aria-expanded={noticeOpen} onClick={() => { setNoticeOpen((open) => !open); setMenuOpen(false) }} style={neonStyles.button}>{t('header.notice')}</button>
              {noticeOpen && <div className="header-popover notice-popover" role="status">{t('header.noNotices')}</div>}
            </div>
            <span className="nav-divider" aria-hidden="true"></span>

            <label className="language-switch">
              <span className="visually-hidden">{t('header.language')}</span>
              <select
                className="language-selector"
                value={currentLanguage}
                aria-label={t('header.language')}
                onChange={(event) => handleLanguageChange(event.target.value as SupportedLanguage)}
              >
                {supportedLanguages.map((language) => (
                  <option key={language} value={language}>{t(`language.${language}`)}</option>
                ))}
              </select>
            </label>

            {user ? (
<div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
  <button
    onClick={() => navigate('/profile')}
    style={{
      background: 'transparent',
      border: '1px solid #00d9ff',
      color: '#00d9ff',
      padding: '0.5rem 1rem',
      borderRadius: '4px',
      cursor: 'pointer',
      fontSize: '0.9rem',
      fontWeight: '500',
      ...neonStyles.button,
    }}
  >
    👤 {user.profile_name || user.email}
  </button>
  <button 
    onClick={handleLogout}
    style={{
      padding: '0.5rem 1rem',
      background: 'linear-gradient(135deg, #00d9ff, #00ffff)',
      color: '#000',
      border: 'none',
      borderRadius: '4px',
      cursor: 'pointer',
      fontSize: '0.9rem',
      fontWeight: '600',
    }}
  >
    {t('header.logout')}
  </button>
</div>
            ) : (
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  onClick={handleRegister}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'transparent',
                    border: '1px solid #00d9ff',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    color: '#00d9ff',
                    fontSize: '0.9rem',
                    fontWeight: '500',
                  }}
                >
                  {t('header.register')}
                </button>
                <button 
                  onClick={handleLogin}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'linear-gradient(135deg, #00d9ff, #00ffff)',
                    color: '#000',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                  }}
                >
                  {t('header.login')}
                </button>
              </div>
            )}

            <div className="header-action-wrap">
              <button className="menu-btn" aria-expanded={menuOpen} onClick={() => { setMenuOpen((open) => !open); setNoticeOpen(false) }} style={neonStyles.button}>≡ {t('header.menu')}</button>
              {menuOpen && (
                <div className="header-popover menu-popover">
                  <button type="button" onClick={handleCountrySelect}>{t('header.menuExplore')}</button>
                  <button type="button" onClick={handleScrollToFeatured}>{t('header.menuFeatured')}</button>
                  {!user && <button type="button" onClick={() => navigate('/register')}>{t('header.register')}</button>}
                  {!user && <button type="button" onClick={() => navigate('/login')}>{t('header.login')}</button>}
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="top-content">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-logo" style={neonStyles.heroLogo}><span>8M</span></div>
            <p className="hero-mark" style={neonStyles.heroMark}>infinity moment</p>
            <h1 className="hero-title" style={neonStyles.heroTitle}>{t('hero.titleBefore')}<em style={neonStyles.heroTitleEm}>{t('hero.titleEmphasis')}</em>{t('hero.titleAfter')}</h1>
            <p className="hero-subtitle" style={neonStyles.heroSubtitle}>{t('hero.subtitle')}</p>
          </div>
        </section>

        <section className="region-section content-width">
          <div className="section-heading center-heading">
            <span style={neonStyles.sectionTitle}>{t('regions.kicker')}</span>
            <h2 style={neonStyles.sectionSubtitle}>{t('regions.title')}</h2>
          </div>

          <div className="region-list">
            {mockCountries.map((country) => {
              const hasExhibitions = mockExhibitions.some(
                (exhibition) => exhibition.country === country.id
              )

              return (
                <button
                  className={`region-card ${activeCountry === country.id ? 'selected' : ''}`}
                  key={country.id}
                  onClick={() => handleCountryCardSelect(country.id)}
                >
                  <img src={country.image} alt={t(`countries.${country.id.toLowerCase()}`)} />
                  <span className="image-shade"></span>
                  {!hasExhibitions && <span className="coming-soon">{t('common.comingSoon')}</span>}
                  <span className="region-name">
                    <span style={neonStyles.countryCard}>{t(`countries.${country.id.toLowerCase()}`)}</span>
                    <small style={neonStyles.countryCardSmall}>{currentLanguage === 'en' ? country.name : country.nameEn}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <button
            className="world-region-card"
            onClick={() => navigate('/country?region=WORLD')}
          >
            <span className="world-region-symbol">◎</span>
            <span className="world-region-text">
              <strong>{t('regions.worldTitle')}</strong>
              <small>{t('regions.worldExplore')}</small>
            </span>
            <span className="world-region-arrow">→</span>
          </button>
        </section>

        <section className="discover-section content-width">
          <div className="section-heading center-heading">
            <span style={neonStyles.sectionTitle}>{t('discover.kicker')}</span>
            <h2 style={neonStyles.sectionSubtitle}>{t('discover.title')}</h2>
          </div>
          <div className="feature-grid">
            <button className="feature-card gallery" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=1000" alt={t('categories.gallery')} />
              <span className="feature-overlay"></span>
              <span className="feature-text">
                <strong style={neonStyles.categoryTitle}>{t('categories.gallery')}</strong>
                <small style={neonStyles.categoryLabel}>{t('discover.galleryType')}</small>
                <em style={neonStyles.categoryLabel}>{t('discover.galleryDescription').split('\n').map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</em>
              </span>
              <span className="feature-arrow" style={neonStyles.arrow}>↗</span>
            </button>
            <button className="feature-card dream" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1000" alt={t('categories.dream')} />
              <span className="feature-overlay"></span>
              <span className="feature-text">
                <strong style={neonStyles.categoryTitle}>{t('categories.dream')}</strong>
                <small style={neonStyles.categoryLabel}>{t('discover.dreamType')}</small>
                <em style={neonStyles.categoryLabel}>{t('discover.dreamDescription').split('\n').map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</em>
              </span>
              <span className="feature-arrow" style={neonStyles.arrow}>↗</span>
            </button>
          </div>
        </section>

        <section className="featured-section content-width">
          <div className="featured-header">
            <div className="section-heading">
              <span style={neonStyles.sectionTitle}>{t('featured.kicker')}</span>
              <h2 style={neonStyles.sectionSubtitle}>{t('featured.title')}</h2>
            </div>
            <a className="view-all" href="#featured-exhibitions" style={neonStyles.sectionTitle}>{t('featured.viewAll')}</a>
          </div>
          <div className="exhibition-grid" id="featured-exhibitions">
            {featuredExhibitions.map((exhibition) => (
              <button className="exhibition-card" key={exhibition.id} onClick={() => handleExhibitionClick(exhibition.id)}>
                <div className="exhibition-image">
                  <img src={exhibition.thumbnailImage} alt={exhibition.title} />
                  <span></span>
                </div>
                <div className="exhibition-copy">
                  <h3 style={neonStyles.featuredTitle}>{exhibition.title}</h3>
                  <p style={neonStyles.featuredArtist}>{exhibition.titleEn}</p>
                  <b style={neonStyles.featuredArtist}>{exhibition.artist}</b>
                </div>
                <div className="card-meta" style={neonStyles.meta}>
                  <span>⌖ {t('exhibitions.location')}: {exhibition.location}</span>
                  <span>◉ {t('exhibitions.views')}: {exhibition.viewCount}</span>
                  <span>◷ {exhibition.viewingTime} {t('exhibitions.minutes')}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="create-section">
          <div className="create-orbit" aria-hidden="true"></div>
          <span className="create-symbol">✦</span>
          <h2 style={neonStyles.ctaTitle}>{t('create.title')}</h2>
          <p style={neonStyles.ctaText}>{t('create.description')}</p>
          <button className="primary-button" onClick={handleCountrySelect} style={{...neonStyles.button, padding: '1rem 2rem', fontSize: '1rem'}}>{t('create.button')} <span>→</span></button>
        </section>
      </main>

      <footer className="top-footer" style={neonStyles.footer}>
        <span>© 2026 8M / infinity moment</span>
        <span>{t('footer.tagline')}</span>
      </footer>
    </div>
  )
}
