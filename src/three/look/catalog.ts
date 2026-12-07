import type { Plan } from '../../hooks/useEntitlements'

export type PlanTier = 'free' | 'pro'

type LookOption<Params> = {
  id: string
  nameKey: string
  minPlan: PlanTier
  params: Params
}

export type FrameParams = {
  width: number
  depth: number
  color?: string
  specular?: string
  roughness?: number
  wood?: boolean
  css: string
  borderWidth: number
}

type MatSizeParams = { width: number }
type MatColorParams = { color: string }

export type WallParams = {
  group: number
  texture: string
  baseColor: string
  repeat?: number
}

export type SpaceParams = {
  floor: string
  floorColor: string
  ceilingColor: string
  light: LightId
  tint: string
  background: string
  roughness: number
  reflection: number
  gloss?: number
  panel?: number
  panelName?: string
  many?: number
  cove?: string
  down?: number
  window?: number
}

type GalleryLightParams = {
  ambient: number
  hemisphere: number
  key: number
  spot: number
  spotAngle: number
  spotPenumbra: number
  tint: string
}

type LightParams =
  | { mode: 'auto' | 'led'; swatch: string }
  | {
      mode: 'soft' | 'natural' | 'moody'
      ambient: number
      hemisphere: number
      spot: number
      swatch: string
      gallery: GalleryLightParams
    }

export const FRAMES = {
  slimblack: {
    id: 'slimblack',
    nameKey: 'lookCatalog.frame.slimblack',
    minPlan: 'free',
    params: { width: 0.03, depth: 0.04, color: '#101012', specular: '#777777', css: '#101012', borderWidth: 3 },
  },
  slimwhite: {
    id: 'slimwhite',
    nameKey: 'lookCatalog.frame.slimwhite',
    minPlan: 'free',
    params: { width: 0.03, depth: 0.04, color: '#f3f1eb', specular: '#aaaaaa', css: '#f3f1eb', borderWidth: 3 },
  },
  float: {
    id: 'float',
    nameKey: 'lookCatalog.frame.float',
    minPlan: 'free',
    params: { width: 0, depth: 0.03, css: '#00000000', borderWidth: 0 },
  },
  wood: {
    id: 'wood',
    nameKey: 'lookCatalog.frame.wood',
    minPlan: 'pro',
    params: { width: 0.05, depth: 0.05, wood: true, css: '#8a5a33', borderWidth: 5 },
  },
  gold: {
    id: 'gold',
    nameKey: 'lookCatalog.frame.gold',
    minPlan: 'pro',
    params: { width: 0.07, depth: 0.06, color: '#b8923a', specular: '#ffe9a0', css: '#c9a24a', borderWidth: 7 },
  },
  wide: {
    id: 'wide',
    nameKey: 'lookCatalog.frame.wide',
    minPlan: 'pro',
    params: { width: 0.09, depth: 0.06, color: '#0c0c0e', specular: '#555555', css: '#0c0c0e', borderWidth: 8 },
  },
  'legacy-white-frame': {
    id: 'legacy-white-frame',
    nameKey: 'lookCatalog.legacyFrame.white',
    minPlan: 'free',
    params: { width: 0.03, depth: 0.04, color: '#FFFFFF', css: '#FFFFFF', roughness: 0.5, borderWidth: 3 },
  },
  'legacy-black-frame': {
    id: 'legacy-black-frame',
    nameKey: 'lookCatalog.legacyFrame.black',
    minPlan: 'free',
    params: { width: 0.03, depth: 0.04, color: '#1F1F1F', css: '#1F1F1F', roughness: 0.35, borderWidth: 3 },
  },
  'legacy-silver-frame': {
    id: 'legacy-silver-frame',
    nameKey: 'lookCatalog.legacyFrame.silver',
    minPlan: 'free',
    params: { width: 0.03, depth: 0.04, color: '#C4C8CD', css: '#C4C8CD', roughness: 0.3, borderWidth: 3 },
  },
} as const satisfies Record<string, LookOption<FrameParams>>

export type FrameId = keyof typeof FRAMES

export const MAT_SIZES = [
  { id: 'none', nameKey: 'lookCatalog.matSize.none', minPlan: 'free', params: { width: 0 }, size: 0 },
  { id: 'slim', nameKey: 'lookCatalog.matSize.slim', minPlan: 'free', params: { width: 0.05 }, size: 1 },
  { id: 'standard', nameKey: 'lookCatalog.matSize.standard', minPlan: 'free', params: { width: 0.1 }, size: 2 },
  { id: 'wide', nameKey: 'lookCatalog.matSize.wide', minPlan: 'free', params: { width: 0.16 }, size: 3 },
] as const satisfies readonly (LookOption<MatSizeParams> & { size: 0 | 1 | 2 | 3 })[]

export const MAT_COLORS = {
  white: { id: 'white', nameKey: 'lookCatalog.matColor.white', minPlan: 'free', params: { color: '#f7f6f2' } },
  ivory: { id: 'ivory', nameKey: 'lookCatalog.matColor.ivory', minPlan: 'free', params: { color: '#efe7d6' } },
  gray: { id: 'gray', nameKey: 'lookCatalog.matColor.gray', minPlan: 'free', params: { color: '#bdbdbd' } },
  black: { id: 'black', nameKey: 'lookCatalog.matColor.black', minPlan: 'free', params: { color: '#141416' } },
} as const satisfies Record<string, LookOption<MatColorParams>>

export type MatColorId = keyof typeof MAT_COLORS

export const WALLS = {
  white: { id: 'white', nameKey: 'lookCatalog.wall.white', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#f3f3f1' } },
  offwhite: { id: 'offwhite', nameKey: 'lookCatalog.wall.offwhite', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#ebe7de' } },
  lgrey: { id: 'lgrey', nameKey: 'lookCatalog.wall.lgrey', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#c9cacd' } },
  wgrey: { id: 'wgrey', nameKey: 'lookCatalog.wall.wgrey', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#a8a39c' } },
  char: { id: 'char', nameKey: 'lookCatalog.wall.char', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#3a3b40' } },
  black: { id: 'black', nameKey: 'lookCatalog.wall.black', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#151517' } },
  navy: { id: 'navy', nameKey: 'lookCatalog.wall.navy', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#1c2a4e' } },
  sage: { id: 'sage', nameKey: 'lookCatalog.wall.sage', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#8f9d89' } },
  wine: { id: 'wine', nameKey: 'lookCatalog.wall.wine', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#4a1f2a' } },
  rose: { id: 'rose', nameKey: 'lookCatalog.wall.rose', minPlan: 'pro', params: { group: 0, texture: 'plaster', baseColor: '#c6a199' } },
  lime: { id: 'lime', nameKey: 'lookCatalog.wall.lime', minPlan: 'free', params: { group: 1, texture: 'limewash', baseColor: '#e3ddd0' } },
  conc: { id: 'conc', nameKey: 'lookCatalog.wall.conc', minPlan: 'pro', params: { group: 1, texture: 'concrete', baseColor: '#9b9a97' } },
  mortar: { id: 'mortar', nameKey: 'lookCatalog.wall.mortar', minPlan: 'pro', params: { group: 1, texture: 'mortar', baseColor: '#b9b4aa' } },
  brickw: { id: 'brickw', nameKey: 'lookCatalog.wall.brickw', minPlan: 'pro', params: { group: 1, texture: 'brickw', baseColor: '#e8e5de', repeat: 4 } },
  brickr: { id: 'brickr', nameKey: 'lookCatalog.wall.brickr', minPlan: 'pro', params: { group: 1, texture: 'brickr', baseColor: '#8a4a3a', repeat: 4 } },
  marble: { id: 'marble', nameKey: 'lookCatalog.wall.marble', minPlan: 'pro', params: { group: 1, texture: 'marble', baseColor: '#e9e7e4' } },
  linen: { id: 'linen', nameKey: 'lookCatalog.wall.linen', minPlan: 'pro', params: { group: 2, texture: 'linen', baseColor: '#d8cdb6', repeat: 2 } },
  washi: { id: 'washi', nameKey: 'lookCatalog.wall.washi', minPlan: 'pro', params: { group: 2, texture: 'washi', baseColor: '#ece6d8', repeat: 1.5 } },
  stripe: { id: 'stripe', nameKey: 'lookCatalog.wall.stripe', minPlan: 'pro', params: { group: 2, texture: 'stripe', baseColor: '#d6d2c8', repeat: 2 } },
  damask: { id: 'damask', nameKey: 'lookCatalog.wall.damask', minPlan: 'pro', params: { group: 2, texture: 'damask', baseColor: '#6a2a36', repeat: 2 } },
  'legacy-ivory': { id: 'legacy-ivory', nameKey: 'lookCatalog.legacyWall.ivory', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#F2F0E9' } },
  'legacy-white': { id: 'legacy-white', nameKey: 'lookCatalog.legacyWall.white', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#FAFAF8' } },
  'legacy-warm-gray': { id: 'legacy-warm-gray', nameKey: 'lookCatalog.legacyWall.warmGray', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#D6D2CB' } },
  'legacy-cool-gray': { id: 'legacy-cool-gray', nameKey: 'lookCatalog.legacyWall.coolGray', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#C8CDD2' } },
  'legacy-charcoal': { id: 'legacy-charcoal', nameKey: 'lookCatalog.legacyWall.charcoal', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#383A3D' } },
  'legacy-black': { id: 'legacy-black', nameKey: 'lookCatalog.legacyWall.black', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#202124' } },
  'legacy-navy': { id: 'legacy-navy', nameKey: 'lookCatalog.legacyWall.navy', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#263342' } },
  'legacy-burgundy': { id: 'legacy-burgundy', nameKey: 'lookCatalog.legacyWall.burgundy', minPlan: 'free', params: { group: 0, texture: 'plaster', baseColor: '#493238' } },
} as const satisfies Record<string, LookOption<WallParams>>

export type WallId = keyof typeof WALLS

export const SPACES = {
  museum: {
    id: 'museum', nameKey: 'lookCatalog.space.museum', minPlan: 'free',
    params: { floor: 'slab', floorColor: '#c4c4c2', ceilingColor: '#f4f4f2', light: 'soft', tint: '#ffffff', background: '#0a0a0c', roughness: 0.38, reflection: 0.4 },
  },
  gallery: {
    id: 'gallery', nameKey: 'lookCatalog.space.gallery', minPlan: 'pro',
    params: { floor: 'wood', floorColor: '#c9a373', ceilingColor: '#f4f4f2', light: 'natural', tint: '#fffaf0', background: '#0a0a0c', roughness: 0.38, reflection: 0.28 },
  },
  loft: {
    id: 'loft', nameKey: 'lookCatalog.space.loft', minPlan: 'pro',
    params: { floor: 'slab', floorColor: '#707070', ceilingColor: '#2a2a2c', light: 'natural', tint: '#ffffff', background: '#060607', roughness: 0.38, reflection: 0.38 },
  },
  living: {
    id: 'living', nameKey: 'lookCatalog.space.living', minPlan: 'pro',
    params: { floor: 'wood', floorColor: '#a88458', ceilingColor: '#f1ebe0', light: 'natural', tint: '#fff0dd', background: '#0a0a0c', roughness: 0.38, reflection: 0.28 },
  },
  lounge: {
    id: 'lounge', nameKey: 'lookCatalog.space.lounge', minPlan: 'pro',
    params: { floor: 'wood', floorColor: '#4e3624', ceilingColor: '#d8cfc2', light: 'soft', tint: '#ffe6c4', background: '#080706', roughness: 0.38, reflection: 0.32 },
  },
  night: {
    id: 'night', nameKey: 'lookCatalog.space.night', minPlan: 'pro',
    params: { floor: 'dark', floorColor: '#26262b', ceilingColor: '#141417', light: 'moody', tint: '#ffe9c8', background: '#050507', roughness: 0.38, reflection: 0.45 },
  },
  g8m: {
    id: 'g8m', nameKey: 'lookCatalog.space.g8m', minPlan: 'pro',
    params: { floor: 'slab', floorColor: '#b4b4b1', ceilingColor: '#f8f8f6', light: 'soft', tint: '#ffffff', background: '#0a0a0c', roughness: 0.25, reflection: 0.55, gloss: 1, panel: 0, panelName: 'GALLERY', many: 1 },
  },
  d8m: {
    id: 'd8m', nameKey: 'lookCatalog.space.d8m', minPlan: 'pro',
    params: { floor: 'marble', floorColor: '#2a2c33', ceilingColor: '#14151a', light: 'moody', tint: '#cfd8ff', background: '#040508', roughness: 0.25, reflection: 0.6, gloss: 1, panel: 1, panelName: 'DREAM', cove: '#6f8dff', down: 1 },
  },
  window: {
    id: 'window', nameKey: 'lookCatalog.space.window', minPlan: 'pro',
    params: { floor: 'slab', floorColor: '#8e8f92', ceilingColor: '#f5f5f3', light: 'natural', tint: '#f4f7ff', background: '#0a0a0c', roughness: 0.38, reflection: 0.35, window: 1 },
  },
} as const satisfies Record<string, LookOption<SpaceParams>>

export type SpaceId = keyof typeof SPACES

const galleryLight = (ambient: number, hemisphere: number, key: number, spot: number, spotAngle: number, spotPenumbra: number, tint: string): GalleryLightParams => ({
  ambient, hemisphere, key, spot, spotAngle, spotPenumbra, tint,
})

export const LIGHTS = {
  auto: { id: 'auto', nameKey: 'lookCatalog.light.auto', minPlan: 'free', params: { mode: 'auto', swatch: 'linear-gradient(135deg,#e8e8ea,#3a3b40)' } },
  soft: {
    id: 'soft', nameKey: 'lookCatalog.light.soft', minPlan: 'free',
    params: { mode: 'soft', ambient: 0.95, hemisphere: 0.5, spot: 0.55, swatch: '#e8e8ea', gallery: galleryLight(0.5, 0.9, 0.25, 4, 0.8, 1, '#FFF8F0') },
  },
  natural: {
    id: 'natural', nameKey: 'lookCatalog.light.natural', minPlan: 'pro',
    params: { mode: 'natural', ambient: 0.65, hemisphere: 0.4, spot: 1, swatch: 'linear-gradient(#fff,#cfd6e3)', gallery: galleryLight(0.35, 0.7, 0.25, 6, 0.7, 1, '#FFFFFF') },
  },
  moody: {
    id: 'moody', nameKey: 'lookCatalog.light.moody', minPlan: 'pro',
    params: { mode: 'moody', ambient: 0.2, hemisphere: 0.12, spot: 1.8, swatch: '#1a1a22', gallery: galleryLight(0.15, 0.35, 0.1, 9, 0.45, 0.9, '#FFF7EE') },
  },
  led: { id: 'led', nameKey: 'lookCatalog.light.led', minPlan: 'pro', params: { mode: 'led', swatch: 'linear-gradient(#0b0e1a,#4f6fff)' } },
} as const satisfies Record<string, LookOption<LightParams>>

export type LightId = keyof typeof LIGHTS

export const STYLE_PRESETS = {
  whitecube: {
    id: 'whitecube', nameKey: 'lookCatalog.preset.whitecube', minPlan: 'free',
    params: { frame: 'slimblack', mat: { size: 2, color: 'white' }, wall: 'white', space: 'museum', light: 'auto' },
  },
  woodgallery: {
    id: 'woodgallery', nameKey: 'lookCatalog.preset.woodgallery', minPlan: 'pro',
    params: { frame: 'slimblack', mat: { size: 2, color: 'white' }, wall: 'offwhite', space: 'gallery', light: 'auto' },
  },
  concrete: {
    id: 'concrete', nameKey: 'lookCatalog.preset.concrete', minPlan: 'pro',
    params: { frame: 'slimwhite', mat: { size: 2, color: 'white' }, wall: 'conc', space: 'loft', light: 'auto' },
  },
  living: {
    id: 'living', nameKey: 'lookCatalog.preset.living', minPlan: 'pro',
    params: { frame: 'wood', mat: { size: 2, color: 'ivory' }, wall: 'linen', space: 'living', light: 'auto' },
  },
  japaneseModern: {
    id: 'japaneseModern', nameKey: 'lookCatalog.preset.japaneseModern', minPlan: 'pro',
    params: { frame: 'slimblack', mat: { size: 3, color: 'ivory' }, wall: 'washi', space: 'lounge', light: 'auto' },
  },
  classic: {
    id: 'classic', nameKey: 'lookCatalog.preset.classic', minPlan: 'pro',
    params: { frame: 'gold', mat: { size: 2, color: 'ivory' }, wall: 'damask', space: 'lounge', light: 'auto' },
  },
  night: {
    id: 'night', nameKey: 'lookCatalog.preset.night', minPlan: 'pro',
    params: { frame: 'gold', mat: { size: 2, color: 'black' }, wall: 'char', space: 'night', light: 'auto' },
  },
  gallery8m: {
    id: 'gallery8m', nameKey: 'lookCatalog.preset.gallery8m', minPlan: 'pro',
    params: { frame: 'slimwhite', mat: { size: 3, color: 'white' }, wall: 'white', space: 'g8m', light: 'auto' },
  },
  dream8m: {
    id: 'dream8m', nameKey: 'lookCatalog.preset.dream8m', minPlan: 'pro',
    params: { frame: 'slimblack', mat: { size: 2, color: 'white' }, wall: 'char', space: 'd8m', light: 'auto' },
  },
  brightWindow: {
    id: 'brightWindow', nameKey: 'lookCatalog.preset.brightWindow', minPlan: 'pro',
    params: { frame: 'slimblack', mat: { size: 2, color: 'white' }, wall: 'white', space: 'window', light: 'auto' },
  },
} as const satisfies Record<string, LookOption<{
  frame: FrameId
  mat: { size: 0 | 1 | 2 | 3; color: MatColorId }
  wall: WallId
  space: SpaceId
  light: LightId
}>>

type LegacyWallKey = 'ivory' | 'white' | 'warmGray' | 'coolGray' | 'charcoal' | 'black' | 'navy' | 'burgundy'

export const GALLERY_COMPATIBILITY = {
  wallTones: {
    ivory: WALLS['legacy-ivory'],
    white: WALLS['legacy-white'],
    warmGray: WALLS['legacy-warm-gray'],
    coolGray: WALLS['legacy-cool-gray'],
    charcoal: WALLS['legacy-charcoal'],
    black: WALLS['legacy-black'],
    navy: WALLS['legacy-navy'],
    burgundy: WALLS['legacy-burgundy'],
  } satisfies Record<LegacyWallKey, LookOption<WallParams>>,
  frameLines: {
    white: FRAMES['legacy-white-frame'],
    black: FRAMES['legacy-black-frame'],
    silver: FRAMES['legacy-silver-frame'],
  },
} as const

export type LookV1 = {
  v: 1
  frame: FrameId
  mat: { size: 0 | 1 | 2 | 3; color: MatColorId }
  wall: WallId
  space: SpaceId
  light: LightId
}

export const DEFAULT_LOOK = {
  v: 1,
  frame: 'slimblack',
  mat: { size: 2, color: 'white' },
  wall: 'white',
  space: 'museum',
  light: 'soft',
} as const satisfies LookV1

const hasOwn = <T extends object>(object: T, key: PropertyKey): key is keyof T =>
  Object.prototype.hasOwnProperty.call(object, key)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isMatSize = (value: unknown): value is LookV1['mat']['size'] =>
  value === 0 || value === 1 || value === 2 || value === 3

const normalizeOption = <Options extends Record<string, unknown>, Fallback extends keyof Options>(
  value: unknown,
  options: Options,
  fallback: Fallback,
): keyof Options => (typeof value === 'string' && hasOwn(options, value) ? value : fallback)

export function normalizeLook(raw: unknown): LookV1 {
  if (!isRecord(raw) || raw.v !== 1) return { ...DEFAULT_LOOK, mat: { ...DEFAULT_LOOK.mat } }

  const rawMat = isRecord(raw.mat) ? raw.mat : {}
  const size = rawMat.size
  return {
    v: 1,
    frame: normalizeOption(raw.frame, FRAMES, DEFAULT_LOOK.frame),
    mat: {
      size: isMatSize(size) ? size : DEFAULT_LOOK.mat.size,
      color: normalizeOption(rawMat.color, MAT_COLORS, DEFAULT_LOOK.mat.color),
    },
    wall: normalizeOption(raw.wall, WALLS, DEFAULT_LOOK.wall),
    space: normalizeOption(raw.space, SPACES, DEFAULT_LOOK.space),
    light: normalizeOption(raw.light, LIGHTS, DEFAULT_LOOK.light),
  }
}

const minimumPlanFor = (look: LookV1): PlanTier => {
  const requirements: PlanTier[] = [
    FRAMES[look.frame].minPlan,
    MAT_SIZES[look.mat.size].minPlan,
    MAT_COLORS[look.mat.color].minPlan,
    WALLS[look.wall].minPlan,
    SPACES[look.space].minPlan,
    LIGHTS[look.light].minPlan,
  ]
  return requirements.includes('pro') ? 'pro' : 'free'
}

export function isAllowed(look: LookV1, plan: Pick<Plan, 'id'> | null): boolean {
  if (!plan || (plan.id !== 'free' && plan.id !== 'pro')) return false
  return plan.id === 'pro' || minimumPlanFor(look) === 'free'
}
