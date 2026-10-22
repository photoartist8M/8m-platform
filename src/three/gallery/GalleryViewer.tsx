// src/three/gallery/GalleryViewer.tsx
// Gallery テンプレートの3D表示。配置は layoutEngine の計算結果を使う。
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { computeGalleryLayout, GALLERY_ROOM, GALLERY_RULES, type LayoutResult } from './layoutEngine'
import './GalleryViewer.css'

type Props = {
  images: string[]
}

const MAX_TEXTURE_SIZE = 2048

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // WebGL でテクスチャにするため CORS 許可が必要
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('画像を読み込めませんでした'))
    img.src = url
  })
}

// 表示用に長辺を最大 2048px に縮小してテクスチャ化する
function toTexture(img: HTMLImageElement): THREE.Texture {
  const scale = Math.min(1, MAX_TEXTURE_SIZE / Math.max(img.naturalWidth, img.naturalHeight))
  if (scale === 1) {
    const texture = new THREE.Texture(img)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
    return texture
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// 部屋と作品を組み立て、描画と後片付けの関数を返す
function buildScene(
  container: HTMLDivElement,
  textures: THREE.Texture[],
  layout: LayoutResult,
): () => void {
  const { width: W, depth: D, height: H } = GALLERY_ROOM
  const centerY = GALLERY_RULES.centerHeight

  const width = container.clientWidth
  const height = container.clientHeight
  const aspect = width / height

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf5f6f8)

  // カメラは正面壁を見る位置。縦長の画面では少し下がる（部屋の内側に収める）
  const camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 100)
  const cameraZ = Math.min(D / 2 - 0.1, 2.6 + Math.max(0, 1 - aspect) * 1.5)
  camera.position.set(0, centerY, cameraZ)
  camera.lookAt(0, centerY, -D / 2)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(width, height)
  container.appendChild(renderer.domElement)

  // 照明：柔らかく均一なギャラリー照明
  scene.add(new THREE.AmbientLight(0xffffff, 0.9))
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdedede, 0.6))
  const top = new THREE.DirectionalLight(0xffffff, 0.3)
  top.position.set(0, H, D / 2)
  scene.add(top)

  const disposables: Array<{ dispose: () => void }> = []
  const addMesh = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)
    disposables.push(geometry, material)
    return mesh
  }

  // 床・天井・壁（白）
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: 0.6 })

  const floor = addMesh(new THREE.PlaneGeometry(W, D), floorMaterial)
  floor.rotation.x = -Math.PI / 2

  const ceiling = addMesh(new THREE.PlaneGeometry(W, D), wallMaterial)
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = H

  const front = addMesh(new THREE.PlaneGeometry(W, H), wallMaterial)
  front.position.set(0, H / 2, -D / 2)

  const left = addMesh(new THREE.PlaneGeometry(D, H), wallMaterial)
  left.rotation.y = Math.PI / 2
  left.position.set(-W / 2, H / 2, 0)

  const right = addMesh(new THREE.PlaneGeometry(D, H), wallMaterial)
  right.rotation.y = -Math.PI / 2
  right.position.set(W / 2, H / 2, 0)

  // 額縁と作品（配置エンジンの結果どおりに置く）
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })
  for (const p of layout.placements) {
    const texture = textures[p.index]
    if (!texture) continue
    disposables.push(texture)

    const frame = addMesh(new THREE.BoxGeometry(p.frame.width, p.frame.height, p.frame.depth), frameMaterial)
    frame.position.set(p.framePosition.x, p.framePosition.y, p.framePosition.z)
    frame.rotation.y = p.rotationY

    // 作品は照明の影響を受けず、色味を正確に出す
    const photo = addMesh(
      new THREE.PlaneGeometry(p.photo.width, p.photo.height),
      new THREE.MeshBasicMaterial({ map: texture }),
    )
    photo.position.set(p.photoPosition.x, p.photoPosition.y, p.photoPosition.z)
    photo.rotation.y = p.rotationY
  }

  // 描画は必要なときだけ行う（常時ループはしない）
  const render = () => renderer.render(scene, camera)
  render()

  const observer = new ResizeObserver(() => {
    const w = container.clientWidth
    const h = container.clientHeight
    if (w === 0 || h === 0) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    render()
  })
  observer.observe(container)

  return () => {
    observer.disconnect()
    disposables.forEach((item) => item.dispose())
    renderer.dispose()
    renderer.domElement.remove()
  }
}

export default function GalleryViewer({ images }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const container = containerRef.current
    if (!container || images.length === 0) return

    let cancelled = false
    let dispose: (() => void) | null = null

    const run = async () => {
      setStatus('loading')
      let loaded: HTMLImageElement[]
      try {
        loaded = await Promise.all(images.map(loadImage))
      } catch (err) {
        if (!cancelled) {
          setStatus('error')
          setMessage(err instanceof Error ? err.message : '画像の読み込みに失敗しました')
        }
        return
      }
      if (cancelled) return

      const inputs = loaded.map((img, i) => ({
        id: String(i),
        aspect: img.naturalWidth / img.naturalHeight,
      }))
      const layout = computeGalleryLayout(inputs)
      if (layout.status === 'overflow') {
        setStatus('error')
        setMessage(layout.warnings.join(' '))
        return
      }

      const textures = loaded.map(toTexture)
      dispose = buildScene(container, textures, layout)
      setStatus('ready')
    }

    run()

    return () => {
      cancelled = true
      dispose?.()
    }
  }, [images])

  return (
    <div className="gallery-viewer-wrap">
      <div ref={containerRef} className="gallery-viewer" />
      {status === 'loading' && <p className="gallery-viewer-message">読み込み中...</p>}
      {status === 'error' && <p className="gallery-viewer-message gallery-viewer-error">{message}</p>}
    </div>
  )
}
