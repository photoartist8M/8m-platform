// src/three/gallery/galleryScene.ts
// 部屋・作品・照明・カメラを組み立て、描画と後片付けを行う。
// 見た目（壁の色・額縁・マット・照明）は applyLook で値だけ更新し、部屋は作り直さない。
import * as THREE from 'three'
import { GALLERY_ROOM, type LayoutResult } from './layoutEngine'
import { createController } from './galleryControls'
import { ROOM_BOUNDS, clamp } from './galleryMotion'
import { WALL_TONES, FRAME_LINES, LIGHTING, type GalleryLook } from './galleryLook'

const { width: W, depth: D, height: H } = GALLERY_ROOM

// 床・天井・巾木は固定（見た目の選択は壁・額縁・照明）
const FIXED = {
  background: '#F4F0E8',
  ceiling: '#FBFAF6',
  floor: '#D8D3CA',
  baseboard: '#D6CFC1',
  mat: '#F5F2EC',
} as const

const START_DISTANCE = 4.2 // 正面壁からの初期距離（m）
const MAX_SPOTS = 8        // 作品ごとの弱いライトの上限
const DISPLAY_MARGIN = 0.8 // 作品群の左右に確保する余白（m）
const LINE_EXTRA = 0.024   // 細い枠線の外側の幅（左右それぞれ0.012m）

type Disposable = { dispose: () => void }

export type GalleryScene = {
  dispose: () => void
  applyLook: (look: GalleryLook) => void
}

type ArtworkParts = {
  line: THREE.Mesh
  mat: THREE.Mesh
  photoWidth: number
  photoHeight: number
  frameWidth: number
  frameHeight: number
}

function addMesh(
  scene: THREE.Scene,
  disposables: Disposable[],
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: THREE.Vector3Like,
  rotationY = 0,
  rotationX = 0,
) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(position.x, position.y, position.z)
  mesh.rotation.set(rotationX, rotationY, 0)
  scene.add(mesh)
  disposables.push(geometry, material)
  return mesh
}

// 壁の明暗：中央がわずかに明るく、上下の隅が少し落ちる（白ベース。色は材質の色で掛ける）
function makeWallTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext('2d')
  if (g) {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, size, size)
    const grad = g.createRadialGradient(size / 2, size * 0.45, size * 0.1, size / 2, size / 2, size * 0.75)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(1, 'rgba(120,110,95,0.08)')
    g.fillStyle = grad
    g.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// 床の質感：ごくわずかな粒子感。模様は出さない
function makeFloorTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext('2d')
  if (g) {
    const image = g.createImageData(size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const n = 238 + Math.random() * 17
      image.data[i] = n
      image.data[i + 1] = n
      image.data[i + 2] = n
      image.data[i + 3] = 255
    }
    g.putImageData(image, 0, 0)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4, 3)
  return texture
}

function buildRoom(scene: THREE.Scene, disposables: Disposable[], wallMat: THREE.MeshStandardMaterial) {
  const floorTex = makeFloorTexture()
  disposables.push(floorTex)

  const ceilingMat = new THREE.MeshStandardMaterial({ color: FIXED.ceiling, roughness: 0.97 })
  const floorMat = new THREE.MeshStandardMaterial({ color: FIXED.floor, map: floorTex, roughness: 0.5 })
  const baseMat = new THREE.MeshStandardMaterial({ color: FIXED.baseboard, roughness: 0.6 })

  addMesh(scene, disposables, new THREE.PlaneGeometry(W, D), floorMat, { x: 0, y: 0, z: 0 }, 0, -Math.PI / 2)
  addMesh(scene, disposables, new THREE.PlaneGeometry(W, D), ceilingMat, { x: 0, y: H, z: 0 }, 0, Math.PI / 2)
  addMesh(scene, disposables, new THREE.PlaneGeometry(W, H), wallMat, { x: 0, y: H / 2, z: -D / 2 })
  addMesh(scene, disposables, new THREE.PlaneGeometry(D, H), wallMat, { x: -W / 2, y: H / 2, z: 0 }, Math.PI / 2)
  addMesh(scene, disposables, new THREE.PlaneGeometry(D, H), wallMat, { x: W / 2, y: H / 2, z: 0 }, -Math.PI / 2)

  // 細い巾木
  const base = 0.03
  addMesh(scene, disposables, new THREE.BoxGeometry(W, base, 0.012), baseMat, { x: 0, y: base / 2, z: -D / 2 + 0.006 })
  addMesh(scene, disposables, new THREE.BoxGeometry(D, base, 0.012), baseMat, { x: -W / 2 + 0.006, y: base / 2, z: 0 }, Math.PI / 2)
  addMesh(scene, disposables, new THREE.BoxGeometry(D, base, 0.012), baseMat, { x: W / 2 - 0.006, y: base / 2, z: 0 }, -Math.PI / 2)
}

function buildArtworks(
  scene: THREE.Scene,
  disposables: Disposable[],
  layout: LayoutResult,
  textures: THREE.Texture[],
  lineMat: THREE.MeshStandardMaterial,
  matMat: THREE.MeshStandardMaterial,
): ArtworkParts[] {
  const parts: ArtworkParts[] = []

  for (const p of layout.placements) {
    const texture = textures[p.index]
    if (!texture) continue

    const nx = Math.sin(p.rotationY)
    const nz = Math.cos(p.rotationY)

    // 細い枠線（マットの外側、またはマットなしのときは写真の外側に沿う）
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(p.frame.width + LINE_EXTRA, p.frame.height + LINE_EXTRA, 0.03),
      lineMat,
    )
    line.position.set(p.framePosition.x - nx * 0.005, p.framePosition.y, p.framePosition.z - nz * 0.005)
    line.rotation.y = p.rotationY
    scene.add(line)
    disposables.push(line.geometry)

    // 白いマット（作品の周囲の余白）
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(p.frame.width, p.frame.height, p.frame.depth),
      matMat,
    )
    mat.position.set(p.framePosition.x, p.framePosition.y, p.framePosition.z)
    mat.rotation.y = p.rotationY
    scene.add(mat)
    disposables.push(mat.geometry)

    // 写真は照明の影響を受けず、色とディテールをそのまま出す
    const photoMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(p.photo.width, p.photo.height), photoMat)
    photo.position.set(p.photoPosition.x, p.photoPosition.y, p.photoPosition.z)
    photo.rotation.y = p.rotationY
    scene.add(photo)
    disposables.push(photo.geometry, photoMat)

    parts.push({
      line,
      mat,
      photoWidth: p.photo.width,
      photoHeight: p.photo.height,
      frameWidth: p.frame.width,
      frameHeight: p.frame.height,
    })
  }
  return parts
}

export function buildGalleryScene(opts: {
  container: HTMLDivElement
  textures: THREE.Texture[]
  layout: LayoutResult
  look: GalleryLook
  onInteract: () => void
}): GalleryScene {
  const { container, textures, layout, look, onInteract } = opts
  const disposables: Disposable[] = []

  const width = Math.max(1, container.clientWidth)
  const height = Math.max(1, container.clientHeight)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(FIXED.background)

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.05, 100)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.setSize(width, height)
  container.appendChild(renderer.domElement)

  // 作品の細部を保つため、テクスチャの異方性フィルタを使う
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  for (const t of textures) {
    t.anisotropy = maxAniso
    disposables.push(t)
  }

  // 見た目で変わる材質（壁・枠線・マット）。値は applyLook で更新する
  const wallTex = makeWallTexture()
  disposables.push(wallTex)
  const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: wallTex, roughness: 0.95 })
  const lineMat = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.4 })
  const matMat = new THREE.MeshStandardMaterial({ color: FIXED.mat, roughness: 0.9 })
  disposables.push(wallMat, lineMat, matMat)

  buildRoom(scene, disposables, wallMat)
  const artworks = buildArtworks(scene, disposables, layout, textures, lineMat, matMat)

  // 照明（全体＋作品ごとの弱いライト。影は落とさない）
  const ambient = new THREE.AmbientLight(0xffffff, 0.5)
  const hemisphere = new THREE.HemisphereLight(0xfff9f0, 0xcfc8bb, 0.7)
  const key = new THREE.DirectionalLight(0xffffff, 0.25)
  key.position.set(0, H, D / 2)
  scene.add(ambient, hemisphere, key)

  const spots: THREE.SpotLight[] = []
  for (const p of layout.placements.slice(0, MAX_SPOTS)) {
    const nx = Math.sin(p.rotationY)
    const nz = Math.cos(p.rotationY)
    const spot = new THREE.SpotLight(0xffffff, 6, 0, 0.7, 1.0, 2)
    spot.position.set(p.photoPosition.x + nx * 1.2, H - 0.25, p.photoPosition.z + nz * 1.2)
    spot.target.position.set(p.photoPosition.x, p.photoPosition.y, p.photoPosition.z)
    scene.add(spot, spot.target)
    spots.push(spot)
  }

  // 値だけを更新する（部屋や作品は作り直さない）
  const applyValues = (next: GalleryLook) => {
    wallMat.color.set(WALL_TONES[next.wallTone].css)

    const frame = FRAME_LINES[next.frameLine]
    lineMat.color.set(frame.css)
    lineMat.roughness = frame.roughness

    for (const a of artworks) {
      a.mat.visible = next.mat
      // マットなしのときは、枠線を写真の外側に沿わせる（配置は変えない）
      const sx = next.mat ? 1 : (a.photoWidth + LINE_EXTRA) / (a.frameWidth + LINE_EXTRA)
      const sy = next.mat ? 1 : (a.photoHeight + LINE_EXTRA) / (a.frameHeight + LINE_EXTRA)
      a.line.scale.set(sx, sy, 1)
    }

    const preset = LIGHTING[next.lighting]
    ambient.intensity = preset.ambient
    hemisphere.intensity = preset.hemisphere
    key.intensity = preset.key
    const tint = new THREE.Color(preset.tint)
    for (const s of spots) {
      s.color.copy(tint)
      s.intensity = preset.spot
      s.angle = preset.spotAngle
      s.penumbra = preset.spotPenumbra
    }
  }
  applyValues(look)

  // 初期位置：入室時に正面の作品が自然に見える距離
  const frontItems = layout.placements.filter((p) => p.wall === 'front')
  const halfSpan = frontItems.reduce((m, p) => Math.max(m, Math.abs(p.u - W / 2) + p.frame.width / 2), 0)
  const startZ = clamp(-D / 2 + START_DISTANCE, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ)
  const distance = startZ + D / 2

  const fitFov = () => {
    const hTan = (halfSpan + DISPLAY_MARGIN) / distance
    const vTan = hTan / camera.aspect
    const deg = THREE.MathUtils.radToDeg(2 * Math.atan(vTan))
    camera.fov = Math.min(80, Math.max(35, deg))
    camera.updateProjectionMatrix()
  }
  fitFov()

  // 描画は必要なときだけ行う（常時ループはしない）
  let scheduled = false
  let rafId = 0
  let lastTime = performance.now()

  const frame = (now: number) => {
    scheduled = false
    const dt = (now - lastTime) / 1000
    lastTime = now
    const moving = controller.update(dt)
    renderer.render(scene, camera)
    if (moving) requestRender()
  }

  const requestRender = () => {
    if (scheduled) return
    scheduled = true
    lastTime = performance.now()
    rafId = requestAnimationFrame(frame)
  }

  const controller = createController({
    element: container,
    camera,
    start: { x: 0, z: startZ, yaw: 0 },
    requestRender,
    onInteract,
  })

  const observer = new ResizeObserver(() => {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    renderer.setSize(w, h)
    fitFov()
    requestRender()
  })
  observer.observe(container)

  requestRender()

  return {
    dispose: () => {
      if (scheduled) cancelAnimationFrame(rafId)
      scheduled = false
      observer.disconnect()
      controller.dispose()
      disposables.forEach((item) => item.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
    applyLook: (next: GalleryLook) => {
      applyValues(next)
      requestRender()
    },
  }
}