import { useEffect, useRef, type RefObject } from 'react'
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

let geojsonCache: Record<string, any> = {}

export default function useEarthGlobe(canvasRef: RefObject<HTMLCanvasElement | null>) {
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

  const updateCountryOutline = async (countryId: Country) => {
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
    const scene = new THREE.Scene()
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000)
    camera.position.z = 2.8

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(bounds.width))
      const height = Math.max(1, Math.round(bounds.height))
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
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

    window.addEventListener('resize', resizeCanvas)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resizeCanvas)
      renderer.dispose()
    }
  }, [canvasRef])

  const selectCountry = (countryId: Country) => {
    const coords = COUNTRY_COORDS[countryId]
    if (!coords) return false

    rotateEarthTo(coords.lat, coords.lng)
    updateCountryOutline(countryId)
    return true
  }

  return selectCountry
}
