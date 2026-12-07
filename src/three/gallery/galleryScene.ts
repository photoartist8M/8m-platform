import * as THREE from 'three'
import {
  DEFAULT_LOOK,
  FRAMES,
  LIGHTS,
  MAT_COLORS,
  MAT_SIZES,
  SPACES,
  WALLS,
  normalizeLook,
  type FrameParams,
  type LookV1,
  type SpaceParams,
  type WallParams,
} from '../look/catalog'
import { GALLERY_ROOM, type LayoutResult, type Placement, type Vec3 } from './layoutEngine'
import { createController, type Controller } from './galleryControls'
import { ROOM_BOUNDS, clamp } from './galleryMotion'
import { createGalleryTextureFactory, type RenderQuality } from './galleryTextures'

const { width: ROOM_WIDTH, depth: ROOM_DEPTH, height: ROOM_HEIGHT } = GALLERY_ROOM
const DISPLAY_MARGIN = 0.8
const START_DISTANCE = 4.2
const MAX_SPOTS_HIGH = 8
const MAX_SPOTS_LOW = 3

type Disposable = { dispose: () => void }
type Metadata = { title: string; artist: string; captions: string[] }

export type GalleryScene = {
  dispose: () => void
  update: (look: LookV1, metadata: Metadata) => void
}

type GalleryWorld = {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controller: Controller
  resources: Set<Disposable>
  fitFov: () => void
}

const addResource = <T extends Disposable>(resources: Set<Disposable>, resource: T): T => {
  resources.add(resource)
  return resource
}

const disposeResources = (resources: Set<Disposable>) => {
  for (const resource of resources) resource.dispose()
  resources.clear()
}

function isLowEndDevice(): boolean {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
    || window.matchMedia('(pointer: coarse)').matches
  const deviceMemory = 'deviceMemory' in navigator ? navigator.deviceMemory : undefined
  const lowMemory = typeof deviceMemory === 'number' && deviceMemory <= 4
  const fewCores = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4
  return isMobile || lowMemory || fewCores
}

function addMesh(
  parent: THREE.Object3D,
  resources: Set<Disposable>,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: Vec3,
  rotationX = 0,
  rotationY = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(addResource(resources, geometry), addResource(resources, material))
  mesh.position.set(position.x, position.y, position.z)
  mesh.rotation.set(rotationX, rotationY, 0)
  parent.add(mesh)
  return mesh
}

function makeMaterial<T extends THREE.Material>(resources: Set<Disposable>, material: T): T {
  return addResource(resources, material)
}

function makeBox(
  parent: THREE.Object3D,
  resources: Set<Disposable>,
  dimensions: Vec3,
  material: THREE.Material,
  position: Vec3,
): THREE.Mesh {
  return addMesh(
    parent,
    resources,
    new THREE.BoxGeometry(dimensions.x, dimensions.y, dimensions.z),
    material,
    position,
  )
}

function addPlane(
  parent: THREE.Object3D,
  resources: Set<Disposable>,
  width: number,
  height: number,
  material: THREE.Material,
  position: Vec3,
  rotationX = 0,
  rotationY = 0,
): THREE.Mesh {
  return addMesh(parent, resources, new THREE.PlaneGeometry(width, height), material, position, rotationX, rotationY)
}

function reflectObject(
  source: THREE.Object3D,
  mirror: THREE.Group,
  resources: Set<Disposable>,
) {
  const reflection = source.clone(true)
  reflection.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return
    const reflectMaterial = (material: THREE.Material) => {
      const faded = material.clone()
      faded.transparent = true
      faded.opacity *= 0.19
      faded.depthWrite = false
      faded.side = THREE.DoubleSide
      if ('color' in faded && faded.color instanceof THREE.Color) faded.color.multiplyScalar(0.78)
      addResource(resources, faded)
      return faded
    }
    object.material = Array.isArray(object.material)
      ? object.material.map(reflectMaterial)
      : reflectMaterial(object.material)
  })
  mirror.add(reflection)
}

function buildWall(
  scene: THREE.Scene,
  resources: Set<Disposable>,
  textures: ReturnType<typeof createGalleryTextureFactory>,
  reflectiveObjects: THREE.Object3D[],
  options: {
    length: number
    center: Vec3
    rotationY: number
    baseColor: string
    textureKind: string
    repeat: number
    window: boolean
    coveColor: string | null
    quality: RenderQuality
  },
) {
  const wall = new THREE.Group()
  wall.position.set(options.center.x, options.center.y, options.center.z)
  wall.rotation.y = options.rotationY
  const wallTexture = textures.surface(
    options.textureKind,
    options.baseColor,
    (options.length / 3) * options.repeat,
    (ROOM_HEIGHT / 3) * options.repeat,
  )
  const wallMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    map: wallTexture,
    roughness: 0.94,
  }))
  addPlane(wall, resources, options.length, ROOM_HEIGHT, wallMaterial, { x: 0, y: ROOM_HEIGHT / 2, z: 0 })

  if (options.window) {
    const skyWidth = options.length - 0.6
    const skyHeight = ROOM_HEIGHT - 0.75
    const skyMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textures.sky(),
      toneMapped: false,
    }))
    addPlane(wall, resources, skyWidth, skyHeight, skyMaterial, { x: 0, y: ROOM_HEIGHT / 2 + 0.05, z: 0.009 })
    const windowFrame = makeMaterial(resources, new THREE.MeshStandardMaterial({
      color: '#30343a',
      metalness: 0.35,
      roughness: 0.42,
    }))
    const postDepth = 0.09
    for (const x of [-skyWidth / 2, 0, skyWidth / 2]) {
      makeBox(wall, resources, { x: 0.055, y: skyHeight, z: postDepth }, windowFrame, { x, y: ROOM_HEIGHT / 2 + 0.05, z: 0.035 })
    }
    for (const y of [ROOM_HEIGHT / 2 + 0.05 - skyHeight / 2, ROOM_HEIGHT / 2 + 0.05 + skyHeight / 2]) {
      makeBox(wall, resources, { x: skyWidth, y: 0.055, z: postDepth }, windowFrame, { x: 0, y, z: 0.035 })
    }
    makeBox(
      wall,
      resources,
      { x: skyWidth, y: 0.035, z: postDepth },
      windowFrame,
      { x: 0, y: ROOM_HEIGHT / 2 + 0.05, z: 0.035 },
    )
  }

  const edgeShadeMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.wallEdge(),
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  }))
  addPlane(wall, resources, options.length, ROOM_HEIGHT, edgeShadeMaterial, { x: 0, y: ROOM_HEIGHT / 2, z: 0.012 })

  const trimMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    color: options.coveColor ? '#282a31' : '#28282a',
    roughness: 0.72,
  }))
  makeBox(wall, resources, { x: options.length, y: 0.075, z: 0.045 }, trimMaterial, { x: 0, y: 0.04, z: 0.018 })
  makeBox(wall, resources, { x: options.length, y: 0.026, z: 0.035 }, trimMaterial, { x: 0, y: ROOM_HEIGHT - 0.014, z: 0.014 })
  for (const x of [-options.length / 2 + 0.035, options.length / 2 - 0.035]) {
    makeBox(wall, resources, { x: 0.045, y: ROOM_HEIGHT, z: 0.035 }, trimMaterial, { x, y: ROOM_HEIGHT / 2, z: 0.015 })
  }

  if (options.coveColor) {
    const led = makeMaterial(resources, new THREE.MeshBasicMaterial({
      color: options.coveColor,
      toneMapped: false,
    }))
    makeBox(wall, resources, { x: options.length - 0.25, y: 0.024, z: 0.035 }, led, { x: 0, y: 0.16, z: 0.028 })
    const glowMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textures.lightPool(),
      color: options.coveColor,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.42,
    }))
    addPlane(wall, resources, options.length - 0.25, 0.9, glowMaterial, { x: 0, y: 0.55, z: 0.025 })
  }

  scene.add(wall)
  reflectiveObjects.push(wall)
  return wall
}

function buildArtwork(
  scene: THREE.Scene,
  resources: Set<Disposable>,
  textures: ReturnType<typeof createGalleryTextureFactory>,
  reflectiveObjects: THREE.Object3D[],
  placement: Placement,
  photoTexture: THREE.Texture,
  look: LookV1,
  caption: string,
  artist: string,
  lightColor: string,
): { center: Vec3; normal: Vec3; group: THREE.Group } {
  const frameParams: FrameParams = FRAMES[look.frame].params
  const frameWidth = frameParams.width
  const frameDepth = frameParams.depth
  const matWidth = MAT_SIZES[look.mat.size].params.width
  const matColor = MAT_COLORS[look.mat.color].params.color
  const openingWidth = placement.photo.width + matWidth * 2
  const openingHeight = placement.photo.height + matWidth * 2
  const outerWidth = openingWidth + frameWidth * 2
  const outerHeight = openingHeight + frameWidth * 2
  const group = new THREE.Group()
  group.position.set(placement.framePosition.x, placement.framePosition.y, placement.framePosition.z)
  group.rotation.y = placement.rotationY

  const shadowMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.softShadow(),
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  }))
  addPlane(
    group,
    resources,
    outerWidth * 1.5,
    outerHeight * 1.5,
    shadowMaterial,
    { x: 0, y: 0, z: -frameDepth / 2 - 0.006 },
  )

  const frameMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    color: frameParams.color ?? '#8a5a33',
    map: frameParams.wood
      ? textures.surface('wood', '#8a5a33', 2, 0.45)
      : null,
    metalness: look.frame === 'gold' || look.frame === 'legacy-silver-frame' ? 0.62 : 0.08,
    roughness: frameParams.roughness ?? (look.frame === 'gold' ? 0.25 : 0.38),
  }))

  if (frameWidth === 0) {
    const backingMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
      color: '#f2f1ed',
      roughness: 0.82,
    }))
    makeBox(
      group,
      resources,
      { x: openingWidth, y: openingHeight, z: frameDepth * 0.65 },
      backingMaterial,
      { x: 0, y: 0, z: 0 },
    )
  } else {
    const horizontalWidth = outerWidth
    makeBox(group, resources, { x: horizontalWidth, y: frameWidth, z: frameDepth }, frameMaterial, { x: 0, y: openingHeight / 2 + frameWidth / 2, z: 0 })
    makeBox(group, resources, { x: horizontalWidth, y: frameWidth, z: frameDepth }, frameMaterial, { x: 0, y: -openingHeight / 2 - frameWidth / 2, z: 0 })
    makeBox(group, resources, { x: frameWidth, y: openingHeight, z: frameDepth }, frameMaterial, { x: -openingWidth / 2 - frameWidth / 2, y: 0, z: 0 })
    makeBox(group, resources, { x: frameWidth, y: openingHeight, z: frameDepth }, frameMaterial, { x: openingWidth / 2 + frameWidth / 2, y: 0, z: 0 })
  }

  if (matWidth > 0) {
    const matMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
      color: matColor,
      roughness: 1,
    }))
    addPlane(
      group,
      resources,
      openingWidth,
      openingHeight,
      matMaterial,
      { x: 0, y: 0, z: frameDepth / 2 + 0.0005 },
    )
  }

  const imagePlaneZ = frameDepth / 2 + 0.002
  const photoMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: photoTexture,
    toneMapped: false,
  }))
  addPlane(
    group,
    resources,
    placement.photo.width,
    placement.photo.height,
    photoMaterial,
    { x: 0, y: 0, z: imagePlaneZ },
  )

  const innerShadowMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.innerShadow(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    toneMapped: false,
  }))
  addPlane(
    group,
    resources,
    placement.photo.width,
    placement.photo.height,
    innerShadowMaterial,
    { x: 0, y: 0, z: imagePlaneZ + 0.001 },
  )

  const glassMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.glass(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.72,
    toneMapped: false,
  }))
  addPlane(
    group,
    resources,
    placement.photo.width,
    placement.photo.height,
    glassMaterial,
    { x: 0, y: 0, z: imagePlaneZ + 0.002 },
  )

  const plateWidth = Math.max(0.3, Math.min(0.62, outerWidth * 0.58))
  const plateHeight = 0.14
  const plateMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.caption(caption, artist),
    toneMapped: false,
  }))
  addPlane(
    group,
    resources,
    plateWidth,
    plateHeight,
    plateMaterial,
    { x: outerWidth / 2 + plateWidth / 2 + 0.09, y: -outerHeight / 2 + 0.08, z: frameDepth / 2 + 0.01 },
  )

  const poolMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    map: textures.lightPool(),
    color: lightColor,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.25,
    toneMapped: false,
  }))
  addPlane(
    group,
    resources,
    outerWidth * 3.2,
    outerHeight * 3,
    poolMaterial,
    { x: 0, y: 0, z: -frameDepth / 2 - 0.003 },
  )

  scene.add(group)
  reflectiveObjects.push(group)
  return {
    center: placement.photoPosition,
    normal: { x: Math.sin(placement.rotationY), y: 0, z: Math.cos(placement.rotationY) },
    group,
  }
}

function addCeilingRails(scene: THREE.Scene, resources: Set<Disposable>) {
  const railMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    color: '#202126',
    metalness: 0.68,
    roughness: 0.35,
  }))
  const rails = [
    { center: { x: 0, y: ROOM_HEIGHT - 0.07, z: -ROOM_DEPTH / 2 + 1.1 }, size: { x: ROOM_WIDTH - 0.65, y: 0.045, z: 0.055 } },
    { center: { x: -ROOM_WIDTH / 2 + 1.1, y: ROOM_HEIGHT - 0.07, z: 0 }, size: { x: 0.055, y: 0.045, z: ROOM_DEPTH - 1.1 } },
    { center: { x: ROOM_WIDTH / 2 - 1.1, y: ROOM_HEIGHT - 0.07, z: 0 }, size: { x: 0.055, y: 0.045, z: ROOM_DEPTH - 1.1 } },
  ]
  for (const rail of rails) makeBox(scene, resources, rail.size, railMaterial, rail.center)
}

function addFixture(
  scene: THREE.Scene,
  resources: Set<Disposable>,
  position: Vec3,
  target: Vec3,
  light: THREE.SpotLight,
) {
  const housingMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    color: '#1b1c20',
    metalness: 0.6,
    roughness: 0.4,
  }))
  const emitterMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
    color: '#fff2d8',
    toneMapped: false,
  }))
  const fixture = new THREE.Group()
  fixture.position.set(position.x, position.y, position.z)
  fixture.lookAt(target.x, target.y, target.z)
  const housingGeometry = new THREE.CylinderGeometry(0.06, 0.078, 0.16, 12)
  housingGeometry.rotateX(Math.PI / 2)
  addMesh(
    fixture,
    resources,
    housingGeometry,
    housingMaterial,
    { x: 0, y: 0, z: 0.08 },
  )
  addMesh(
    fixture,
    resources,
    new THREE.CircleGeometry(0.05, 14),
    emitterMaterial,
    { x: 0, y: 0, z: -0.002 },
    0,
    Math.PI,
  )
  scene.add(fixture)
  makeBox(
    scene,
    resources,
    { x: 0.02, y: 0.09, z: 0.02 },
    housingMaterial,
    { x: position.x, y: ROOM_HEIGHT - 0.09, z: position.z },
  )
  light.position.set(position.x, position.y, position.z)
  light.target.position.set(target.x, target.y, target.z)
  scene.add(light, light.target)
}

function createWorld(
  options: {
    container: HTMLDivElement
    renderer: THREE.WebGLRenderer
    textures: THREE.Texture[]
    layout: LayoutResult
    look: LookV1
    metadata: Metadata
    quality: RenderQuality
    requestRender: () => void
    onInteract: () => void
  },
): GalleryWorld {
  const { container, renderer, textures: photoTextures, layout, look, metadata, quality, requestRender, onInteract } = options
  const resources = new Set<Disposable>()
  let createdController: Controller | null = null
  try {
  const textureFactory = createGalleryTextureFactory(
    quality,
    resources,
    renderer.capabilities.getMaxAnisotropy(),
  )
  const scene = new THREE.Scene()
  const space: SpaceParams = SPACES[look.space].params
  scene.background = new THREE.Color(space.background)
  scene.fog = new THREE.Fog(space.background, 10, 22)

  const camera = new THREE.PerspectiveCamera(
    50,
    Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
    0.05,
    80,
  )
  const reflectiveObjects: THREE.Object3D[] = []
  const wallOption: WallParams = WALLS[look.wall].params
  const coveColor = look.space === 'd8m' ? (space.cove ?? '#6f8dff') : null

  buildWall(scene, resources, textureFactory, reflectiveObjects, {
    length: ROOM_WIDTH,
    center: { x: 0, y: 0, z: -ROOM_DEPTH / 2 },
    rotationY: 0,
    baseColor: wallOption.baseColor,
    textureKind: wallOption.texture,
    repeat: wallOption.repeat ?? 1,
    window: false,
    coveColor,
    quality,
  })
  buildWall(scene, resources, textureFactory, reflectiveObjects, {
    length: ROOM_DEPTH,
    center: { x: -ROOM_WIDTH / 2, y: 0, z: 0 },
    rotationY: Math.PI / 2,
    baseColor: wallOption.baseColor,
    textureKind: wallOption.texture,
    repeat: wallOption.repeat ?? 1,
    window: false,
    coveColor,
    quality,
  })
  buildWall(scene, resources, textureFactory, reflectiveObjects, {
    length: ROOM_DEPTH,
    center: { x: ROOM_WIDTH / 2, y: 0, z: 0 },
    rotationY: -Math.PI / 2,
    baseColor: wallOption.baseColor,
    textureKind: wallOption.texture,
    repeat: wallOption.repeat ?? 1,
    window: Boolean(space.window),
    coveColor,
    quality,
  })

  const ceilingMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    color: space.ceilingColor,
    roughness: 0.96,
  }))
  addPlane(scene, resources, ROOM_WIDTH, ROOM_DEPTH, ceilingMaterial, { x: 0, y: ROOM_HEIGHT, z: 0 }, Math.PI / 2)

  addCeilingRails(scene, resources)

  if (space.panelName) {
    const darkSign = look.space === 'd8m'
    const signMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textureFactory.entranceSign(space.panelName, metadata.title, metadata.artist, darkSign),
      toneMapped: false,
    }))
    addPlane(
      scene,
      resources,
      1.18,
      1.55,
      signMaterial,
      { x: -ROOM_WIDTH / 2 + 0.78, y: 1.62, z: -ROOM_DEPTH / 2 + 0.024 },
    )
  }

  const mirror = new THREE.Group()
  const artPieces: Array<{ center: Vec3; normal: Vec3 }> = []
  const effectiveLightId = look.light === 'auto'
    ? space.light
    : look.light === 'led'
      ? 'soft'
      : look.light
  const lightSettings = LIGHTS[effectiveLightId].params
  const lightTint = lightSettings.mode === 'soft' || lightSettings.mode === 'natural' || lightSettings.mode === 'moody'
    ? space.tint
    : '#ffffff'

  for (const placement of layout.placements) {
    const photoTexture = photoTextures[placement.index]
    if (!photoTexture) continue
    const artwork = buildArtwork(
      scene,
      resources,
      textureFactory,
      reflectiveObjects,
      placement,
      photoTexture,
      look,
      metadata.captions[placement.index] ?? metadata.title,
      metadata.artist,
      lightTint,
    )
    artPieces.push({ center: artwork.center, normal: artwork.normal })
  }

  const reflectionEnabled = quality === 'high'
  if (reflectionEnabled) {
    for (const object of reflectiveObjects) reflectObject(object, mirror, resources)
    mirror.scale.y = -1
    mirror.position.y = -0.008
    mirror.renderOrder = 1
    scene.add(mirror)
    const underlayMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textureFactory.floorUnderlay(space.floorColor, space.gloss ? 0.45 : 0.8),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }))
    addPlane(
      scene,
      resources,
      ROOM_WIDTH,
      ROOM_DEPTH,
      underlayMaterial,
      { x: 0, y: -0.009, z: 0 },
      -Math.PI / 2,
    ).renderOrder = 1
  }

  const floorTextureKind = space.floor === 'dark' ? 'plaster' : space.floor
  const floorTexture = textureFactory.surface(
    floorTextureKind,
    space.floorColor,
    space.floor === 'wood' ? 1.2 : 3,
    space.floor === 'wood' ? 1.6 : 3,
  )
  const floorMaterial = makeMaterial(resources, new THREE.MeshStandardMaterial({
    map: floorTexture,
    color: '#ffffff',
    roughness: space.roughness,
    metalness: space.gloss ? 0.08 : 0,
    transparent: reflectionEnabled,
    opacity: reflectionEnabled ? 1 - space.reflection : 1,
    depthWrite: !reflectionEnabled,
    side: THREE.DoubleSide,
  }))
  const floor = addPlane(
    scene,
    resources,
    ROOM_WIDTH,
    ROOM_DEPTH,
    floorMaterial,
    { x: 0, y: 0, z: 0 },
    -Math.PI / 2,
  )
  floor.renderOrder = reflectionEnabled ? 2 : 0

  const resolvedLight = lightSettings.mode === 'soft' || lightSettings.mode === 'natural' || lightSettings.mode === 'moody'
    ? lightSettings
    : LIGHTS.soft.params
  const ambientIntensity = resolvedLight.mode === 'soft' || resolvedLight.mode === 'natural' || resolvedLight.mode === 'moody'
    ? resolvedLight.ambient * 0.58
    : 0.32
  const hemisphereIntensity = resolvedLight.mode === 'soft' || resolvedLight.mode === 'natural' || resolvedLight.mode === 'moody'
    ? resolvedLight.hemisphere * 1.15
    : 0.5
  const ambient = new THREE.AmbientLight(space.tint, ambientIntensity)
  const hemisphere = new THREE.HemisphereLight('#fffaf0', '#34343a', hemisphereIntensity)
  const keyIntensity = resolvedLight.mode === 'soft' || resolvedLight.mode === 'natural' || resolvedLight.mode === 'moody'
    ? resolvedLight.gallery.key * 1.4
    : 0.32
  const keyLight = new THREE.DirectionalLight('#fffaf0', keyIntensity)
  keyLight.position.set(0, ROOM_HEIGHT - 0.2, ROOM_DEPTH / 2)
  scene.add(ambient, hemisphere, keyLight)

  if (space.window) {
    const daylight = new THREE.DirectionalLight('#fff5df', 1.2)
    daylight.position.set(-ROOM_WIDTH / 2, ROOM_HEIGHT * 1.3, 0.5)
    scene.add(daylight)
  }

  const spotCount = Math.min(
    quality === 'low' ? MAX_SPOTS_LOW : MAX_SPOTS_HIGH,
    artPieces.length,
  )
  for (let index = 0; index < spotCount; index += 1) {
    const piece = artPieces[index]
    const light = new THREE.SpotLight(
      lightTint,
      (resolvedLight.mode === 'soft' || resolvedLight.mode === 'natural' || resolvedLight.mode === 'moody'
        ? resolvedLight.spot
        : 0.55) * 24,
      8,
      Math.PI / 5.2,
      0.86,
      2,
    )
    const position = {
      x: piece.center.x + piece.normal.x * 1.45,
      y: ROOM_HEIGHT - 0.22,
      z: piece.center.z + piece.normal.z * 1.45,
    }
    addFixture(scene, resources, position, piece.center, light)

    const poolMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textureFactory.lightPool(),
      color: lightTint,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.3,
      toneMapped: false,
    }))
    const pool = addPlane(
      scene,
      resources,
      1.8,
      1.25,
      poolMaterial,
      { x: piece.center.x, y: piece.center.y, z: piece.center.z },
      0,
      Math.atan2(piece.normal.x, piece.normal.z),
    )
    pool.renderOrder = 1
  }

  if (space.down) {
    const downlightMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      color: '#dce4ff',
      toneMapped: false,
    }))
    const downlightGlowMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textureFactory.lightPool(),
      color: space.cove ?? '#8fb0ff',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.32,
      toneMapped: false,
    }))
    for (const x of [-2.6, 0, 2.6]) {
      for (const z of [-2.2, 0, 2.2]) {
        addPlane(
          scene,
          resources,
          0.14,
          0.14,
          downlightMaterial,
          { x, y: ROOM_HEIGHT - 0.01, z },
          Math.PI / 2,
        )
        const glow = addPlane(
          scene,
          resources,
          0.72,
          0.72,
          downlightGlowMaterial,
          { x, y: ROOM_HEIGHT - 0.018, z },
          Math.PI / 2,
        )
        glow.renderOrder = 1
      }
    }
  }

  if (space.many) {
    const logoMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      color: look.space === 'd8m' ? '#9aafff' : '#f7f6f1',
      toneMapped: false,
    }))
    const logoPositions = [
      { x: -ROOM_WIDTH / 2 + 0.55, y: 2.8, z: -ROOM_DEPTH / 2 + 0.04 },
      { x: ROOM_WIDTH / 2 - 0.55, y: 2.8, z: -ROOM_DEPTH / 2 + 0.04 },
    ]
    for (const position of logoPositions) {
      addPlane(scene, resources, 0.48, 0.12, logoMaterial, position)
    }
  }

  if (space.window) {
    const windowGlowMaterial = makeMaterial(resources, new THREE.MeshBasicMaterial({
      map: textureFactory.lightPool(),
      color: '#fff4df',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.22,
      toneMapped: false,
    }))
    for (const z of [-2.4, -0.8, 0.8, 2.4]) {
      const glow = addPlane(
        scene,
        resources,
        3.2,
        1.15,
        windowGlowMaterial,
        { x: ROOM_WIDTH / 2 - 0.25, y: 0.003, z },
        -Math.PI / 2,
        0.12,
      )
      glow.renderOrder = 1
    }
  }

  const viewWall = look.space === 'window' ? 'right' : space.panelName ? 'left' : 'front'
  const yaw = viewWall === 'right' ? -Math.PI / 2 : viewWall === 'left' ? Math.PI / 2 : 0
  const start = {
    x: 0,
    z: clamp(-ROOM_DEPTH / 2 + START_DISTANCE, ROOM_BOUNDS.minZ, ROOM_BOUNDS.maxZ),
    yaw,
  }
  const cameraDistance = viewWall === 'front'
    ? start.z + ROOM_DEPTH / 2
    : ROOM_WIDTH / 2
  const visiblePlacements = layout.placements.filter((placement) => placement.wall === viewWall)
  const halfSpan = visiblePlacements.reduce((maximum, placement) => {
    const span = viewWall === 'front'
      ? Math.abs(placement.framePosition.x)
      : Math.abs(placement.framePosition.z)
    return Math.max(maximum, span + placement.frame.width / 2)
  }, 0)
  const fitFov = () => {
    const horizontalTangent = (halfSpan + DISPLAY_MARGIN) / Math.max(cameraDistance, 1)
    const verticalTangent = horizontalTangent / camera.aspect
    camera.fov = Math.min(82, Math.max(38, THREE.MathUtils.radToDeg(2 * Math.atan(verticalTangent))))
    camera.updateProjectionMatrix()
  }
  fitFov()
  const controller = createController({
    element: container,
    camera,
    start,
    requestRender,
    onInteract,
  })
  createdController = controller

  return { scene, camera, controller, resources, fitFov }
  } catch (error) {
    createdController?.dispose()
    disposeResources(resources)
    throw error
  }
}

export function buildGalleryScene(options: {
  container: HTMLDivElement
  textures: THREE.Texture[]
  layout: LayoutResult
  look: LookV1
  metadata: Metadata
  onInteract: () => void
}): GalleryScene {
  const { container, textures, layout, onInteract } = options
  const quality: RenderQuality = isLowEndDevice() ? 'low' : 'high'
  const width = Math.max(1, container.clientWidth)
  const height = Math.max(1, container.clientHeight)
  const renderer = new THREE.WebGLRenderer({
    antialias: quality === 'high',
    powerPreference: quality === 'high' ? 'high-performance' : 'low-power',
  })
  try {
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1
    renderer.setPixelRatio(quality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height)
    container.appendChild(renderer.domElement)

    for (const imageTexture of textures) {
      imageTexture.anisotropy = quality === 'low'
        ? Math.min(2, renderer.capabilities.getMaxAnisotropy())
        : Math.min(8, renderer.capabilities.getMaxAnisotropy())
    }
  } catch (error) {
    renderer.dispose()
    renderer.domElement.remove()
    throw error
  }

  let world: GalleryWorld | null = null
  let disposed = false
  let scheduled = false
  let rafId = 0
  let lastTime = performance.now()

  const render = (now: number) => {
    scheduled = false
    if (!world || disposed) return
    const deltaTime = (now - lastTime) / 1000
    lastTime = now
    const moving = world.controller.update(deltaTime)
    renderer.render(world.scene, world.camera)
    if (moving) requestRender()
  }

  const requestRender = () => {
    if (scheduled || disposed) return
    scheduled = true
    rafId = requestAnimationFrame(render)
  }

  const rebuildWorld = (rawLook: LookV1, metadata: Metadata) => {
    const nextLook = normalizeLook(rawLook)
    if (world) {
      world.controller.dispose()
      disposeResources(world.resources)
    }
    world = null
    const nextWorld = createWorld({
      container,
      renderer,
      textures,
      layout,
      look: nextLook,
      metadata,
      quality,
      requestRender,
      onInteract,
    })
    try {
      nextWorld.camera.aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight)
      nextWorld.fitFov()
      world = nextWorld
      requestRender()
    } catch (error) {
      nextWorld.controller.dispose()
      disposeResources(nextWorld.resources)
      world = null
      throw error
    }
  }

  const resizeObserver = new ResizeObserver(() => {
    const nextWidth = container.clientWidth
    const nextHeight = container.clientHeight
    if (!nextWidth || !nextHeight || !world) return
    renderer.setSize(nextWidth, nextHeight)
    world.camera.aspect = nextWidth / nextHeight
    world.fitFov()
    requestRender()
  })
  try {
    resizeObserver.observe(container)
    rebuildWorld(options.look ?? DEFAULT_LOOK, options.metadata)
  } catch (error) {
    resizeObserver.disconnect()
    renderer.dispose()
    renderer.domElement.remove()
    throw error
  }

  return {
    dispose: () => {
      if (disposed) return
      disposed = true
      if (scheduled) cancelAnimationFrame(rafId)
      scheduled = false
      resizeObserver.disconnect()
      world?.controller.dispose()
      if (world) disposeResources(world.resources)
      renderer.dispose()
      renderer.domElement.remove()
      for (const texture of textures) texture.dispose()
      world = null
    },
    update: (nextLook, metadata) => {
      if (disposed) return
      rebuildWorld(nextLook, metadata)
    },
  }
}
