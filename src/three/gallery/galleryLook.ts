import {
  GALLERY_COMPATIBILITY,
  LIGHTS,
  type FrameId as CatalogFrameId,
  type LookV1,
  type WallId as CatalogWallId,
} from '../look/catalog'

export const LOOK_VERSION = 1 as const

export const WALL_TONES = {
  ivory: { nameKey: GALLERY_COMPATIBILITY.wallTones.ivory.nameKey, css: GALLERY_COMPATIBILITY.wallTones.ivory.params.baseColor },
  white: { nameKey: GALLERY_COMPATIBILITY.wallTones.white.nameKey, css: GALLERY_COMPATIBILITY.wallTones.white.params.baseColor },
  warmGray: { nameKey: GALLERY_COMPATIBILITY.wallTones.warmGray.nameKey, css: GALLERY_COMPATIBILITY.wallTones.warmGray.params.baseColor },
  coolGray: { nameKey: GALLERY_COMPATIBILITY.wallTones.coolGray.nameKey, css: GALLERY_COMPATIBILITY.wallTones.coolGray.params.baseColor },
  charcoal: { nameKey: GALLERY_COMPATIBILITY.wallTones.charcoal.nameKey, css: GALLERY_COMPATIBILITY.wallTones.charcoal.params.baseColor },
  black: { nameKey: GALLERY_COMPATIBILITY.wallTones.black.nameKey, css: GALLERY_COMPATIBILITY.wallTones.black.params.baseColor },
  navy: { nameKey: GALLERY_COMPATIBILITY.wallTones.navy.nameKey, css: GALLERY_COMPATIBILITY.wallTones.navy.params.baseColor },
  burgundy: { nameKey: GALLERY_COMPATIBILITY.wallTones.burgundy.nameKey, css: GALLERY_COMPATIBILITY.wallTones.burgundy.params.baseColor },
} as const
export type WallTone = keyof typeof WALL_TONES

export const FRAME_LINES = {
  white: { nameKey: GALLERY_COMPATIBILITY.frameLines.white.nameKey, css: GALLERY_COMPATIBILITY.frameLines.white.params.color, roughness: GALLERY_COMPATIBILITY.frameLines.white.params.roughness },
  black: { nameKey: GALLERY_COMPATIBILITY.frameLines.black.nameKey, css: GALLERY_COMPATIBILITY.frameLines.black.params.color, roughness: GALLERY_COMPATIBILITY.frameLines.black.params.roughness },
  silver: { nameKey: GALLERY_COMPATIBILITY.frameLines.silver.nameKey, css: GALLERY_COMPATIBILITY.frameLines.silver.params.color, roughness: GALLERY_COMPATIBILITY.frameLines.silver.params.roughness },
} as const
export type FrameLine = keyof typeof FRAME_LINES

export const LIGHTING = {
  soft: { nameKey: LIGHTS.soft.nameKey, ...LIGHTS.soft.params.gallery },
  natural: { nameKey: LIGHTS.natural.nameKey, ...LIGHTS.natural.params.gallery },
  moody: { nameKey: LIGHTS.moody.nameKey, ...LIGHTS.moody.params.gallery },
} as const
export type Lighting = keyof typeof LIGHTING

export const GALLERY_MAT_SIZES = { withoutMat: 0, withMat: 2 } as const

export type GalleryLook = {
  templateVersion: typeof LOOK_VERSION
  wallTone: WallTone
  frameLine: FrameLine
  mat: boolean // true = 写真の周囲に白いマットを設ける / false = 枠線が写真に直接沿う
  lighting: Lighting
}

export const DEFAULT_LOOK: GalleryLook = {
  templateVersion: LOOK_VERSION,
  wallTone: 'ivory',
  frameLine: 'black',
  mat: true,
  lighting: 'soft',
}

const LEGACY_FRAME_IDS: Record<FrameLine, CatalogFrameId> = {
  white: 'legacy-white-frame',
  black: 'legacy-black-frame',
  silver: 'legacy-silver-frame',
}

const LEGACY_WALL_IDS: Record<WallTone, CatalogWallId> = {
  ivory: 'legacy-ivory',
  white: 'legacy-white',
  warmGray: 'legacy-warm-gray',
  coolGray: 'legacy-cool-gray',
  charcoal: 'legacy-charcoal',
  black: 'legacy-black',
  navy: 'legacy-navy',
  burgundy: 'legacy-burgundy',
}

export function toLookV1(look: GalleryLook): LookV1 {
  return {
    v: 1,
    frame: LEGACY_FRAME_IDS[look.frameLine],
    mat: { size: look.mat ? GALLERY_MAT_SIZES.withMat : GALLERY_MAT_SIZES.withoutMat, color: 'white' },
    wall: LEGACY_WALL_IDS[look.wallTone],
    space: 'museum',
    light: look.lighting,
  }
}

const hasOwn = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key)

function pickOption<T extends string>(value: unknown, options: object, fallback: T): T {
  return typeof value === 'string' && hasOwn(options, value) ? (value as T) : fallback
}

// 保存データを読み込む。知らない値や欠けた値は初期値に置き換える
export function parseLook(raw: unknown): GalleryLook {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_LOOK }
  const r = raw as Record<string, unknown>
  return {
    templateVersion: LOOK_VERSION,
    wallTone: pickOption(r.wallTone, WALL_TONES, DEFAULT_LOOK.wallTone),
    frameLine: pickOption(r.frameLine, FRAME_LINES, DEFAULT_LOOK.frameLine),
    mat: typeof r.mat === 'boolean' ? r.mat : DEFAULT_LOOK.mat,
    lighting: pickOption(r.lighting, LIGHTING, DEFAULT_LOOK.lighting),
  }
}

// 一部の項目だけを変えた新しい設定を返す（元の値は変更しない）
export function withLook(look: GalleryLook, patch: Partial<Omit<GalleryLook, 'templateVersion'>>): GalleryLook {
  return { ...look, ...patch }
}