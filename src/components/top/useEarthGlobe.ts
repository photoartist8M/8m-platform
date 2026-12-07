import { useCallback, useEffect, useRef, type RefObject } from 'react'
import * as THREE from 'three'
import { gsap } from 'gsap'
import type { Country } from '../../types'

const COUNTRY_COORDS: Record<Country, { lat: number; lng: number }> = {
  JAPAN: { lat: 35.6762, lng: 139.6503 },
  USA: { lat: 37.0902, lng: -95.7129 },
  UK: { lat: 55.3781, lng: -3.436 },
  GERMANY: { lat: 51.1657, lng: 10.4515 },
  FRANCE: { lat: 46.2276, lng: 2.2137 },
  ITALY: { lat: 41.8719, lng: 12.5674 },
  SPAIN: { lat: 40.4637, lng: -3.7492 },
  CANADA: { lat: 56.1304, lng: -106.3468 },
  AUSTRALIA: { lat: -25.2744, lng: 133.7751 },
  NETHERLANDS: { lat: 52.1326, lng: 5.2913 },
}

const COUNTRY_GEOJSON_NAMES: Record<Country, string> = {
  JAPAN: 'Japan',
  USA: 'United States of America',
  UK: 'United Kingdom',
  GERMANY: 'Germany',
  FRANCE: 'France',
  ITALY: 'Italy',
  SPAIN: 'Spain',
  CANADA: 'Canada',
  AUSTRALIA: 'Australia',
  NETHERLANDS: 'Netherlands',
}

type GeoJsonRing = number[][]
type GeoJsonPolygon = GeoJsonRing[]
type GeoJsonGeometry =
  | { type: 'Polygon'; coordinates: GeoJsonPolygon }
  | { type: 'MultiPolygon'; coordinates: GeoJsonPolygon[] }
type GeoJsonCountryFeature = {
  geometry: GeoJsonGeometry
  properties: { ADMIN?: string; NAME?: string }
}
type GeoJsonFeatureCollection = { features: GeoJsonCountryFeature[] }

const geojsonCache: Record<string, GeoJsonCountryFeature> = {}
let geojsonCollectionPromise: Promise<GeoJsonFeatureCollection> | null = null

const loadCountryFeature = async (countryId: Country): Promise<GeoJsonCountryFeature> => {
  const countryName = COUNTRY_GEOJSON_NAMES[countryId]
  const cachedFeature = geojsonCache[countryName]
  if (cachedFeature) return cachedFeature

  if (!geojsonCollectionPromise) {
    geojsonCollectionPromise = fetch(
      'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson'
    )
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to load country boundaries: ${response.status}`)
        return response.json() as Promise<GeoJsonFeatureCollection>
      })
      .catch((error: unknown) => {
        geojsonCollectionPromise = null
        throw error
      })
  }

  const data = await geojsonCollectionPromise
  const feature = data.features.find((item) =>
    item.properties.ADMIN === countryName || item.properties.NAME === countryName
  )
  if (!feature) throw new Error(`Country boundary not found: ${countryName}`)

  geojsonCache[countryName] = feature
  return feature
}

const drawCountryGlow = (
  context: CanvasRenderingContext2D,
  feature: GeoJsonCountryFeature,
  ambient: boolean,
) => {
  const polygons = feature.geometry.type === 'Polygon'
    ? [feature.geometry.coordinates]
    : feature.geometry.coordinates
  const fillAlpha = ambient ? 0.035 : 0.35
  const strokes = ambient
    ? [
        { width: 16, alpha: 0.01, blur: 20 },
        { width: 8, alpha: 0.025, blur: 10 },
        { width: 3, alpha: 0.06, blur: 4 },
      ]
    : [
        { width: 16, alpha: 0.12, blur: 20 },
        { width: 8, alpha: 0.25, blur: 10 },
        { width: 3, alpha: 0.6, blur: 4 },
      ]

  context.save()
  context.lineJoin = 'round'
  context.lineCap = 'round'

  for (const polygon of polygons) {
    context.beginPath()
    for (const ring of polygon) {
      ring.forEach((point, index) => {
        if (point.length < 2) return
        const x = ((point[0] + 180) / 360) * context.canvas.width
        const y = ((90 - point[1]) / 180) * context.canvas.height
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.closePath()
    }

    context.fillStyle = `rgba(130,185,255,${fillAlpha})`
    context.fill('evenodd')
    for (const stroke of strokes) {
      context.shadowColor = `rgba(130,185,255,${stroke.alpha})`
      context.shadowBlur = stroke.blur
      context.lineWidth = stroke.width
      context.strokeStyle = `rgba(130,185,255,${stroke.alpha})`
      context.stroke()
    }
  }

  context.restore()
}

export default function useEarthGlobe(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  countriesWithExhibitions: ReadonlySet<Country>,
) {
  const earthRef = useRef<THREE.Group | null>(null)
  const cloudsRef = useRef<THREE.Mesh | null>(null)
  const countryOutlineGroupRef = useRef<THREE.Group | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const selectedGlowMaterialRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const ambientGlowMaterialRef = useRef<THREE.MeshBasicMaterial | null>(null)
  const selectedGlowTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const ambientGlowTextureRef = useRef<THREE.CanvasTexture | null>(null)
  const selectedGlowContextRef = useRef<CanvasRenderingContext2D | null>(null)
  const ambientGlowContextRef = useRef<CanvasRenderingContext2D | null>(null)
  const selectedGlowOpacityRef = useRef({ value: 0 })
  const glowRevealTweenRef = useRef<gsap.core.Tween | null>(null)
  const glowSequenceRef = useRef(0)
  const outlineSequenceRef = useRef(0)
  const lowPerformanceRef = useRef(false)

  const createCountryOutline = (geojsonFeature: GeoJsonCountryFeature): THREE.Group => {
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

    const polygons = geometry.type === 'Polygon'
      ? [geometry.coordinates]
      : geometry.coordinates
    for (const polygon of polygons) {
      for (const ring of polygon) {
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

  const updateCountryOutline = async (countryId: Country) => {
    const outlineGroup = countryOutlineGroupRef.current
    if (!sceneRef.current || !outlineGroup) return

    const sequence = ++outlineSequenceRef.current
    outlineGroup.clear()

    try {
      const countryFeature = await loadCountryFeature(countryId)
      if (sequence !== outlineSequenceRef.current || countryOutlineGroupRef.current !== outlineGroup) return
      outlineGroup.add(createCountryOutline(countryFeature))
    } catch (error) {
      console.error('Error updating country outline:', error)
    }
  }

  const updateCountryGlow = useCallback((countryId: Country, rotationDuration = 1.8) => {
    const selectedContext = selectedGlowContextRef.current
    const ambientContext = ambientGlowContextRef.current
    const selectedTexture = selectedGlowTextureRef.current
    const ambientTexture = ambientGlowTextureRef.current
    if (!selectedContext || !ambientContext || !selectedTexture || !ambientTexture) return

    const sequence = ++glowSequenceRef.current
    gsap.killTweensOf(selectedGlowOpacityRef.current)
    glowRevealTweenRef.current?.kill()
    gsap.to(selectedGlowOpacityRef.current, {
      value: 0,
      duration: 0.4,
      ease: 'power1.out',
    })

    let textureReady = false
    let rotationReady = false
    const revealWhenReady = () => {
      if (
        !textureReady ||
        !rotationReady ||
        sequence !== glowSequenceRef.current ||
        !sceneRef.current
      ) return
      gsap.to(selectedGlowOpacityRef.current, {
        value: 0.35,
        duration: 0.4,
        ease: 'power1.out',
      })
    }

    glowRevealTweenRef.current = gsap.delayedCall(Math.max(0, rotationDuration - 0.4), () => {
      rotationReady = true
      revealWhenReady()
    })

    void Promise.all([
      loadCountryFeature(countryId),
      ...Array.from(countriesWithExhibitions)
        .filter((country) => country !== countryId)
        .map(loadCountryFeature),
    ])
      .then(([selectedFeature, ...ambientFeatures]) => {
        if (sequence !== glowSequenceRef.current || !sceneRef.current) return

        selectedContext.clearRect(0, 0, selectedContext.canvas.width, selectedContext.canvas.height)
        drawCountryGlow(selectedContext, selectedFeature, false)
        ambientContext.clearRect(0, 0, ambientContext.canvas.width, ambientContext.canvas.height)
        ambientFeatures.forEach((feature) => drawCountryGlow(ambientContext, feature, true))
        selectedTexture.needsUpdate = true
        ambientTexture.needsUpdate = true
        textureReady = true
        revealWhenReady()
      })
      .catch((error: unknown) => {
        console.error('Error updating country glow:', error)
      })
  }, [countriesWithExhibitions])

  function rotateEarthTo(lat: number, lng: number, duration = 1.8) {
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

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const selectedGlowOpacity = selectedGlowOpacityRef.current
    const scene = new THREE.Scene()
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000)
    const baseCameraDistance = 2.8

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
    const quality = typeof deviceMemory === 'number' && deviceMemory <= 4 ? 'low' : 'high'
    lowPerformanceRef.current = quality === 'low'
    let updateStarDistribution: (() => void) | null = null

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(bounds.width))
      const height = Math.max(1, Math.round(bounds.height))
      const minDimension = Math.min(width, height)
      const legacyCanvasScale = Math.min(
        1040 / minDimension,
        (window.innerHeight * 1.18) / minDimension,
        (window.innerWidth * 1.5) / minDimension,
      )
      const legacyCanvasSize = minDimension * legacyCanvasScale
      const heightScale = height / legacyCanvasSize
      camera.position.z = Math.sqrt(1 + heightScale ** 2 * (baseCameraDistance ** 2 - 1))
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      scene.position.y = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.06
      updateStarDistribution?.()
    }
    resizeCanvas()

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

    const earthMesh = new THREE.Mesh(earthGeo, earthMat)
    const earthGroup = new THREE.Group()
    earthRef.current = earthGroup
    earthGroup.add(earthMesh)
    scene.add(earthGroup)

    const cloudsGeo = new THREE.SphereGeometry(1.008, 64, 64)
    const cloudsMat = new THREE.MeshStandardMaterial({
      transparent: true,
      opacity: 0.4,
      roughness: 0.8,
      metalness: 0,
    })

    cloudsRef.current = new THREE.Mesh(cloudsGeo, cloudsMat)
    earthMesh.add(cloudsRef.current)

    const starsGeo = new THREE.BufferGeometry()
    const starsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.02,
      transparent: true,
      opacity: 0.6,
    })

    updateStarDistribution = () => {
      const { width, height } = canvas.getBoundingClientRect()
      const starWidth = 100 * (width / Math.max(1, height))
      const starsVertices = []
      for (let i = 0; i < 10000; i++) {
        const x = (Math.random() - 0.5) * starWidth
        const y = (Math.random() - 0.5) * 100
        const z = (Math.random() - 0.5) * 100
        starsVertices.push(x, y, z)
      }
      starsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(starsVertices), 3))
    }
    updateStarDistribution()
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

    const selectedGlowCanvas = document.createElement('canvas')
    selectedGlowCanvas.width = 2048
    selectedGlowCanvas.height = 1024
    selectedGlowContextRef.current = selectedGlowCanvas.getContext('2d')

    const ambientGlowCanvas = document.createElement('canvas')
    ambientGlowCanvas.width = 2048
    ambientGlowCanvas.height = 1024
    ambientGlowContextRef.current = ambientGlowCanvas.getContext('2d')

    const selectedGlowTexture = new THREE.CanvasTexture(selectedGlowCanvas)
    selectedGlowTexture.colorSpace = THREE.SRGBColorSpace
    selectedGlowTextureRef.current = selectedGlowTexture
    const ambientGlowTexture = new THREE.CanvasTexture(ambientGlowCanvas)
    ambientGlowTexture.colorSpace = THREE.SRGBColorSpace
    ambientGlowTextureRef.current = ambientGlowTexture

    const glowGeometry = new THREE.SphereGeometry(1.009, 64, 64)
    const countryGlowGroup = new THREE.Group()

    const selectedGlowMaterial = new THREE.MeshBasicMaterial({
      map: selectedGlowTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
    selectedGlowMaterialRef.current = selectedGlowMaterial
    const selectedGlow = new THREE.Mesh(glowGeometry, selectedGlowMaterial)
    selectedGlow.renderOrder = 1
    countryGlowGroup.add(selectedGlow)

    const ambientGlowMaterial = new THREE.MeshBasicMaterial({
      map: ambientGlowTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      side: THREE.FrontSide,
    })
    ambientGlowMaterialRef.current = ambientGlowMaterial
    const ambientGlow = new THREE.Mesh(glowGeometry, ambientGlowMaterial)
    ambientGlow.renderOrder = 1
    countryGlowGroup.add(ambientGlow)
    earthGroup.add(countryGlowGroup)

    selectedGlowOpacity.value = 0
    rotateEarthTo(37.0902, -95.7129, 0)
    updateCountryOutline('USA')
    updateCountryGlow('USA', 0)

    let animationFrameId: number
    const pulseStartTime = performance.now()
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate)

      if (cloudsRef.current) {
        cloudsRef.current.rotation.y += 0.0003
      }

      const pulse = lowPerformanceRef.current
        ? 1
        : 0.85 - Math.cos(((performance.now() - pulseStartTime) / 2500) * Math.PI * 2) * 0.15
      if (selectedGlowMaterialRef.current) {
        selectedGlowMaterialRef.current.opacity = selectedGlowOpacity.value * pulse
      }
      if (ambientGlowMaterialRef.current) {
        ambientGlowMaterialRef.current.opacity = lowPerformanceRef.current ? 0 : pulse
      }

      renderer.render(scene, camera)
    }
    animate()

    window.addEventListener('resize', resizeCanvas)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
      gsap.killTweensOf(selectedGlowOpacity)
      selectedGlowTexture.dispose()
      ambientGlowTexture.dispose()
      glowGeometry.dispose()
      selectedGlowMaterial.dispose()
      ambientGlowMaterial.dispose()
      selectedGlowContextRef.current = null
      ambientGlowContextRef.current = null
      selectedGlowTextureRef.current = null
      ambientGlowTextureRef.current = null
      selectedGlowMaterialRef.current = null
      ambientGlowMaterialRef.current = null
      countryOutlineGroupRef.current = null
      sceneRef.current = null
      renderer.dispose()
    }
  }, [canvasRef, countriesWithExhibitions, updateCountryGlow])

  const selectCountry = (countryId: Country) => {
    const coords = COUNTRY_COORDS[countryId]
    if (!coords) return false

    rotateEarthTo(coords.lat, coords.lng)
    updateCountryOutline(countryId)
    updateCountryGlow(countryId)
    return true
  }

  return selectCountry
}
