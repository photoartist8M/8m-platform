// src/three/gallery/galleryLook.ts
// ユーザーが制作画面で選ぶ「見た目」の設定。Three.js に依存しない純粋なデータ定義。

export const LOOK_VERSION = 1 as const

// 壁の色：固定パレット8色（アイボリーが初期値）
export const WALL_TONES = {
  ivory: { label: 'アイボリー', css: '#F2F0E9' },
  white: { label: 'ピュアホワイト', css: '#FAFAF8' },
  warmGray: { label: 'ウォームグレー', css: '#D6D2CB' },
  coolGray: { label: 'クールグレー', css: '#C8CDD2' },
  charcoal: { label: 'チャコール', css: '#383A3D' },
  black: { label: 'ブラック', css: '#202124' },
  navy: { label: 'ディープネイビー', css: '#263342' },
  burgundy: { label: 'ディープバーガンディ', css: '#493238' },
} as const
export type WallTone = keyof typeof WALL_TONES

// 額縁の細い枠の色（3択）
export const FRAME_LINES = {
  white: { label: '細い白枠', css: '#FFFFFF', roughness: 0.5 },
  black: { label: '細い黒枠', css: '#1F1F1F', roughness: 0.35 },
  silver: { label: '細い銀枠', css: '#C4C8CD', roughness: 0.3 },
} as const
export type FrameLine = keyof typeof FRAME_LINES

// 照明（3種類）。数値は初期推定値で、実際の表示を見て調整する。
export const LIGHTING = {
  soft: {
    label: 'ソフト',
    ambient: 0.5, hemisphere: 0.9, key: 0.25,
    spot: 4, spotAngle: 0.8, spotPenumbra: 1.0,
    tint: '#FFF8F0',
  },
  natural: {
    label: 'ナチュラル',
    ambient: 0.35, hemisphere: 0.7, key: 0.25,
    spot: 6, spotAngle: 0.7, spotPenumbra: 1.0,
    tint: '#FFFFFF',
  },
  moody: {
    label: 'ムーディー',
    ambient: 0.15, hemisphere: 0.35, key: 0.1,
    spot: 9, spotAngle: 0.45, spotPenumbra: 0.9,
    tint: '#FFF7EE',
  },
} as const
export type Lighting = keyof typeof LIGHTING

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