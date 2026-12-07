// src/three/gallery/GalleryViewer.tsx
// Gallery テンプレートの3D表示（React 側の窓口）。
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { computeGalleryLayout } from './layoutEngine'
import { buildGalleryScene, type GalleryScene } from './galleryScene'
import { DEFAULT_LOOK, type LookV1 } from '../look/catalog'
import './GalleryViewer.css'

type Props = {
  images: string[]
  look?: LookV1
  title?: string
  artist?: string
  captions?: string[]
}

const MAX_TEXTURE_SIZE = 2048
const EMPTY_CAPTIONS: string[] = []

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // WebGL のテクスチャに使うため CORS 許可が必要
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('画像を読み込めませんでした'))
    img.src = url
  })
}

// 表示用に長辺を最大 2048px まで縮小してテクスチャ化する（比率は変えない）
function toTexture(img: HTMLImageElement): THREE.Texture {
  const scale = Math.min(1, MAX_TEXTURE_SIZE / Math.max(img.naturalWidth, img.naturalHeight))
  let texture: THREE.Texture
  if (scale === 1) {
    texture = new THREE.Texture(img)
  } else {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas 2D context is unavailable')
    context.drawImage(img, 0, 0, canvas.width, canvas.height)
    texture = new THREE.CanvasTexture(canvas)
  }
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

export default function GalleryViewer({
  images,
  look = DEFAULT_LOOK,
  title = '',
  artist = '',
  captions = EMPTY_CAPTIONS,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<GalleryScene | null>(null)
  const lookRef = useRef(look)
  const metadataRef = useRef({ title, artist, captions })

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const [showHint, setShowHint] = useState(true)
  const [isTouch] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true,
  )

  useEffect(() => {
    lookRef.current = look
    metadataRef.current = { title, artist, captions }
  }, [look, title, artist, captions])

  // 画像が変わったときだけ部屋を組み直す
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    if (images.length === 0) {
      setStatus('error')
      setMessage('作品がまだ登録されていません')
      return
    }

    let cancelled = false
    let builtScene: GalleryScene | null = null
    let textures: THREE.Texture[] = []

    const run = async () => {
      setStatus('loading')
      setShowHint(true)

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

      try {
        for (const image of loaded) textures.push(toTexture(image))
        builtScene = buildGalleryScene({
          container,
          textures,
          layout,
          look: lookRef.current,
          metadata: metadataRef.current,
          onInteract: () => setShowHint(false),
        })
        if (cancelled) {
          builtScene.dispose()
          return
        }
        sceneRef.current = builtScene
        setStatus('ready')
      } catch (sceneError) {
        for (const texture of textures) texture.dispose()
        textures = []
        if (!cancelled) {
          setStatus('error')
          setMessage(sceneError instanceof Error ? sceneError.message : '3D空間を作成できませんでした')
        }
      }
    }

    run()

    return () => {
      cancelled = true
      builtScene?.dispose()
      if (!builtScene) {
        for (const texture of textures) texture.dispose()
      }
      if (sceneRef.current === builtScene) sceneRef.current = null
    }
  }, [images])

  // 空間の構造が変わる設定もあるため、生成済みリソースを破棄して空間を再構築する
  useEffect(() => {
    try {
      sceneRef.current?.update(look, { title, artist, captions })
    } catch (sceneError) {
      sceneRef.current?.dispose()
      sceneRef.current = null
      setStatus('error')
      setMessage(sceneError instanceof Error ? sceneError.message : '3D空間を更新できませんでした')
    }
  }, [look, title, artist, captions])

  return (
    <div className="gallery-viewer-wrap">
      <div ref={containerRef} className="gallery-viewer" />
      {status === 'loading' && <p className="gallery-viewer-message">読み込み中...</p>}
      {status === 'error' && <p className="gallery-viewer-message gallery-viewer-error">{message}</p>}
      {status === 'ready' && showHint && (
        <p className="gallery-viewer-hint">
          {isTouch
            ? '1本指でドラッグ：見回す ／ 2本指：前後'
            : 'ドラッグ：見回す ／ WASD・矢印キー：移動 ／ ホイール：前後'}
        </p>
      )}
    </div>
  )
}