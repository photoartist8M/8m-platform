import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { mockCountries, getFeaturedExhibitions } from '../data/mockData'
import '../styles/pages/topPage.css'

// 国ごとの緯度・経度データ（画像・モックデータの国に合わせて調整）
const COUNTRY_COORDS: Record<string, { lat: number; lng: number }> = {
  JAPAN: { lat: 35.6762, lng: 139.6503 },
  USA: { lat: 37.0902, lng: -95.7129 },
  FRANCE: { lat: 46.2276, lng: 2.2137 },
  UK: { lat: 55.3781, lng: -3.436 },
}

export default function TopPage() {
  const navigate = useNavigate()
  const [activeCountry, setActiveCountry] = useState('JAPAN')
  const featuredExhibitions = getFeaturedExhibitions()

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
const earthRef = useRef<THREE.Mesh | null>(null)
const cloudsRef = useRef<THREE.Mesh | null>(null)

const countryOutlineRef = useRef<THREE.Group | null>(null)

  // 1. Three.js 3D地球のセットアップ
  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
    camera.position.z = 2.8

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const textureLoader = new THREE.TextureLoader()

    // --- ① 地球本体（夜景・地表） ---
    const earthGeo = new THREE.SphereGeometry(1, 64, 64)
    // 高精細テクスチャ（NASA公開画像等）
    const earthMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
    const bumpMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-topology.png')

const earthMat = new THREE.MeshStandardMaterial({
  map: earthMap,
  bumpMap: bumpMap,
  bumpScale: 0.05,

  roughness: 0.65,
  metalness: 0.05,

  // 地球そのものにごく薄い青い発光を加える
  emissive: new THREE.Color(0x123b68),
  emissiveIntensity: 0.22,
})
    const earth = new THREE.Mesh(earthGeo, earthMat)
    earthRef.current = earth
    scene.add(earth)
    
// ======================================================
// 地球の周囲に広がる「大気の光」
// 輪郭線ではなく、柔らかな光の霞をCanvasで生成
// ======================================================

const glowCanvas = document.createElement('canvas')
glowCanvas.width = 512
glowCanvas.height = 512

const glowContext = glowCanvas.getContext('2d')

if (glowContext) {
  const centerX = 256
  const centerY = 256

  const gradient = glowContext.createRadialGradient(
    centerX,
    centerY,
    120,
    centerX,
    centerY,
    256
  )

  // 中心は強くしすぎない
  gradient.addColorStop(0.0, 'rgba(80, 180, 255, 0.00)')
  gradient.addColorStop(0.42, 'rgba(70, 170, 255, 0.08)')
  gradient.addColorStop(0.62, 'rgba(50, 150, 255, 0.22)')
  gradient.addColorStop(0.78, 'rgba(30, 110, 255, 0.18)')
  gradient.addColorStop(1.0, 'rgba(0, 60, 180, 0.00)')

  glowContext.fillStyle = gradient
  glowContext.fillRect(0, 0, 512, 512)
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

// 地球より少し大きくする
atmosphereGlow.scale.set(2.75, 2.75, 1)

// カメラから見て地球の後ろに置く
atmosphereGlow.position.set(0, 0, -0.08)

scene.add(atmosphereGlow)
    // --- ② 雲の層 ---
    const cloudGeo = new THREE.SphereGeometry(1.015, 64, 64)
    const cloudMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-clouds.png')
const cloudMat = new THREE.MeshStandardMaterial({
  map: cloudMap,
  transparent: true,
  opacity: 0.32,
  blending: THREE.AdditiveBlending,

  // 雲を少し青白く発光させる
  emissive: new THREE.Color(0x4fa9ff),
  emissiveIntensity: 0.35,

  roughness: 0.8,
  metalness: 0.0,
})
    const clouds = new THREE.Mesh(cloudGeo, cloudMat)
    cloudsRef.current = clouds
    scene.add(clouds)

    // --- ③ 大気のエフェクト（フレネルシェーダー） ---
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

    // --- ④ ライティング ---
    const ambientLight = new THREE.AmbientLight(0x333355, 1.2)
    scene.add(ambientLight)

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.5)
    sunLight.position.set(5, 3, 5)
    scene.add(sunLight)

    // 初期位置（日本）へ回転設定
    rotateEarthTo(35.6762, 139.6503, 0)

    // レンダリングループ
    let animationFrameId: number
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      // 雲を地球より少し早く自転させる
      if (cloudsRef.current) {
        cloudsRef.current.rotation.y += 0.0003
      }

      renderer.render(scene, camera)
    }
    animate()

    // 画面リサイズ対応
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
      renderer.dispose()
    }
  }, [])
const COUNTRY_GEOJSON_NAMES: Record<string, string> = {
  JAPAN: 'Japan',
  USA: 'United States of America',
  FRANCE: 'France',
  UK: 'United Kingdom',
}

const latLngToVector3 = (
  lat: number,
  lng: number,
  radius = 1.025
) => {
  const phi = (90 - lat) * Math.PI / 180
  const theta = (lng + 180) * Math.PI / 180

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  )
}

const loadCountryOutline = async (countryId: string) => {
  if (!countryOutlineRef.current) return

  // 以前の国境線を削除
  while (countryOutlineRef.current.children.length > 0) {
    const child = countryOutlineRef.current.children[0]

    if (child instanceof THREE.Line) {
      child.geometry.dispose()

      if (Array.isArray(child.material)) {
        child.material.forEach((material) => material.dispose())
      } else {
        child.material.dispose()
      }
    }

    countryOutlineRef.current.remove(child)
  }

  const geoJsonName = COUNTRY_GEOJSON_NAMES[countryId]

  if (!geoJsonName) return

  const response = await fetch(
    'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson'
  )

  if (!response.ok) {
    console.error('国境データを取得できませんでした')
    return
  }

  const geojson = await response.json()

  const feature = geojson.features.find(
    (item: any) =>
      item.properties.ADMIN === geoJsonName
  )

  if (!feature) {
    console.warn(`国境データが見つかりません: ${countryId}`)
    return
  }

  const geometry = feature.geometry

  const polygons =
    geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.coordinates

  polygons.forEach((polygon: any) => {
    polygon.forEach((ring: any) => {
      const points: THREE.Vector3[] = []

      ring.forEach(([lng, lat]: [number, number]) => {
        points.push(
          latLngToVector3(lat, lng)
        )
      })

      if (points.length < 2) return

      const geometry =
        new THREE.BufferGeometry().setFromPoints(points)

      const material =
        new THREE.LineBasicMaterial({
          color: 0xffd27d,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })

      const line =
        new THREE.Line(geometry, material)

      countryOutlineRef.current?.add(line)
    })
  })
}
  // 2. 緯度経度から地球の3D回転角を計算＆GSAPで滑らかに回転
  const rotateEarthTo = (lat: number, lng: number, duration = 1.8) => {
    if (!earthRef.current) return

    // 緯度・経度をThree.jsの回転角(ラジアン)に変換
    const phi = (90 - lat) * (Math.PI / 180)
    const theta = (lng + 180) * (Math.PI / 180)

    const targetX = phi - Math.PI / 2
    const targetY = -theta

    // GSAPで滑らかにアニメーション
    gsap.to(earthRef.current.rotation, {
      x: targetX,
      y: targetY,
      duration: duration,
      ease: 'power2.inOut',
    })

    if (cloudsRef.current) {
      gsap.to(cloudsRef.current.rotation, {
        x: targetX,
        y: targetY,
        duration: duration,
        ease: 'power2.inOut',
      })
    }
  }

  // 国選択ハンドラー（選択＋回転移動）
  const handleCountryCardSelect = (countryId: string) => {
    setActiveCountry(countryId)
    const coords = COUNTRY_COORDS[countryId]
    if (coords) {
      rotateEarthTo(coords.lat, coords.lng)
    }
  }

  const handleCountrySelect = () => navigate('/country')
  const handleExhibitionClick = (exhibitionId: string) => navigate(`/exhibition/${exhibitionId}`)

  return (
    <div className="top-page">
      {/* 3D地球用 Canvas */}
      <canvas ref={canvasRef} className="earth-canvas" />

      <div className="top-background" aria-hidden="true">
        <div className="ambient ambient-one"></div>
        <div className="ambient ambient-two"></div>
        <div className="ambient ambient-three"></div>
      </div>

      <header className="top-header">
        <div className="top-header-content">
          <div className="logo">
            <span className="logo-text">8M</span>
            <span className="logo-sub">infinity moment</span>
          </div>
          <nav className="header-nav" aria-label="メインナビゲーション">
            <button className="search-btn" aria-label="展示を探す">⌕ <span>展示を探す</span></button>
            <button className="notice-btn">お知らせ</button>
            <span className="nav-divider" aria-hidden="true"></span>
            <button className="menu-btn">≡ メニュー</button>
          </nav>
        </div>
      </header>

      <main className="top-content">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-logo"><span>8M</span></div>
            <p className="hero-mark">infinity moment</p>
            <h1 className="hero-title">写真が<em>空間</em>になる。</h1>
            <p className="hero-subtitle">世界の写真展を、体験しよう。</p>
          </div>
        </section>

        <section className="region-section content-width">
          <div className="section-heading center-heading">
            <span>EXPLORE BY COUNTRY / REGION</span>
            <h2>国・地域から探す</h2>
          </div>
          <div className="region-carousel">
            <button className="circle-control" aria-label="前の地域">‹</button>
            <div className="region-list">
              {mockCountries.map((country) => (
                <button
                  className={`region-card ${activeCountry === country.id ? 'selected' : ''}`}
                  key={country.id}
                  onClick={() => handleCountryCardSelect(country.id)}
                >
                  <img src={country.image} alt={country.name} />
                  <span className="image-shade"></span>
                  <span className="region-name">{country.name}<small>{country.nameEn}</small></span>
                </button>
              ))}
            </div>
            <button className="circle-control" aria-label="次の地域">›</button>
          </div>
        </section>

        <section className="discover-section content-width">
          <div className="section-heading center-heading">
            <span>EXPLORE EXHIBITIONS</span>
            <h2>展示を探す</h2>
          </div>
          <div className="feature-grid">
            <button className="feature-card gallery" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1578321272176-a70b6a4e7e0c?w=1000" alt="暗いギャラリーの展示" />
              <span className="feature-overlay"></span>
              <span className="feature-text"><strong>Gallery</strong><small>現実型</small><em>美術館・ギャラリーのような<br />主流の写真展示</em></span>
              <span className="feature-arrow">↗</span>
            </button>
            <button className="feature-card dream" onClick={handleCountrySelect}>
              <img src="https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1000" alt="幻想的な没入型展示" />
              <span className="feature-overlay"></span>
              <span className="feature-text"><strong>Dream</strong><small>幻想型</small><em>光・空間・音が織りなす<br />幻想的な没入型展示</em></span>
              <span className="feature-arrow">↗</span>
            </button>
          </div>
        </section>

        <section className="featured-section content-width">
          <div className="featured-header">
            <div className="section-heading"><span>FEATURED EXHIBITIONS</span><h2>注目の展示</h2></div>
            <a className="view-all" href="#featured-exhibitions">すべて見る →</a>
          </div>
          <div className="exhibition-grid" id="featured-exhibitions">
            {featuredExhibitions.map((exhibition) => (
              <button className="exhibition-card" key={exhibition.id} onClick={() => handleExhibitionClick(exhibition.id)}>
                <div className="exhibition-image"><img src={exhibition.thumbnailImage} alt={exhibition.title} /><span></span></div>
                <div className="exhibition-copy"><h3>{exhibition.title}</h3><p>{exhibition.titleEn}</p><b>{exhibition.artist}</b></div>
                <div className="card-meta"><span>⌖ {exhibition.location}</span><span>◉ {exhibition.viewCount}</span><span>◷ {exhibition.viewingTime} min</span></div>
              </button>
            ))}
          </div>
        </section>

        <section className="create-section">
          <div className="create-orbit" aria-hidden="true"></div>
          <span className="create-symbol">✦</span>
          <h2>あなたの写真展を、世界に。</h2>
          <p>8Mで、あなたの3D写真展をつくりましょう。</p>
          <button className="primary-button" onClick={handleCountrySelect}>写真展をつくる <span>→</span></button>
        </section>
      </main>

      <footer className="top-footer"><span>© 2026 8M / infinity moment</span><span>写真は、無限の瞬間。</span></footer>
    </div>
  )
}