import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { mockCountries, getFeaturedExhibitions } from '../data/mockData'
import '../styles/pages/topPage.css'

// 国ごとの緯度・経度データ
const COUNTRY_COORDS: Record<string, { lat: number; lng: number }> = {
  JAPAN: { lat: 35.6762, lng: 139.6503 },
  USA: { lat: 37.0902, lng: -95.7129 },
  FRANCE: { lat: 46.2276, lng: 2.2137 },
  UK: { lat: 55.3781, lng: -3.436 },
}

// GeoJSONの国名へのマッピング
const COUNTRY_GEOJSON_NAMES: Record<string, string> = {
  JAPAN: 'Japan',
  USA: 'United States of America',
  FRANCE: 'France',
  UK: 'United Kingdom',
}

// GeoJSONデータキャッシュ
let geojsonCache: Record<string, any> = {}

export default function TopPage() {
  const navigate = useNavigate()
  const [activeCountry, setActiveCountry] = useState('JAPAN')
  const featuredExhibitions = getFeaturedExhibitions()

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const earthRef = useRef<THREE.Mesh | null>(null)
  const cloudsRef = useRef<THREE.Mesh | null>(null)
  const countryOutlineGroupRef = useRef<THREE.Group | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)

  // ========================
  // 国の輪郭線を描画（ラインのみ）
  // ========================
  const createCountryOutline = (geojsonFeature: any): THREE.Group => {
    const group = new THREE.Group()

    if (!geojsonFeature || !geojsonFeature.geometry) return group

    const geometry = geojsonFeature.geometry
    const radius = 1.02

    // Glow マテリアル（外側の薄い光）
    const glowMaterial = new THREE.LineBasicMaterial({
      color: 0xffd27d,
      opacity: 0.28,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      linewidth: 2,
    })

    // Core マテリアル（内側の金色ライン）
    const coreMaterial = new THREE.LineBasicMaterial({
      color: 0xffd27d,
      opacity: 0.95,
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
        
        // GeoJSONの座標をそのまま使う（補間なし）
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
          // Glow レイヤー
          const glowGeo = new THREE.BufferGeometry().setFromPoints(points)
          const glowLine = new THREE.Line(glowGeo, glowMaterial.clone())
          group.add(glowLine)

          // Core レイヤー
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

    console.log(`✓ Created outline with ${lineCount} line pairs`)

    // フェードインアニメーション
    group.children.forEach((line, idx) => {
      const mat = (line as THREE.Line).material as THREE.LineBasicMaterial
      const isGlow = idx % 2 === 0  // Glowは偶数インデックス
      const targetOpacity = isGlow ? 0.28 : 0.95
      
      mat.opacity = 0
      gsap.to(mat, {
        opacity: targetOpacity,
        duration: 1.0,
        ease: 'power2.out',
      })
    })

    return group
  }

  // ========================
  // 国の輪郭線を更新
  // ========================
  const updateCountryOutline = async (countryId: string) => {
    if (!sceneRef.current || !countryOutlineGroupRef.current) return

    // 前のアウトラインを削除
    countryOutlineGroupRef.current.clear()

    const geojsonCountryName = COUNTRY_GEOJSON_NAMES[countryId]
    if (!geojsonCountryName) {
      console.error(`No GeoJSON name for ${countryId}`)
      return
    }

    try {
      let countryFeature = geojsonCache[geojsonCountryName]
      
      if (!countryFeature) {
        console.log(`Fetching GeoJSON for ${geojsonCountryName}...`)
        
        const response = await fetch(
          'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson'
        )
        
        if (!response.ok) {
          console.error('Failed to fetch GeoJSON')
          return
        }

        const data = await response.json()
        
        countryFeature = data.features.find((f: any) => 
          f.properties.ADMIN === geojsonCountryName || 
          f.properties.NAME === geojsonCountryName
        )

        if (!countryFeature) {
          console.error(`Country not found: ${geojsonCountryName}`)
          return
        }

        geojsonCache[geojsonCountryName] = countryFeature
        console.log(`✓ Cached ${geojsonCountryName}`)
      }

      // ラインを生成
      const outlineGroup = createCountryOutline(countryFeature)
      countryOutlineGroupRef.current.add(outlineGroup)
    } catch (error) {
      console.error('Error updating country outline:', error)
    }
  }

  // 1. Three.js 3D地球のセットアップ
  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const scene = new THREE.Scene()
    sceneRef.current = scene
    
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000)
    camera.position.z = 2.8

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const textureLoader = new THREE.TextureLoader()

    // --- ① 地球本体 ---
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
    const earth = new THREE.Mesh(earthGeo, earthMat)
    earthRef.current = earth
    scene.add(earth)
    
    // --- ② 大気 Glow ---
    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = 512
    glowCanvas.height = 512

    const glowContext = glowCanvas.getContext('2d')

    if (glowContext) {
      const centerX = 256
      const centerY = 256

      const gradient = glowContext.createRadialGradient(
        centerX, centerY, 120,
        centerX, centerY, 256
      )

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
    atmosphereGlow.scale.set(2.75, 2.75, 1)
    atmosphereGlow.position.set(0, 0, -0.08)
    scene.add(atmosphereGlow)
    
    // --- ③ 雲の層 ---
    const cloudGeo = new THREE.SphereGeometry(1.015, 64, 64)
    const cloudMap = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-clouds.png')
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      emissive: new THREE.Color(0x4fa9ff),
      emissiveIntensity: 0.35,
      roughness: 0.8,
      metalness: 0.0,
    })
    const clouds = new THREE.Mesh(cloudGeo, cloudMat)
    cloudsRef.current = clouds
    scene.add(clouds)

    // --- ④ 大気エフェクト ---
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

    // --- ⑤ ライティング ---
    const ambientLight = new THREE.AmbientLight(0x333355, 1.2)
    scene.add(ambientLight)

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.5)
    sunLight.position.set(5, 3, 5)
    scene.add(sunLight)

    // --- ⑥ 国の輪郭線グループを作成 ---
    const countryOutlineGroup = new THREE.Group()
    countryOutlineGroupRef.current = countryOutlineGroup
    scene.add(countryOutlineGroup)

    // 初期化（日本）
    rotateEarthTo(35.6762, 139.6503, 0)
    updateCountryOutline('JAPAN')

    // レンダリングループ
    let animationFrameId: number
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      if (cloudsRef.current) {
        cloudsRef.current.rotation.y += 0.0003
      }

      renderer.render(scene, camera)
    }
    animate()

    // リサイズ対応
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

  // 2. 国の中心方向への回転（指定座標を正面中央に向ける）
  const rotateEarthTo = (lat: number, lng: number, duration = 1.8) => {
    if (!earthRef.current) return

    // 緯度(lat)をX軸回転、経度(lng)をY軸回転に対応させて正面中央に配置
    const targetY = -(lng + 90) * (Math.PI / 180)
    const targetX = lat * (Math.PI / 180)

    // Earth の回転
    gsap.to(earthRef.current.rotation, {
      x: targetX,
      y: targetY,
      z: 0,
      duration: duration,
      ease: 'power2.inOut',
    })

    // Clouds の回転
    if (cloudsRef.current) {
      gsap.to(cloudsRef.current.rotation, {
        x: targetX,
        y: targetY,
        z: 0,
        duration: duration,
        ease: 'power2.inOut',
      })
    }

    // Country Outline の回転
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

  // 国選択ハンドラー
  const handleCountryCardSelect = (countryId: string) => {
    setActiveCountry(countryId)
    const coords = COUNTRY_COORDS[countryId]
    if (coords) {
      rotateEarthTo(coords.lat, coords.lng)
      updateCountryOutline(countryId)
    }
  }

  const handleCountrySelect = () => navigate('/country')
  const handleExhibitionClick = (exhibitionId: string) => navigate(`/exhibition/${exhibitionId}`)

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